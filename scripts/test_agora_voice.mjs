import assert from 'node:assert/strict';
import { createAgoraVoiceController } from '../agora-voice.js';

Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
let lastTokenRequest = null;
globalThis.fetch = async (url, options) => {
  lastTokenRequest = { url, options };
  return new Response(JSON.stringify({
    appId: '3976dc709b7f4a2692db010fdd000d23',
    channel: 'buhariki_123_1797100000',
    uid: 'firebase-user-1',
    token: 'mock-access-token',
    expiresIn: 3600
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

const handlers = {};
let trackClosed = false;
let mutedValue = false;
let leaveCount = 0;
let renewCount = 0;
let remoteSubscribeCount = 0;
let remotePlayCount = 0;
const localTrack = {
  async setMuted(value) { mutedValue = value; },
  close() { trackClosed = true; }
};
const client = {
  remoteUsers: [],
  on(name, handler) { (handlers[name] ||= []).push(handler); },
  async join(appId, channel, token, uid) {
    assert.equal(appId, '3976dc709b7f4a2692db010fdd000d23');
    assert.equal(channel, 'buhariki_123_1797100000');
    assert.equal(token, 'mock-access-token');
    assert.equal(uid, 'firebase-user-1');
  },
  enableAudioVolumeIndicator() {},
  async publish(tracks) { assert.deepEqual(tracks, [localTrack]); },
  async subscribe(user, mediaType) { assert.equal(mediaType, 'audio'); remoteSubscribeCount++; },
  async renewToken(token) { assert.equal(token, 'mock-access-token'); renewCount++; },
  async leave() { leaveCount++; },
};

globalThis.AgoraRTC = {
  checkSystemRequirements: () => true,
  async createMicrophoneAudioTrack() { return localTrack; },
  createClient() { return client; },
};

const states = [];
let speakers = [];
const controller = createAgoraVoiceController({
  getContext: () => ({ roomCode: '123', uid: 'firebase-user-1', auth: { currentUser: { async getIdToken() { return 'firebase-id-token'; } } } }),
  onState: state => states.push(state),
  onSpeakers: ids => { speakers = ids; },
});

const result = await controller.join();
assert.equal(result.connected, true);
assert.equal(controller.isConnected(), true);
assert.equal(lastTokenRequest.url, 'https://buhariki-token.yurmail.workers.dev/rtc/token');
assert.equal(lastTokenRequest.options.headers.Authorization, 'Bearer firebase-id-token');
assert.equal(JSON.parse(lastTokenRequest.options.body).roomCode, '123');

await controller.toggleMute();
assert.equal(mutedValue, true);
assert.equal(controller.isMuted(), true);

for (const fn of handlers['volume-indicator'] || []) fn([{ uid: 'firebase-user-1', level: 80 }, { uid: 'remote-2', level: 10 }]);
assert.deepEqual(speakers, ['firebase-user-1']);
const remoteUser = { audioTrack: { play() { remotePlayCount++; } } };
for (const fn of handlers['user-published'] || []) await fn(remoteUser, 'audio');
assert.equal(remoteSubscribeCount, 1);
assert.equal(remotePlayCount, 1);

for (const fn of handlers['token-privilege-will-expire'] || []) await fn();
assert.equal(renewCount, 1);

await controller.leave();
assert.equal(controller.isConnected(), false);
assert.equal(trackClosed, true);
assert.equal(leaveCount, 1);
assert.ok(states.some(s => s.status === 'connected'));
console.log('Agora voice module mock test: PASS');
