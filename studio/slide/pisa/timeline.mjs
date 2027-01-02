// 5本目「ピサの斜塔」。完璧にそろえたのに傾いている → 直す → 周りが傾く → 戻して「完璧」（studio/channel/DOPAMINE.md）
// 128BPM の16分音符（ステップ）で書いた時間表。映像と音の両方がここだけを見る。
export const FPS = 30, W = 1080, H = 1920, STEP = 60 / 128 / 4, HOLD = 76, THINK = 28, STEPS = 180 + THINK, END = STEPS * STEP;
export const NX = 54, NY = 96, N = NX * NY, BX = 9, BY = 12;
export const SINGLES = [2, 5, 7, 9, 11, 12, 13, 14], DROP = 16;
export const FAKE1 = 32, BURST = 36, FAKE2 = 59, SLAM = 66, CLOSE = 99, MISS = 107, LAST = 116, GLOW = 117, RISE = 116.6, TOP = 126, TEETER = 130, SINK = 140, FIX = 146.5, SNAP = 156, HEAL = 160, OUT = 170;
export const HOLE = [33, 16];                                         // 最後の1枚 = 塔のいちばん上の鐘
// 大きな塊が入れ替わった絵を、1拍に1手ずつ直していく「考える間」（HOLD から THINK ステップ、約3.3秒）を挟む。
// MOVES の時刻は実際のステップ、ほかの時刻は間を除いた通し番号で書く
export const real = s => s >= HOLD ? s + THINK : s, story = r => r < HOLD ? r : Math.max(HOLD, r - THINK);
export const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const mod = (a, n) => ((a % n) + n) % n;
const HOLE_ID = HOLE[1] * NX + HOLE[0];

// 輪: 盤の外周から内側へ、同心の四角いベルトコンベア
export const RINGS = [], ringOf = new Int16Array(N), slot = new Int16Array(N);
for (let r = 0; r < NX / 2; r++) { const a = [], x1 = NX - 1 - r, y1 = NY - 1 - r; for (let x = r; x < x1; x++) a.push(r * NX + x); for (let y = r; y < y1; y++) a.push(y * NX + x1); for (let x = x1; x > r; x--) a.push(y1 * NX + x); for (let y = y1; y > r; y--) a.push(y * NX + r); a.forEach((c, i) => { ringOf[c] = r; slot[c] = i; }); RINGS.push(a); }

const lines = (n, f) => Array.from({ length: n }, (_, l) => f(l)), noise = (n, len, q) => lines(n, l => Math.round((rnd(l * 3.7 + q * 91) - .5) * len * .95) || 1);
const bands = (n, size, len, q) => lines(n, l => { const b = Math.floor(l / size), k = len / (size === BX ? BY : BX), u = size === BX ? BY : BX, v = 1 + Math.floor(rnd(b * 5 + q * 13) * (k - 1)); return u * (v - (rnd(b + q * 3) > .5 ? k : 0)); });
const warp = (n, amp, q) => lines(n, l => Math.round(amp * Math.sin(l * (.05 + .16 * rnd(q)) + 6.28 * rnd(q + 40))) || (q % 2 ? (l % 3 ? 0 : 1) : (l % 4 ? 0 : -1)));
// 行って戻る手の戻り側。逆再生に見えないよう、同じ向きに流れ続けて端から戻ってくる（盤はつながっている）
const rest = (off, len, plus = 0) => off.map(o => { const w = mod(plus - o, len); return o > 0 ? w : w - len; });
const burst = noise(NY, NX, 173), dive = noise(NX, NY, 174), drift = lines(NY, l => Math.round(5 * Math.sin(l * .21)) || 1), slam = bands(NY, BY, NX, 178), blk = bands(NX, BX, NY, 179);
// 塊を1手ずつ直す: b = [帯の番号, ずらす塊の数]...
const fix = (kind, ...b) => { const [n, size, u] = kind === 'c' ? [NX, BX, BY] : [NY, BY, BX], o = new Map(b); return lines(n, l => u * (o.get(Math.floor(l / size)) ?? 0)); };
const ring = k => lines(NX / 2, l => (l % 2 ? 1 : -1) * k);
// phase: noise=1列ずつばらばら block=大ブロック warp=ゆがみが収まる
export const MOVES = [
  [19, 'c', 'noise', noise(NX, NY, 181)], [22, 'r', 'noise', noise(NY, NX, 182)], [25, 'c', 'noise', noise(NX, NY, 183)], [28, 'r', 'noise', noise(NY, NX, 184)], [30, 'c', 'warp', warp(NX, 7, 15)], [FAKE1, 'r', 'warp', warp(NY, 5, 16)],
  // ── 偽の完成1。すぐ崩す
  [BURST + 1, 'r', 'noise', burst], [41, 'ring', 'noise', ring(13)], [44, 'ring', 'noise', ring(13)], [47, 'ring', 'noise', ring(-26)],
  [50, 'c', 'noise', dive], [53, 'c', 'noise', rest(dive, NY)], [56, 'r', 'noise', drift], [FAKE2, 'r', 'noise', lines(NY, l => { const w = mod(-burst[l] - drift[l], NX); return l % 2 ? w : w - NX; })],
  // ── 大きな塊がばらばらの絵。無音のあと叩き、そこから1拍に1手。足元から直り、塔のてっぺんの段が最後に入る
  [SLAM, 'r', 'block', slam], [71, 'c', 'block', blk],
  ...[['r', [7, -2], [5, 3]], ['c', [0, -2], [3, 3]], ['r', [6, 2], [3, -3]], ['c', [2, -3], [5, 2]], ['r', [4, -2], [2, 2]], ['c', [4, 2], [1, -3]], ['r', [1, 3]], ['r', [0, -2]]].map(([k, ...b], i) => [HOLD + i * 4, k, 'block', fix(k, ...b)]),
  ...[84, 86, 88, 90, 92, 94, 96, 98].map((s, i) => [s + THINK, i % 2 ? 'r' : 'c', 'warp', warp(i % 2 ? NY : NX, [6, 5, 4, 3.5, 2.5, 2, 1.2, .6][i], 20 + i)]),
].map(([step, kind, phase, off]) => ({ step, kind, phase, off: off.map(Math.round) }));
export const durOf = i => MOVES[i].step === SLAM ? 5.5 : MOVES[i].step === BURST + 1 ? 2.2 : MOVES[i].phase === 'block' ? 3.2 : Math.min(3, (MOVES[i].step - (i ? MOVES[i - 1].step : DROP)) * .94);

