const crypto = require('crypto');

let globalCounter = 0;

// --- パターン1: Math.random() — 限られたプールからランダム選択 ---
let mathRandomPool = null;
const POOL_SIZE = 4096;

function buildPool() {
  if (mathRandomPool) return;
  mathRandomPool = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    const f = (w) => {
      const v = (Math.random() * 0x10000) | 0;
      return v.toString(16).padStart(w, '0');
    };
    mathRandomPool.push(
      `${f(4)}${f(4)}-${f(4)}-4${f(3)}-${[8, 9, 'a', 'b'][(Math.random() * 4) | 0]}${f(3)}-${f(4)}${f(4)}${f(4)}`
    );
  }
}

function generateMathRandom() {
  buildPool();
  return mathRandomPool[(Math.random() * POOL_SIZE) | 0];
}

// --- パターン2: LCG 12bit（線形合同法・極小状態） ---
let lcgState = (Date.now() & 0xfff);

function lcg12() {
  lcgState = (lcgState * 5 + 1) & 0xfff;
  return lcgState;
}

function generateLcg() {
  const v = new Array(10);
  for (let i = 0; i < 10; i++) {
    v[i] = lcg12();
  }
  const h4 = (i) => v[i].toString(16).padStart(4, '0');
  const h3 = (i) => (v[i] & 0xfff).toString(16).padStart(3, '0');
  return `${h4(0)}${h4(1)}-${h4(2)}-4${h3(3)}-8${h3(4)}-${h4(5)}${h4(6)}${h4(7)}`;
}

// --- パターン3: 時刻のみ ---
function generateTimeOnly() {
  const t = Date.now();
  const h4 = (shift) => ((t >> shift) & 0xffff).toString(16).padStart(4, '0');
  const h3 = (shift) => ((t >> shift) & 0xfff).toString(16).padStart(3, '0');
  return `${h4(0)}${h4(16)}-${h4(0)}-4${h3(0)}-8${h3(12)}-${h4(0)}${h4(16)}${h4(0)}`;
}

// --- パターン4: 単純カウンタ（10bitラップアラウンド） ---
function generateCounterTime() {
  globalCounter++;
  const c = globalCounter & 0x3ff;
  const h4 = (shift) => ((c >> shift) & 0xffff).toString(16).padStart(4, '0');
  const h3 = (shift) => ((c >> shift) & 0xfff).toString(16).padStart(3, '0');
  return `${h4(0)}${h4(0)}-0000-4${h3(0)}-8000-${h4(0)}${h4(0)}${h4(0)}`;
}

// --- パターン5: crypto.randomUUID() ---
function generateCrypto() {
  return crypto.randomUUID();
}

// --- パターン6: UUID v7 ---
function generateUuidV7() {
  const ms = BigInt(Date.now());
  const rand = crypto.randomBytes(10);

  const bytes = new Uint8Array(16);

  bytes[0] = Number((ms >> 40n) & 0xFFn);
  bytes[1] = Number((ms >> 32n) & 0xFFn);
  bytes[2] = Number((ms >> 24n) & 0xFFn);
  bytes[3] = Number((ms >> 16n) & 0xFFn);
  bytes[4] = Number((ms >> 8n) & 0xFFn);
  bytes[5] = Number(ms & 0xFFn);

  bytes[6] = 0x70 | (rand[0] & 0x0F);
  bytes[7] = rand[1];
  bytes[8] = 0x80 | (rand[2] & 0x3F);
  bytes[9] = rand[3];
  bytes[10] = rand[4];
  bytes[11] = rand[5];
  bytes[12] = rand[6];
  bytes[13] = rand[7];
  bytes[14] = rand[8];
  bytes[15] = rand[9];

  const h = (b) => b.toString(16).padStart(2, '0');
  return `${h(bytes[0])}${h(bytes[1])}${h(bytes[2])}${h(bytes[3])}-` +
         `${h(bytes[4])}${h(bytes[5])}-` +
         `${h(bytes[6])}${h(bytes[7])}-` +
         `${h(bytes[8])}${h(bytes[9])}-` +
         `${h(bytes[10])}${h(bytes[11])}${h(bytes[12])}${h(bytes[13])}${h(bytes[14])}${h(bytes[15])}`;
}

const generators = {
  'math-random': generateMathRandom,
  'lcg': generateLcg,
  'time-only': generateTimeOnly,
  'counter-time': generateCounterTime,
  'crypto': generateCrypto,
  'uuidv7': generateUuidV7,
};

function generate(pattern, count) {
  const gen = generators[pattern];
  if (!gen) {
    throw new Error(`不明なパターン: ${pattern}`);
  }

  // crypto系は大規模時に衝突検出をスキップ（衝突しないため）
  const skipTracking = (pattern === 'crypto' || pattern === 'uuidv7') && count > 500000;

  const start = performance.now();
  const uuids = count <= 1000 ? new Array(count) : undefined;
  const seen = skipTracking ? null : new Map();
  const collisionDetails = [];
  const MAX_DETAILS = 200;

  for (let i = 0; i < count; i++) {
    const uuid = gen();
    if (uuids) uuids[i] = uuid;
    if (seen) {
      const prev = seen.get(uuid);
      if (prev !== undefined) {
        if (collisionDetails.length < MAX_DETAILS) {
          collisionDetails.push({ uuid, firstIndex: prev, secondIndex: i });
        }
      } else {
        seen.set(uuid, i);
      }
    }
  }
  const elapsed = Math.round((performance.now() - start) * 100) / 100;

  return {
    total: count,
    uniqueCount: skipTracking ? count : seen.size,
    collisionEvents: skipTracking ? 0 : (seen ? count - seen.size : 0),
    collisionRate: skipTracking ? 0 : (count > 0 ? Math.round(((seen ? count - seen.size : 0) / count) * 10000) / 100 : 0),
    elapsedMs: elapsed,
    collisionDetails: collisionDetails.slice(0, MAX_DETAILS),
    collisionDetailsTruncated: skipTracking ? false : (seen ? count - seen.size : 0) > MAX_DETAILS,
    uuids,
    skipped: skipTracking,
  };
}

module.exports = { generate, generators };
