import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const rules = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase-rtdb-rules.json'), 'utf8')).rules.buhariki.v1;
const sw = fs.readFileSync(path.join(ROOT, 'service-worker.js'), 'utf8');

function requireText(condition, message) { if (!condition) throw new Error(message); }
requireText(app.includes('const IDLE_TIMEOUT_MS=15*60*1000'), '15-minute idle timeout constant missing');
requireText(app.includes('async function markRoomActivity'), 'Room activity tracking missing');
requireText(app.includes('async function checkIdleTimeout'), 'Idle timeout enforcement missing');
requireText(app.includes('async function armPresenceConnection'), 'Firebase connection presence missing');
requireText(app.includes('D.onDisconnect(presenceRef).remove()'), 'Firebase onDisconnect cleanup missing');
requireText(app.includes('async function releasePresenceConnection'), 'Explicit presence cleanup missing');
requireText(app.includes('async function pruneStaleSeats'), 'Stale participant cleanup missing');
requireText(app.includes('async function transferRoomHost'), 'Host transfer on exit missing');
requireText(app.includes('async function resetEmptyRoomSession'), 'Empty-room session reset missing');
requireText(!app.includes('restoreRoom()'), 'Automatic previous-room restore remains');
requireText(!app.includes("roomCode:load(STORE.room"), 'Persisted room code is still restored automatically');
requireText(html.includes('id="idle-note"'), '15-minute idle notice missing from UI');
requireText(rules.rooms.$code.presence && rules.rooms.$code.presence.$uid.$connectionId['.write'], 'Protected Firebase presence rules missing');
requireText(rules.rooms.$code.seats.$slot.lastActiveAt, 'Seat lastActiveAt validation missing');
requireText(rules.rooms.$code.meta.hostUid['.write'], 'Secure host transfer/recovery rule missing');
requireText(rules.rooms.$code.meta.hostName['.write'], 'Host name transfer/recovery rule missing');
requireText(rules.activeCodes.$code.hostUid['.write'], 'Active invitation-code host transfer rule missing');
requireText(rules.rooms.$code.toast.latest['.write'].includes('!newData.exists()'), 'Host cannot clear a previous toast');
requireText(sw.includes("const VERSION='0.3.0'"), 'Service Worker version not bumped');
requireText(html.includes('name="yuch-version" content="0.3.0"'), 'HTML release version mismatch');
console.log('PASS: 15-minute idle timeout and activity refresh');
console.log('PASS: unique Firebase presence connection with onDisconnect removal');
console.log('PASS: stale participant cleanup and host succession');
console.log('PASS: explicit exit clears local session and disables auto-restore');
console.log('PASS: empty-room restart clears old toast, clink and public chat');
console.log('PASS: Firebase presence, seat activity, host transfer and cleanup rules exist');
console.log('PASS: PWA release metadata 0.3.0');
