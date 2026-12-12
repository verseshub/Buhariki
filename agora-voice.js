const DEFAULT_SDK_URL = 'https://download.agora.io/sdk/release/AgoraRTC_N-4.24.10.js';
const DEFAULT_TOKEN_ENDPOINT = 'https://buhariki-token.yurmail.workers.dev/rtc/token';

export function createAgoraVoiceController({
  getContext,
  onState = () => {},
  onSpeakers = () => {},
  sdkUrl = DEFAULT_SDK_URL,
  tokenEndpoint = DEFAULT_TOKEN_ENDPOINT,
} = {}) {
  let sdkPromise = null;
  let client = null;
  let audioTrack = null;
  let joining = false;
  let connected = false;
  let muted = false;
  let remoteCount = 0;
  let channel = '';
  let uid = '';
  let speakers = new Set();
  let refreshingToken = false;
  let operationId = 0;

  const snapshot = (status = connected ? 'connected' : joining ? 'joining' : 'idle', message = '') => ({
    status,
    message,
    joining,
    connected,
    muted,
    participantCount: connected ? remoteCount + 1 : 0,
    sdkReady: !!globalThis.AgoraRTC,
  });

  function emit(status, message = '') {
    try { onState(snapshot(status, message)); } catch (error) { console.warn('Agora UI callback', error); }
  }

  async function loadSdk() {
    if (globalThis.AgoraRTC) return globalThis.AgoraRTC;
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-buhariki-agora-sdk]');
      const script = existing || document.createElement('script');
      const finish = () => {
        if (globalThis.AgoraRTC) resolve(globalThis.AgoraRTC);
        else reject(new Error('Agora SDK загрузился, но объект AgoraRTC не найден.'));
      };
      script.addEventListener('load', finish, { once: true });
      script.addEventListener('error', () => reject(new Error('Не удалось загрузить Agora SDK. Проверьте интернет.')), { once: true });
      if (!existing) {
        script.src = sdkUrl;
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.dataset.buharikiAgoraSdk = 'true';
        document.head.append(script);
      } else if (globalThis.AgoraRTC) {
        finish();
      }
    }).catch(error => {
      const failedScript = document.querySelector('script[data-buhariki-agora-sdk]');
      if (failedScript && !globalThis.AgoraRTC) failedScript.remove();
      sdkPromise = null;
      throw error;
    });
    return sdkPromise;
  }

  async function preload() {
    try {
      await loadSdk();
      emit(connected ? 'connected' : 'ready', 'Голосовой модуль готов.');
      return true;
    } catch (error) {
      console.warn('Agora SDK preload failed:', error);
      emit(connected ? 'connected' : 'unavailable', 'Голосовой модуль загрузится при повторной попытке.');
      return false;
    }
  }

  async function requestToken() {
    const context = getContext?.() || {};
    if (!context.roomCode || !/^\d{3}$/.test(String(context.roomCode))) {
      throw new Error('Сначала войдите за активный стол.');
    }
    if (!context.uid || !context.auth?.currentUser) {
      throw new Error('Не удалось подтвердить вашу учётную запись Firebase.');
    }
    const idToken = await context.auth.currentUser.getIdToken();
    const response = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ roomCode: String(context.roomCode) }),
      cache: 'no-store',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data?.error || `Token Worker вернул HTTP ${response.status}`;
      throw new Error(detail);
    }
    if (!data?.appId || !data?.channel || !data?.token || !data?.uid) {
      throw new Error('Token Worker вернул неполный ответ.');
    }
    if (String(data.uid) !== String(context.uid)) {
      throw new Error('Token Worker вернул токен для другого пользователя.');
    }
    return data;
  }

  async function refreshToken() {
    if (!client || !connected || refreshingToken) return;
    refreshingToken = true;
    const activeClient = client;
    const activeOperation = operationId;
    try {
      const fresh = await requestToken();
      if (activeOperation !== operationId || activeClient !== client || !connected) return;
      if (String(fresh.uid) !== String(uid) || fresh.channel !== channel) {
        throw new Error('Параметры обновлённого голосового токена не совпадают с текущим звонком.');
      }
      await activeClient.renewToken(fresh.token);
      if (activeOperation === operationId && activeClient === client) emit('connected', 'Защищённый токен голосового звонка обновлён.');
    } catch (error) {
      if (activeOperation !== operationId) return;
      console.error('Agora token renewal failed:', error);
      emit('warning', 'Не удалось обновить токен. Попробуйте переподключиться.');
    } finally {
      refreshingToken = false;
    }
  }

  async function rejoinAfterExpiredToken() {
    if (!client || !connected || refreshingToken || !audioTrack) return;
    refreshingToken = true;
    const activeClient = client;
    const activeTrack = audioTrack;
    const activeOperation = operationId;
    emit('reconnecting', 'Обновляем доступ к голосовому каналу…');
    try {
      const fresh = await requestToken();
      if (activeOperation !== operationId || activeClient !== client || !connected) return;
      if (String(fresh.uid) !== String(uid) || fresh.channel !== channel) {
        throw new Error('Параметры нового токена не совпадают с текущим звонком.');
      }
      await activeClient.leave();
      if (activeOperation !== operationId || activeClient !== client) return;
      await activeClient.join(fresh.appId, fresh.channel, fresh.token, fresh.uid);
      if (activeOperation !== operationId || activeClient !== client) return;
      await activeClient.publish([activeTrack]);
      activeClient.enableAudioVolumeIndicator();
      connected = true;
      remoteCount = activeClient.remoteUsers?.length || 0;
      emit('connected', 'Голосовое соединение восстановлено.');
    } catch (error) {
      if (activeOperation !== operationId) return;
      console.error('Agora rejoin after token expiry failed:', error);
      emit('warning', 'Срок голосового доступа истёк. Отключитесь и подключитесь заново.');
    } finally {
      refreshingToken = false;
    }
  }

  function updateRemoteCount() {
    remoteCount = client?.remoteUsers?.length || 0;
    emit(connected ? 'connected' : joining ? 'joining' : 'idle');
  }

  function applySpeakers(volumes = []) {
    speakers = new Set(volumes.filter(item => Number(item.level) >= 55).map(item => String(item.uid)));
    try { onSpeakers([...speakers]); } catch (error) { console.warn('Agora speaker callback', error); }
  }

  async function join() {
    if (connected) return { connected: true };
    if (joining) return { joining: true };
    if (!navigator.onLine) throw new Error('Для голосового общения нужен интернет.');

    const attempt = ++operationId;
    const sdkWasReady = !!globalThis.AgoraRTC;
    joining = true;
    emit('loading', 'Подготавливаем голосовую связь…');
    try {
      const AgoraRTC = await loadSdk();
      if (attempt !== operationId) return { cancelled: true };
      if (!sdkWasReady) {
        joining = false;
        emit('ready-retry', 'Голосовой модуль загружен. Нажмите «Подключить голос» ещё раз, чтобы разрешить микрофон.');
        return { needsRetry: true };
      }
      if (typeof AgoraRTC.checkSystemRequirements === 'function' && !AgoraRTC.checkSystemRequirements()) {
        throw new Error('Этот браузер не поддерживает голосовую связь Agora. Обновите браузер.');
      }

      // Create the microphone track directly from the user's button action,
      // before the token-server request, to respect mobile browser permission rules.
      const newTrack = await AgoraRTC.createMicrophoneAudioTrack();
      if (attempt !== operationId) { newTrack.close(); return { cancelled: true }; }
      audioTrack = newTrack;
      const tokenData = await requestToken();
      if (attempt !== operationId) { audioTrack?.close(); audioTrack = null; return { cancelled: true }; }
      uid = String(tokenData.uid);
      channel = String(tokenData.channel);
      const newClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
      client = newClient;

      newClient.on('user-published', async (user, mediaType) => {
        try {
          if (mediaType !== 'audio') return;
          await newClient.subscribe(user, 'audio');
          user.audioTrack?.play();
          updateRemoteCount();
        } catch (error) {
          console.warn('Agora remote audio subscribe failed:', error);
          emit('warning', 'Не удалось подключить звук одного из участников.');
        }
      });
      newClient.on('user-unpublished', updateRemoteCount);
      newClient.on('user-joined', updateRemoteCount);
      newClient.on('user-left', user => {
        speakers.delete(String(user.uid));
        try { onSpeakers([...speakers]); } catch (error) { console.warn('Agora speaker callback', error); }
        updateRemoteCount();
      });
      newClient.on('volume-indicator', applySpeakers);
      newClient.on('token-privilege-will-expire', refreshToken);
      newClient.on('token-privilege-did-expire', rejoinAfterExpiredToken);
      newClient.on('connection-state-change', currentState => {
        if (currentState === 'RECONNECTING') emit('reconnecting', 'Восстанавливаем голосовое соединение…');
        else if (currentState === 'CONNECTED') emit('connected', 'Голосовой чат подключён.');
        else if (currentState === 'DISCONNECTED' && connected) emit('warning', 'Соединение с голосовым чатом потеряно.');
      });
      AgoraRTC.onAudioAutoplayFailed = () => emit('autoplay', 'Браузер заблокировал звук. Коснитесь экрана, чтобы разрешить воспроизведение.');

      await newClient.join(tokenData.appId, tokenData.channel, tokenData.token, tokenData.uid);
      if (attempt !== operationId) { try { await newClient.leave(); } catch {} return { cancelled: true }; }
      connected = true;
      muted = false;
      remoteCount = newClient.remoteUsers?.length || 0;
      newClient.enableAudioVolumeIndicator();
      await newClient.publish([audioTrack]);
      if (attempt !== operationId) { try { await newClient.leave(); } catch {} return { cancelled: true }; }
      joining = false;
      emit('connected', 'Вы в голосовом чате.');
      return { connected: true };
    } catch (error) {
      if (attempt !== operationId) return { cancelled: true };
      try { audioTrack?.close(); } catch {}
      audioTrack = null;
      try { if (client) await client.leave(); } catch {}
      client = null;
      connected = false;
      muted = false;
      remoteCount = 0;
      uid = '';
      channel = '';
      speakers.clear();
      try { onSpeakers([]); } catch {}
      joining = false;
      emit('error', error?.message || 'Не удалось подключиться к голосовому чату.');
      throw error;
    }
  }

  async function toggleMute() {
    if (!connected || !audioTrack) throw new Error('Сначала подключитесь к голосовому чату.');
    const nextMuted = !muted;
    await audioTrack.setMuted(nextMuted);
    muted = nextMuted;
    emit('connected', muted ? 'Микрофон выключен.' : 'Микрофон включён.');
    return muted;
  }

  async function leave({ silent = false } = {}) {
    operationId++;
    const oldClient = client;
    const oldTrack = audioTrack;
    client = null;
    audioTrack = null;
    connected = false;
    joining = false;
    muted = false;
    remoteCount = 0;
    uid = '';
    channel = '';
    speakers.clear();
    try { onSpeakers([]); } catch {}
    try { oldTrack?.close(); } catch {}
    try { if (oldClient) await oldClient.leave(); } catch (error) { console.warn('Agora leave failed:', error); }
    emit('idle', silent ? '' : 'Вы отключились от голосового чата.');
  }

  return {
    preload,
    join,
    leave,
    toggleMute,
    isConnected: () => connected,
    isJoining: () => joining,
    isMuted: () => muted,
    getSpeakers: () => [...speakers],
  };
}
