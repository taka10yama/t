// 効果音とBGMをすべて数式で合成する（素材音源なし）。牌の着地時刻は timeline.mjs から取るので映像と必ず一致する。
import fs from 'node:fs'; import * as T from './timeline.mjs';
const SR = 48000, TAU = Math.PI * 2, PENTA = [0, 2, 4, 7, 9];
const note = i => 293.66 * 2 ** ((12 * Math.floor(i / 5) + PENTA[((i % 5) + 5) % 5]) / 12);
export function renderAudio(file) {
  const N = Math.round(T.END * SR), L = new Float32Array(N), Rr = new Float32Array(N); let seed = 1; const nz = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
  const add = (t, dur, pan, f) => { const s = Math.round(t * SR), n = Math.min(N - s, dur * SR | 0), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = Math.max(0, -s); i < n; i++) { const v = f(i / SR); L[s + i] += v * l; Rr[s + i] += v * r; } };
  const clack = (t, f, g, pan, dec) => { // 陶器の牌: 非整数倍音＋ごく短い接触音
    const p = T.rnd(t * 999) * TAU; add(t, 6 / dec, pan, x => { const e = Math.exp(-x * dec); return g * (e * Math.sin(TAU * f * x + p) + .55 * e * e * Math.sin(TAU * f * 2.76 * x) + .3 * e ** 4 * Math.sin(TAU * f * 5.4 * x) + .5 * Math.exp(-x * 1800) * nz()) * Math.min(1, x * 4000); }); };
  const mallet = (t, g = 1) => { add(t, .5, 0, x => g * (.75 * Math.exp(-x * 13) * Math.sin(TAU * (62 * x + 5.5 * (1 - Math.exp(-x * 28)))) + .42 * Math.exp(-x * 42) * Math.sin(TAU * 540 * x) + .24 * Math.exp(-x * 65) * Math.sin(TAU * 1310 * x) + .35 * Math.exp(-x * 400) * nz())); };
  const pluck = (t, f, g, pan = 0, d = .996) => { const n = Math.round(SR / f), b = Float32Array.from({ length: n }, () => nz()); let j = 0, pv = 0; for (let i = 0; i < n; i++) { pv = b[i] = .55 * b[i] + .45 * pv; } add(t, 1.6, pan, () => { const v = b[j], q = (j + 1) % n; b[j] = d * .5 * (b[j] + b[q]); j = q; return v * g; }); };
  T.HITS.forEach((h, q) => {
    const k = q + 1, cnt = 2 ** k, use = Math.min(cnt, 520), step = cnt / use, base = 4 + k * .95, dec = 26 + k * 7; mallet(h, k > 11 ? .85 : 1);
    const seen = {};
    for (let j = 0; j < use; j++) { const i = Math.min(cnt - 1, Math.floor((j + T.rnd(j + k * 31)) * step)), { x, z } = T.tile(k, i), r = T.ring(k, i, x, z); (seen[r] ??= []).push([i, x, z]); }
    // 組ごとに音の高さを上げ、組の音量をそろえる → カッ↗カッ↗カッ↗カッ↗ のフレーズになる
    for (const [r, v] of Object.entries(seen)) for (const [i, x, z] of v) clack(h + T.land(k, i, x, z), note(Math.round(base + +r * 1.5) + (k > 5 && T.rnd(i) > .7 ? 2 : 0)) * (1 + (T.rnd(i) - .5) * .008), (+r % 2 ? .4 : .5) / v.length ** .56, x * .8, dec * (.85 + .3 * T.rnd(i + 5)));
    if (k > 7) for (const p of T.pattern(k)) add(h + p * T.STEP, .12, 0, x => .02 * (k - 6) * Math.exp(-x * 42) * nz()); // 細かい牌のシャッ
    for (const [st, grp] of T.hops(k)) for (let j = 0; j < 14; j++) clack(h + st * T.STEP + T.rnd(j) * .01, note(Math.round(base) + [3, 5, 0][grp]), .07, (T.rnd(j + 8) - .5) * 1.4, dec * 1.3);
  });
  // 伴奏: 3-3-2 のベースと琴、16分のシェイカー。誘導の後は無音にして落差を作る
  const bass = [73.42, 73.42, 98, 110], riff = [0, 2, 4, 5, 4, 2, 5, 7, 5, 4, 2, 1];
  for (let b = 0, n = 0; b < T.STEPS; b++) {
    const t = b * T.STEP, m = b % 8, bar = b >> 4; if ((b >= 99 && b < 107) || (b >= 148 && b < 160)) continue;
    if (m === 0) add(t, .3, 0, x => .4 * Math.exp(-x * 16) * Math.sin(TAU * (52 * x + 4 * (1 - Math.exp(-x * 35)))));
    if (m === 0 || m === 3 || m === 6) { pluck(t, bass[bar % 4] * (m === 6 ? 2 : 1), .26); pluck(t, note(riff[n++ % 12] + (b >= 160 ? 5 : 0)), .11, n % 2 ? .45 : -.45); }
    add(t, .05, .3, x => .03 * [1, .4, .7, .4][b % 4] * Math.exp(-x * 120) * nz());
  }
  // ブッブー
  for (const [t, d] of [[T.TWIST, .13], [T.TWIST + T.STEP * 2, .42]]) add(t, d, 0, x => { let v = 0; for (let h = 1; h < 12; h += 2) v += Math.sin(TAU * 131 * h * x) / h + .8 * Math.sin(TAU * 139 * h * x) / h; return .17 * v * Math.min(1, x * 200, (d - x) * 60); });
  // ドロロロ → ドン＋シャーン＋上昇和音
  for (let t = T.ROLL, i = 0; t < T.REVEAL; t += T.STEP / 2, i++) add(t, .16, i % 2 ? .2 : -.2, x => (.12 + .3 * (t - T.ROLL)) * Math.exp(-x * 26) * (Math.sin(TAU * (105 * x + 1.5 * (1 - Math.exp(-x * 50)))) + .35 * nz() * Math.exp(-x * 60)));
  add(T.REVEAL, .5, 0, x => .12 * Math.sin(Math.PI * x / .5) * Math.sin(TAU * (300 * x + 900 * x * x)));
  mallet(T.LAND, 1.25); add(T.LAND, 2, 0, x => .13 * Math.exp(-x * 2.6) * nz() * Math.min(1, x * 900)); [5, 7, 9, 10, 12, 15].forEach((n, i) => { const t = T.LAND + [2, 3, 4, 6, 7, 8][i] * T.STEP; clack(t, note(n), .3, (i - 2.5) * .25, 4.5); pluck(t, note(n), .22, (2.5 - i) * .25); });
  // 小さな部屋の残響 → 軽いコンプ
  for (const [d, g] of [[.0113, .2], [.0197, .16], [.0311, .12], [.0473, .09]]) { const n = d * SR | 0; for (let i = N - 1; i >= n; i--) { L[i] += g * Rr[i - n]; Rr[i] += g * L[i - n - 0]; } }
  let pk = 0; for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / 900); L[i] = Math.tanh(L[i] * 1.1) * f; Rr[i] = Math.tanh(Rr[i] * 1.1) * f; pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i])); }
  const b = Buffer.alloc(44 + N * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { b.writeInt16LE(L[i] / pk * 29000 | 0, 44 + i * 4); b.writeInt16LE(Rr[i] / pk * 29000 | 0, 46 + i * 4); } fs.writeFileSync(file, b);
}
if (import.meta.filename === process.argv[1]) { fs.mkdirSync('out', { recursive: true }); renderAudio('out/test.wav'); }
