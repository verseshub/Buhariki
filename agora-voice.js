const DEFAULT_SDK_URL = 'https://download.agora.io/sdk/release/AgoraRTC_N-4.24.10.js';
const FALLBACK_SDK_URLS = [
  'https://cdn.jsdelivr.net/npm/agora-rtc-sdk-ng@4.24.10/AgoraRTC_N-production.js',
  'https://unpkg.com/agora-rtc-sdk-ng@4.24.10/AgoraRTC_N-production.js',
];
const SDK_LOAD_TIMEOUT_MS = 15000;
const DEFAULT_TOKEN_ENDPOINT = 'https://buhariki-token.yurmail.workers.dev/rtc/token';

export function createAgoraVoiceController({
  getContext,
  onState = () => {},
  onSpeakers = () => {},
  onVideo = () => {},
  sdkUrl = DEFAULT_SDK_URL,
  fallbackSdkUrls = FALLBACK_SDK_URLS,
  tokenEndpoint = DEFAULT_TOKEN_ENDPOINT,
} = {}) {
  let sdkPromise = null;
  let client = null;
  let audioTrack = null;
  let videoTrack = null;
  let cameraEnabled = false;
  let remoteVideoUsers = new Set();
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
    cameraEnabled,
  });

  function emit(status, message = '') {
    try { onState(snapshot(status, message)); } catch (error) { console.warn('Agora UI callback', error); }
  }

  function loadSdkFrom(url) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      let settled = false;
      const cleanup = () => {
        if (timer) clearTimeout(timer);
        script.removeEventListener('load', onLoad);
        script.removeEventListener('error', onError);
      };
      const fail = error => {
        if (settled) return;
        settled = true;
        cleanup();
        script.remove();
        reject(error);
      };
      const onLoad = () => {
        if (globalThis.AgoraRTC) {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(globalThis.AgoraRTC);
        } else {
          fail(new Error('Файл загрузился, но объект AgoraRTC не появился.'));
        }
      };
      const onError = () => fail(new Error(`Браузер не смог загрузить ${new URL(url).hostname}.`));
      const timer = setTimeout(() => fail(new Error(`Истекло время загрузки ${new URL(url).hostname}.`)), SDK_LOAD_TIMEOUT_MS);

      script.async = true;
      script.src = url;
      script.dataset.buharikiAgoraSdk = 'true';
      script.dataset.buharikiAgoraSdkUrl = url;
      // Deliberately do not set script.crossOrigin. Agora's official Web quickstart
      // uses a plain script tag; forcing CORS can make the browser reject a valid CDN
      // response when the CDN does not return Access-Control-Allow-Origin.
      script.addEventListener('load', onLoad, { once: true });
      script.addEventListener('error', onError, { once: true });
      document.head.append(script);
    });
  }

  async function loadSdk() {
    if (globalThis.AgoraRTC) return globalThis.AgoraRTC;
    if (sdkPromise) return sdkPromise;
    sdkPromise = (async () => {
      const urls = [...new Set([sdkUrl, ...fallbackSdkUrls].filter(Boolean))];
      const failures = [];
      for (const url of urls) {
        try {
          const sdk = await loadSdkFrom(url);
          console.info('Buhariki Agora SDK loaded:', new URL(url).hostname);
          return sdk;
        } catch (error) {
          failures.push(error?.message || String(error));
          console.warn('Agora SDK source failed; trying next source:', url, error);
        }
      }
      throw new Error(`Не удалось загрузить Agora SDK. Проверены официальный CDN и резервные источники. ${failures.join(' ')}`);
    })().catch(error => {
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
      await activeClient.publish([activeTrack, ...(videoTrack ? [videoTrack] : [])]);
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
          if (mediaType === 'audio') {
            await newClient.subscribe(user, 'audio');
            user.audioTrack?.play();
            updateRemoteCount();
          } else if (mediaType === 'video') {
            await newClient.subscribe(user, 'video');
            remoteVideoUsers.add(String(user.uid));
            try { onVideo(String(user.uid), user.videoTrack || null, true); } catch (error) { console.warn('Agora video callback', error); }
            updateRemoteCount();
          }
        } catch (error) {
          console.warn('Agora remote media subscribe failed:', error);
          emit('warning', mediaType === 'video' ? 'Не удалось подключить видео одного из участников.' : 'Не удалось подключить звук одного из участников.')
        }
      });
      newClient.on('user-unpublished', (user, mediaType) => {
        if (mediaType === 'video') { remoteVideoUsers.delete(String(user.uid)); try { onVideo(String(user.uid), null, false); } catch {} }
        updateRemoteCount();
      });
      newClient.on('user-joined', updateRemoteCount);
      newClient.on('user-left', user => {
        speakers.delete(String(user.uid));
        remoteVideoUsers.delete(String(user.uid));
        try { onVideo(String(user.uid), null, false); } catch {}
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

  async function toggleCamera() {
    if (!connected || !client) throw new Error('Сначала подключитесь к голосовому чату.');
    if (!cameraEnabled) {
      const AgoraRTC = await loadSdk();
      const activeClient=client, activeOperation=operationId;
      let track;
      try { track=await AgoraRTC.createCameraVideoTrack({encoderConfig:{width:640,height:360,frameRate:15}}); }
      catch(error){
        // Retry only capture constraints; never retry a denied permission automatically.
        if(!/Overconstrained|ConstraintNotSatisfied|CONSTRAINT|INVALID_PARAMS/i.test(String(error?.name)+' '+String(error?.code)+' '+String(error?.message)))throw error;
        track=await AgoraRTC.createCameraVideoTrack();
      }
      if(activeOperation!==operationId||activeClient!==client){track.close();return false;}

      try { await activeClient.publish([track]); } catch (error) { track.close(); throw error; }
      if(activeOperation!==operationId||activeClient!==client){track.close();return false;}
      videoTrack = track; cameraEnabled = true;
      track.on?.('track-ended',()=>{if(videoTrack!==track)return;videoTrack=null;cameraEnabled=false;try{track.close()}catch{};try{onVideo(String(uid),null,false)}catch{};emit('warning','Камера отключилась. Нажмите «Камера», чтобы включить её снова.');});
      try { onVideo(String(uid), videoTrack, true); } catch {}
      emit('connected', 'Камера включена.');
      return true;
    }
    const oldTrack = videoTrack;
    videoTrack = null; cameraEnabled = false;
    try { if (oldTrack) await client.unpublish(oldTrack); } catch (error) { console.warn('Agora camera unpublish', error); }
    try { onVideo(String(uid), null, false); } catch {}
    try { oldTrack?.close(); } catch {}
    emit('connected', 'Камера выключена.');
    return false;
  }

  async function switchCamera() {
    if (!cameraEnabled || !videoTrack) throw new Error('Сначала включите камеру.');
    const AgoraRTC = await loadSdk();
    const devices = await AgoraRTC.getCameras();
    if (!devices || devices.length < 2) throw new Error('Другая камера не найдена.');
    const current = videoTrack.getTrackLabel?.() || '';
    const currentId=videoTrack.getMediaStreamTrack?.()?.getSettings?.()?.deviceId;
    const index = devices.findIndex(device => currentId?device.deviceId===currentId:device.label===current);
    const next = devices[(index + 1 + devices.length) % devices.length];
    await videoTrack.setDevice(next.deviceId);
    try{onVideo(String(uid),videoTrack,true)}catch{}
    return next.label || 'Камера переключена';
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
    const oldVideoTrack = videoTrack;
    const oldUid = uid;
    const oldRemoteVideoUsers = [...remoteVideoUsers];
    client = null;
    audioTrack = null;
    videoTrack = null; cameraEnabled = false; remoteVideoUsers.clear();
    connected = false;
    joining = false;
    muted = false;
    remoteCount = 0;
    uid = '';
    channel = '';
    speakers.clear();
    try { onSpeakers([]); } catch {}
    try { for (const videoUid of oldRemoteVideoUsers) onVideo(videoUid, null, false); if (oldUid) onVideo(String(oldUid), null, false); } catch {}
    try { oldTrack?.close(); } catch {}
    try { oldVideoTrack?.close(); } catch {}
    try { if (oldClient) await oldClient.leave(); } catch (error) { console.warn('Agora leave failed:', error); }
    emit('idle', silent ? '' : 'Вы отключились от голосового чата.');
  }

  return {
    preload,
    join,
    leave,
    toggleMute,
    toggleCamera,
    switchCamera,
    isConnected: () => connected,
    isJoining: () => joining,
    isMuted: () => muted,
    isCameraEnabled: () => cameraEnabled,
    getSpeakers: () => [...speakers],
  };
}
