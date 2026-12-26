// 128BPM の16分音符（ステップ）で書いた時間表。映像と音の両方がここだけを見る。
export const FPS = 30, W = 1080, H = 1920, STEP = 60 / 128 / 4, STEPS = 160, END = STEPS * STEP;
export const NX = 54, NY = 96, N = NX * NY, BX = 9, BY = 12;         // BX×BY 枚で大ブロック1つ
export const SINGLES = [3, 6, 8, 10, 12, 13, 14, 15];                // 1枚ずつ、だんだん速く
export const DROP = 16;                                              // 一斉に跳ねて引く
// 種類: r=行 c=列 ring=輪 / phase: noise=完全な混沌 block=大ブロック warp=ゆがみが収まる
export const MOVES = [
  [20, 'r'], [24, 'c'], [28, 'r'], [30, 'c'],
  [34, 'ring'], [38, 'ring'], [41, 'ring'], [44, 'ring'],            // 逆回転するピラミッド
  [48, 'c'], [52, 'r'], [56, 'c'], [66, 'r'],                        // 低空飛行 → 静寂 → 一撃
].map(([step, kind]) => ({ step, kind, phase: 'noise' })).concat(
  [70, 73, 76, 78, 80].map((step, i) => ({ step, kind: i % 2 ? 'r' : 'c', phase: 'block' })),
  [84, 86, 88, 90, 92, 94, 96, 98].map((step, i) => ({ step, kind: i % 2 ? 'r' : 'c', phase: 'warp' })));
export const SLAM = 66, CLOSE = 99, LAST = 108, GLOW = 109, RISE = 111, TOP = 124, SINK = 132, HEAL = 139, OUT = 150;
export const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n;
export const HOLE = [27, 14], CROP_X = 49 / 500;                      // 最後の1枚の定位置 = 十字架の中心
const HOLE_ID = HOLE[1] * NX + HOLE[0];
export const durOf = i => MOVES[i].step === SLAM ? 5.5 : Math.min(MOVES[i].phase === 'block' ? 2.4 : 3, (MOVES[i].step - (i ? MOVES[i - 1].step : DROP)) * .94);

// 輪: 盤の外周から内側へ、同心の四角いベルトコンベア
export const RINGS = [], ringOf = new Int16Array(N), slot = new Int16Array(N);
for (let r = 0; r < NX / 2; r++) { const a = [], x1 = NX - 1 - r, y1 = NY - 1 - r; for (let x = r; x < x1; x++) a.push(r * NX + x); for (let y = r; y < y1; y++) a.push(y * NX + x1); for (let x = x1; x > r; x--) a.push(y1 * NX + x); for (let y = y1; y > r; y--) a.push(y * NX + r); a.forEach((c, i) => { ringOf[c] = r; slot[c] = i; }); RINGS.push(a); }

export const applyMove = (m, c, sign = 1) => { const x = c % NX, y = Math.floor(c / NX); if (m.kind === 'c') return mod(y + sign * m.off[x], NY) * NX + x; if (m.kind === 'r') return y * NX + mod(x + sign * m.off[y], NX); const a = RINGS[ringOf[c]]; return a[mod(slot[c] + sign * m.off[ringOf[c]], a.length)]; };
// 完成形から逆向きに崩して作る。だから必ず本当に解ける。pos[i] = i手目の直前の配置（ピース番号 → マス）
export function build() {
  const M = MOVES.length, moves = [], pos = Array(M + 1); let p = Array.from({ length: N }, (_, i) => i); pos[M] = p;
  for (let i = M - 1; i >= 0; i--) {
    const q = M - i, d = MOVES[i], n = d.kind === 'ring' ? RINGS.length : d.kind === 'c' ? NX : NY, len = d.kind === 'c' ? NY : NX, f = .08 + .35 * rnd(q), ph = rnd(q + 40) * 6.28, amp = Math.min(len * .4, 1.3 * 1.33 ** q), size = d.kind === 'c' ? BY : BX, band = d.kind === 'c' ? BX : BY;
    const off = Array.from({ length: n }, (_, l) => {
      if (d.kind === 'ring') return (l % 2 ? 1 : -1) * 13;
      if (d.phase === 'block') { const b = Math.floor(l / band), k = len / size; return size * ((1 + Math.floor(rnd(b * 5 + q * 13) * (k - 1))) - (rnd(b + q * 3) > .5 ? k : 0)); }
      if (d.phase === 'warp') return Math.round(Math.min(6.5, amp) * Math.sin(l * f * .55 + ph) + (q < 3 ? rnd(l * 3.7 + q * 91) - .5 : 0)) || (q < 3 ? (l % 2 ? 1 : -1) : 1);
      return Math.round((rnd(l * 3.7 + q * 91) - .5) * len * .95) || 1;
    });
    const m = moves[i] = { ...d, off }; p = p.map(c => applyMove(m, c, -1)); pos[i] = p;
  }
  const singles = [], dirs = [[1, 0], [0, -1], [-1, 0], [-1, 0], [0, 1], [1, 0], [0, 1], [1, 0]]; let s = pos[0].slice();
  for (let i = SINGLES.length - 1; i >= 0; i--) { const h = s[HOLE_ID], nb = mod((h % NX) + dirs[i][0], NX) + mod(Math.floor(h / NX) + dirs[i][1], NY) * NX, id = s.indexOf(nb), b = s.slice(); b[id] = h; b[HOLE_ID] = nb; singles[i] = { step: SINGLES[i], id, from: h, to: nb, before: b }; s = b; }
  return { moves, pos, singles, start: s, startHole: s[HOLE_ID], HOLE_ID };
}
