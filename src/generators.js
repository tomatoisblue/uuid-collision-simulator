const crypto = require('crypto');

// グローバルカウンタ
let globalCounter = 0;

// --- パターン1: Math.random() — 限られたプールからランダム選択 ---
// あらかじめ4096個のUUIDを生成し、Math.random()でその中からランダムに選ぶ
// → 有効なUUID空間は4096個のみ → 1万件生成すれば大半が衝突する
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
// 12ビットの線形合同法。周期は最大4096。
// パラメータ: a=5, c=1, m=4096 → 最大周期だが12bitしかない
let lcgState = (Date.now() & 0xfff);

function lcg12() {
  lcgState = (lcgState * 5 + 1) & 0xfff;
  return lcgState;
}

// LCGの出力をUUIDの各フィールドに分配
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
// 10ビットカウンタ（周期1024）でUUIDを生成。1万件では各値が約10回出現する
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

const generators = {
  'math-random': generateMathRandom,
  'lcg': generateLcg,
  'time-only': generateTimeOnly,
  'counter-time': generateCounterTime,
  'crypto': generateCrypto,
};

function generate(pattern, count) {
  const gen = generators[pattern];
  if (!gen) {
    throw new Error(`不明なパターン: ${pattern}`);
  }

  const start = performance.now();
  const uuids = new Array(count);
  const seen = new Map();
  const collisionDetails = [];

  for (let i = 0; i < count; i++) {
    const uuid = gen();
    uuids[i] = uuid;
    const prev = seen.get(uuid);
    if (prev !== undefined) {
      collisionDetails.push({ uuid, firstIndex: prev, secondIndex: i });
    } else {
      seen.set(uuid, i);
    }
  }
  const elapsed = Math.round((performance.now() - start) * 100) / 100;

  return {
    total: count,
    uniqueCount: seen.size,
    collisionEvents: collisionDetails.length,
    collisionRate: count > 0 ? Math.round((collisionDetails.length / count) * 10000) / 100 : 0,
    elapsedMs: elapsed,
    collisionDetails,
    uuids: count <= 1000 ? uuids : undefined,
  };
}

module.exports = { generate, generators };
