// 効果音・伴奏・鐘をすべて数式で合成する（素材音源なし）。
import fs from 'node:fs'; import * as T from './timeline.mjs';
const SR = 48000, TAU = Math.PI * 2, P5 = [0, 2, 4, 7, 9], note = i => 293.66 * 2 ** ((12 * Math.floor(i / 5) + P5[((i % 5) + 5) % 5]) / 12), S = n => n * T.STEP, { rnd } = T;
export function renderAudio(file) {
  const N = Math.round(T.END * SR), ch = [new Float32Array(N), new Float32Array(N)]; let sd = 7; const nz = () => ((sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
  // 末尾を越えた余韻は先頭へ回す → ループの継ぎ目が消える
  const add = (t, dur, pan, f) => { const s = Math.round(t * SR), n = dur * SR | 0, l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < n; i++) { const v = f(i / SR), j = (s + i + N) % N; ch[0][j] += v * l; ch[1][j] += v * r; } };
  const clack = (t, f, a, pan = 0, dec = 60) => { const p = rnd(t * 999 + f) * TAU; add(t, Math.min(.5, 7 / dec), pan, x => { const e = Math.exp(-x * dec); return a * (e * Math.sin(TAU * f * x + p) + .6 * e * e * Math.sin(TAU * f * 2.76 * x) + .3 * e ** 4 * Math.sin(TAU * f * 5.4 * x) + .55 * Math.exp(-x * 1700) * nz()) * Math.min(1, x * 5000); }); };
  const body = (t, a) => add(t, .3, 0, x => a * (Math.exp(-x * 24) * Math.sin(TAU * (78 * x + 3 * (1 - Math.exp(-x * 45)))) + .5 * Math.exp(-x * 60) * Math.sin(TAU * 410 * x)));
  const pluck = (t, f, a, pan = 0) => { const n = Math.round(SR / f), b = Float32Array.from({ length: n }, nz); for (let i = 0, p = 0; i < n; i++) p = b[i] = .55 * b[i] + .45 * p; let j = 0; add(t, 1.5, pan, () => { const v = b[j], q = (j + 1) % n; b[j] = .498 * (b[j] + b[q]); j = q; return v * a; }); };
  const bell = (t, f, a, pan = 0, len = 4) => { for (const [r, g, d] of [[.5, .5, .6], [1, 1, 1], [1.19, .55, 1.3], [1.5, .35, 1.6], [2, .6, 1.9], [2.52, .28, 2.8], [3.01, .2, 3.6], [4.1, .12, 5]]) add(t, len, pan, x => a * g * Math.exp(-x * d * 1.15) * Math.sin(TAU * f * r * (1 + (rnd(r) - .5) * .002) * x) * Math.min(1, x * 700)); add(t, .03, pan, x => a * .8 * Math.exp(-x * 260) * nz()); };
  const slide = (t, d, a, pan) => { let l = 0; add(t, d, pan, x => { const u = x / d; l += .25 * (nz() - l); return a * l * Math.sin(Math.PI * u) ** 1.2 * (.7 + .3 * Math.sin(TAU * 55 * x)); }); };
  // 1枚ずつ: スッ…カチッ
  T.SINGLES.forEach((s, i) => { slide(S(s - 1.7), S(1.7), .35, (i % 3 - 1) * .3); clack(S(s), 1180 * [1, 1.122, 1.26, 1.5, 1.68, 2][i], .5, (i % 3 - 1) * .3, 48); clack(S(s) + .004, 330, .3, 0, 60); body(S(s), .45); });
  // 大群: ジャラララ（列が通過するたびの爪音）→ ガチャッ（全列が拍で止まる）
  T.BULK.forEach((s, i) => {
    const d = S(T.durOf(i)), late = i > 28, big = .55 + .45 * Math.min(1, i / 16), n = Math.round(26 + 34 * Math.min(1, i / 18)); slide(S(s) - d, d, .28 * big, 0);
    for (let j = 0; j < n; j++) { const u = .12 + .82 * (j + rnd(j + i * 60)) / n; clack(S(s) - d + d * u, note(9 + (i % 5) + Math.floor(u * 6)) * (1 + .01 * rnd(j)), .055 * Math.sin(Math.PI * u) + .012, (rnd(j * 5 + i) - .5) * 1.7, 170); }
    for (let j = 0; j < 16; j++) clack(S(s) + .013 * rnd(j + i * 17), note(5 + [0, 1, 2, 4, 5, 7][j % 6] + (i % 4)) * (1 + .006 * rnd(j)), .13 * big, (rnd(j + i) - .5) * 1.5, 62); body(S(s), (late ? 1 : .75) * big);
  });
  // 伴奏: 3-3-2。終盤へ厚くなり、最後の1枚の前で全部消える
  const bass = [73.42, 73.42, 98, 110], riff = [0, 2, 4, 5, 4, 2, 5, 7, 5, 4, 2, 1]; let n = 0;
  for (let b = 0; b < T.STEPS; b++) {
    const t = S(b), m = b % 8, full = b >= 110; if (b >= 100 && b < 110) continue; if (b >= 135) continue; const lv = b < 18 ? .45 : Math.min(1, .6 + b / 160);
    if (b >= 18 && m % 4 === 0) add(t, .28, 0, x => .42 * lv * Math.exp(-x * 17) * Math.sin(TAU * (50 * x + 4 * (1 - Math.exp(-x * 36)))));
    if (m === 0 || m === 3 || m === 6) { pluck(t, bass[(b >> 4) % 4] * (m === 6 ? 2 : 1), .27 * lv); pluck(t, note(riff[n++ % 12] + (full || b > 64 ? 5 : 0)), .12 * lv, n % 2 ? .4 : -.4); }
    if (b >= 32) add(t, .05, .3, x => .035 * lv * [1, .4, .7, .4][b % 4] * Math.exp(-x * 120) * nz());
  }
  for (let b = 66; b < 98; b++) add(S(b), .06, b % 2 ? .3 : -.3, x => .004 * (b - 62) * Math.exp(-x * 80) * nz()); // 盛り上げ
  // 静寂 → 鼓動2つ → カチッ → 鐘
  for (const b of [102, 104, 106]) { body(S(b), .5); body(S(b) + .13, .3); }
  add(S(101.5), S(5), 0, x => .035 * Math.sin(Math.PI * x / S(5)) * (Math.sin(TAU * 1174.7 * x) + Math.sin(TAU * 1181 * x) + .5 * Math.sin(TAU * 1760 * x)));
  clack(S(T.LAST), 1760, .75, 0, 34); clack(S(T.LAST) + .003, 520, .55, 0, 45); body(S(T.LAST), 1);
  bell(S(T.GLOW), note(-5), .3, 0, 6); bell(S(110), note(5), .17, 0); [[112, 7, .3], [114, 9, -.3], [116, 10, .2], [119, 9, -.2], [120, 12, .3], [122, 10, -.3], [124, 7, .1], [128, 5, 0], [130, 9, -.2], [132, 10, .2]].forEach(([b, k, p]) => bell(S(b), note(k), .11, p, 3)); add(S(T.GLOW), 2.4, 0, x => .15 * Math.exp(-x * 2.1) * nz() * Math.min(1, x * 40));
  // 崩れて冒頭へ
  slide(S(T.OUT), S(8.6), .55, 0); for (let j = 0; j < 260; j++) { const u = rnd(j * 3.1); clack(S(T.OUT + 1 + 8 * u), note(16 - Math.floor(u * 9) + (j % 3)), .035, (rnd(j) - .5) * 1.8, 130); }
  const D = [[.0113, .17], [.0197, .14], [.0311, .11], [.0473, .08], [.0731, .05]], w = ch.map(c => c.slice()); for (const [d, a] of D) { const k = d * SR | 0; for (let i = 0; i < N; i++) { const j = (i - k + N) % N; ch[0][i] += a * w[1][j]; ch[1][i] += a * w[0][j]; } }
  let pk = 0; for (const c of ch) for (let i = 0; i < N; i++) { c[i] = Math.tanh(c[i] * 1.15); pk = Math.max(pk, Math.abs(c[i])); }
  const b = Buffer.alloc(44 + N * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40); for (let i = 0; i < N; i++) { b.writeInt16LE(ch[0][i] / pk * 29000 | 0, 44 + i * 4); b.writeInt16LE(ch[1][i] / pk * 29000 | 0, 46 + i * 4); } fs.writeFileSync(file, b);
}
