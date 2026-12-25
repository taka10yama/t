// 128BPM の16分音符（ステップ）で書いた時間表。映像と音の両方がここだけを見る。
// 全体は144ステップ = サグラダ・ファミリアの144年。
export const FPS = 30, W = 1080, H = 1920, STEP = 60 / 128 / 4, STEPS = 144, END = STEPS * STEP;
export const NX = 54, NY = 96, N = NX * NY;
export const SINGLES = [3, 6, 8, 11, 14, 16];                       // 1枚ずつ: カチ・カチ・カチ
export const BULK = [20, 24, 28, 30, 32, 35, 38, 40, 43, 46, 48, 51, 54, 56, 59, 62, 64, ...Array.from({ length: 12 }, (_, i) => 66 + i * 2), 92, 96, 100];
export const CLOSE = 101, LAST = 108, GLOW = 109, OUT = 134;         // 十字架へ寄る / 最後の1枚 / 点灯 / 冒頭へ戻る
export const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n;
export const HOLE = [27, 14], CROP_X = 49 / 500;                      // 最後の1枚の定位置 = 十字架の中心
const HOLE_ID = HOLE[1] * NX + HOLE[0];

// 完成形から逆向きに崩して作る。だから必ず本当に解ける。
// moves[i] = { step, axis: 0横/1縦, off: 各行(列)のずれ }  pos[i] = その手の直前の配置（ピース番号 → マス）
export function build() {
  const M = BULK.length, moves = [], pos = Array(M + 1); let p = Array.from({ length: N }, (_, i) => i); pos[M] = p;
  for (let i = M - 1; i >= 0; i--) {
    const q = M - i, axis = q % 2, n = axis ? NX : NY, len = axis ? NY : NX, amp = Math.min(len * .45, 1.3 * 1.36 ** q), noise = q < 7 ? 0 : Math.min(len / 2, 1.5 ** (q - 6)), f = .08 + .35 * rnd(q), ph = rnd(q + 40) * 6.28;
    const off = Array.from({ length: n }, (_, l) => { let v = Math.round(amp * Math.sin(l * f + ph) + (rnd(l * 3.7 + q * 91) - .5) * 2 * noise); return v || (l % 2 ? 1 : -1); });
    p = p.map(c => { const x = c % NX, y = Math.floor(c / NX); return axis ? mod(y - off[x], NY) * NX + x : y * NX + mod(x - off[y], NX); });
    moves[i] = { step: BULK[i], axis, off }; pos[i] = p;
  }
  // 冒頭の1枚ずつの手（穴の隣が穴へ滑る）を、さらに逆向きに足す
  const singles = [], dirs = [[1, 0], [0, -1], [-1, 0], [-1, 0], [0, 1], [1, 0]]; let s = pos[0].slice();
  for (let i = SINGLES.length - 1; i >= 0; i--) { const h = s[HOLE_ID], nb = mod((h % NX) + dirs[i][0], NX) + mod(Math.floor(h / NX) + dirs[i][1], NY) * NX, id = s.indexOf(nb); const b = s.slice(); b[id] = h; b[HOLE_ID] = nb; singles[i] = { step: SINGLES[i], id, from: h, to: nb, before: b }; s = b; }
  return { moves, pos, singles, start: s, startHole: s[HOLE_ID], HOLE_ID };
}
export const durOf = i => Math.min(3, (BULK[i] - (i ? BULK[i - 1] : SINGLES.at(-1))) * .92);
