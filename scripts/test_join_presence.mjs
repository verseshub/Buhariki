import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const fn=src.slice(src.indexOf('function seatIsStale('),src.indexOf('async function pruneStaleSeats('));
const expr=src.match(/const liveHumans=(.*);/)[1];
const now=1000000; const host={uid:'host123',isAI:false,presenceEnabled:true,joinedAt:now};
function count(seats,presence){return vm.runInNewContext(fn+'\n('+expr+').length',{seats,presence,now,IDLE_TIMEOUT_MS:900000,STALE_GRACE_MS:10000});}
assert.equal(count({seat0:host},{host123:{conn:true}}),1);
assert.equal(count({seat0:host},{}),0);
assert.equal(count({seat0:{uid:'ai-buharik',isAI:true}},{}),0);
assert.equal(count({},{}),0);
assert.ok(!src.includes('runTransaction(activeHostRef'));
console.log('PASS: occupied table, disconnected host, AI-only table, empty table; no private host transaction');
