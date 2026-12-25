// 映像と音が共有する唯一の時間表。すべて 128BPM の16分音符（ステップ）で決める。12小節ちょうどでループする。
export const FPS = 30, W = 1080, H = 1920, STEP = 60 / 128 / 4, SIDE = 2;
const s = n => n * STEP;
export const HIT_STEPS = [4, 12, 20, 28, 36, 44, 60, 76, 92, 108, 124, 132, 136, 140];
export const HITS = HIT_STEPS.map(s);
export const LURE = s(84), TWIST = s(100), ASK2 = s(108), ROLL = s(148), REVEAL = s(156), LAND = s(160), LOOP = s(188), END = s(192), STEPS = 192;
export const dims = k => [2 ** Math.ceil(k / 2), 2 ** Math.floor(k / 2)];
export const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const tile = (k, i) => { const [n, m] = dims(k), c = i % n, r = Math.floor(i / n); return { c, r, x: ((c + .5) / n - .5) * SIDE, z: ((r + .5) / m - .5) * SIDE }; };
export const gapSteps = k => (HIT_STEPS[k] ?? 148) - HIT_STEPS[k - 1];
export const flip = k => (gapSteps(k) < 8 ? .2 : .3);
// 着地する16分音符: ドン・・カッカッ・カッカッ。倍速区間はドン・カッカッ
export const pattern = k => (k === 1 ? [3, 6] : gapSteps(k) < 8 ? [2, 3] : [3, 4, 6, 7]);
export const ring = (k, i, x, z) => { const n = pattern(k).length; return k <= 3 ? i % n : Math.min(n - 1, Math.floor(n * Math.max(Math.abs(x), Math.abs(z)) ** 2)); };
// 着地時刻（打撃からの秒）。同じ組の中は最大14msだけばらして、じゃらっとした手触りにする
export const land = (k, i, x, z) => pattern(k)[ring(k, i, x, z)] * STEP + .014 * rnd(i + k * 977);
// 長い間は市松模様で跳ねて拍をつなぐ [ステップ, どちらの組]
export const hops = k => (gapSteps(k) >= 16 ? [[8, 2], [11, 0], [14, 1]] : []);
export const levelAt = t => { let k = 0; while (k < 14 && t >= HITS[k] - 1e-6) k++; return k; };