export const applyMove = (m, c, sign = 1) => { const x = c % NX, y = Math.floor(c / NX); if (m.kind === 'c') return mod(y + sign * m.off[x], NY) * NX + x; if (m.kind === 'r') return y * NX + mod(x + sign * m.off[y], NX); const a = RINGS[ringOf[c]]; return a[mod(slot[c] + sign * m.off[ringOf[c]], a.length)]; };
// 完成形から逆向きに崩して作る。だから必ず本当に解ける。pos[i] = i手目の直前の配置（ピース番号 → マス）
export function build() {
  const M = MOVES.length, pos = Array(M + 1); let p = Array.from({ length: N }, (_, i) => i); pos[M] = p;
  for (let i = M - 1; i >= 0; i--) pos[i] = p = p.map(c => applyMove(MOVES[i], c, -1));
  const singles = [], dirs = [[1, 0], [0, -1], [-1, 0], [-1, 0], [0, 1], [1, 0], [0, 1], [1, 0]]; let s = pos[0].slice();
  for (let i = SINGLES.length - 1; i >= 0; i--) { const h = s[HOLE_ID], nb = mod((h % NX) + dirs[i][0], NX) + mod(Math.floor(h / NX) + dirs[i][1], NY) * NX, id = s.indexOf(nb), b = s.slice(); b[id] = h; b[HOLE_ID] = nb; singles[i] = { step: SINGLES[i], id, from: h, to: nb, before: b }; s = b; }
  return { moves: MOVES, pos, singles, start: s, startHole: s[HOLE_ID], HOLE_ID };
}
// 塔の軸の傾き（牌1段あたりの横ずれ）。写真から測った値
export const LEAN = .056, FOOT = 94;
const sm = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
// 倒れかける量（0〜1）。ゆっくり傾き、震えて、跳ね戻る
export const teeter = s => s < TEETER || s > SINK + 1 ? 0 : s < 137 ? sm((s - TEETER) / 5.5) + .05 * Math.sin(s * 7) * sm((s - 133) / 2) : Math.abs(Math.cos((s - 137) * 1.7)) * Math.exp(-(s - 137) * .95) * (1 - sm((s - 139.5) / 1.5));
// 直す量（1 = まっすぐ）。足元の段から順にずらしてまっすぐにし、行きすぎて反対へ倒れ、SNAP でばねのように元へ戻る
export const straighten = (s, y) => s < FIX ? 0 : s < SNAP ? sm((s - FIX - (FOOT - y) * .022) / 1.2) + 4.2 * sm((s - 150.4) / 3.2) + .14 * Math.sin(s * 8) * sm((s - 153) / 1) : 5.2 * Math.cos((s - SNAP) * 2.5) * Math.exp(-(s - SNAP) * .95) * (1 - sm((s - SNAP - 2.6) / 1.2));
