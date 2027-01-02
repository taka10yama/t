// 5本目「ピサの斜塔」の音。moai/audio.mjs から分けた。牌の音（数式で合成）＋伴奏（music.mjs）＋煽りの声（voice/）を混ぜる。
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import * as T from './timeline.mjs'; import { renderMusic } from './music.mjs';
let P5 = [0, 3, 5, 7, 10]; // 牌の音階。最後の1枚で短調から長調へ
const SR = 48000, TAU = Math.PI * 2, MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], note = i => 293.66 * 2 ** ((12 * Math.floor(i / 5) + P5[((i % 5) + 5) % 5]) / 12), S = n => T.real(n) * T.STEP, HS = h => (T.HOLD + h) * T.STEP, RS = r => r * T.STEP, { rnd } = T, N = Math.round(T.END * SR), DIR = path.join(import.meta.dirname, '..');
const cl = x => Math.min(1, Math.max(0, x)), bus = () => [new Float32Array(N), new Float32Array(N)]; let sd = 7; const nz = () => ((sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
// 末尾を越えた余韻は先頭へ回す → ループの継ぎ目が消える
const adder = ch => (t, dur, pan, f) => { const s = Math.round(t * SR), n = dur * SR | 0, l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < n; i++) { const v = f(i / SR), j = (s + i + N) % N; ch[0][j] += v * l; ch[1][j] += v * r; } };
function tiles() {
  const ch = bus(), add = adder(ch); P5 = MIN;
  const clack = (t, f, a, pan = 0, dec = 60) => { const p = rnd(t * 999 + f) * TAU; add(t, Math.min(.5, 7 / dec), pan, x => { const e = Math.exp(-x * dec); return a * (e * Math.sin(TAU * f * x + p) + .6 * e * e * Math.sin(TAU * f * 2.76 * x) + .3 * e ** 4 * Math.sin(TAU * f * 5.4 * x) + .55 * Math.exp(-x * 1700) * nz()) * Math.min(1, x * 5000); }); };
  const body = (t, a, f = 78) => add(t, .5, 0, x => a * (Math.exp(-x * 20) * Math.sin(TAU * (f * x + 3 * (1 - Math.exp(-x * 45)))) + .5 * Math.exp(-x * 60) * Math.sin(TAU * 410 * x)));
  const slide = (t, d, a, pan) => { let l = 0; add(t, d, pan, x => { const u = x / d; l += .25 * (nz() - l); return a * l * Math.sin(Math.PI * u) ** 1.2 * (.7 + .3 * Math.sin(TAU * 55 * x)); }); };
  T.SINGLES.forEach((s, i) => { const d = Math.min(1.7, (s - (i ? T.SINGLES[i - 1] : 0)) * .92), p = (i % 3 - 1) * .3; slide(S(s - d), S(d), .35, p); clack(S(s), note(9 + i), .5, p, 48); clack(S(s) + .004, 330, .3, 0, 60); body(S(s), .4); });
  T.MOVES.forEach((m, i) => {
    const s = m.step, d = S(T.durOf(i)), ring = m.kind === 'ring', block = m.phase === 'block', slam = s === T.SLAM, warp = m.phase === 'warp', n = slam ? 20 : ring ? 64 : block ? 10 : 46;
    slide(RS(s) - d, d, block ? .6 : .26, 0);
    for (let j = 0; j < n; j++) { const u = .1 + .84 * (j + rnd(j + i * 60)) / n; clack(RS(s) - d + d * u, note((ring ? 12 + (j % 5) : 9 + (i % 5) + Math.floor(u * 6))), .055 * Math.sin(Math.PI * u) + .012, ring ? Math.sin(u * TAU * 1.5 + i) * .95 : (rnd(j * 5 + i) - .5) * 1.7, 170); }
    if (block) for (let j = 0; j < 7; j++) { clack(RS(s) + .02 * rnd(j + i * 9), 190 + 60 * j, .3, (rnd(j + i) - .5) * 1.4, 26); } // 重い塊どうしが噛み合う
    for (let j = 0; j < (slam ? 40 : 16); j++) clack(RS(s) + (slam ? .035 : .013) * rnd(j + i * 17), note((warp ? 5 + i - 18 : 5) + [0, 1, 2, 4, 5, 7][j % 6]), slam ? .16 : .13, (rnd(j + i) - .5) * 1.6, 62); body(RS(s), slam ? 1.6 : block ? 1.2 : .8, block || slam ? 52 : 78);
  });
  clack(S(T.MISS), 1180, .55, .15, 40); clack(S(T.MISS) + .004, 300, .4, .15, 40); for (const [d, v] of [[1.0, .3], [1.9, .2], [2.7, .12]]) clack(S(T.MISS + d), 820, v, .15, 70); // 惜しい外れ: 乗り上げて、かたかた揺れる
  P5 = MAJ; clack(S(T.LAST), 1760, .8, 0, 34); clack(S(T.LAST) + .003, 520, .6, 0, 45);
  for (let j = 0; j < 130; j++) { const u = j / 130; clack(S(T.RISE + .3 + u * 9.5), note(Math.floor(u * 22) + (j % 3)), .1, (rnd(j) - .5) * 1.4, 55); } slide(S(T.RISE), S(9.5), .6, 0); // 塔が立ち上がる
  // 最後の1枚は鐘。大きな鐘の音（倍音をずらして重ねる）
  const gong = (t, f, a) => [[.5, .5, .5], [1, 1, .8], [1.19, .7, 1.1], [1.5, .5, 1.3], [2, .9, 1.5], [2.66, .4, 2.4], [3.01, .3, 3], [4.1, .2, 4.5]].forEach(([m, g, k], i) => add(t, 4, (i % 3 - 1) * .3, x => a * g * Math.exp(-x * k) * Math.sin(TAU * f * m * x + i) * Math.min(1, x * 900)));
  gong(S(T.LAST), 293.66, .5); gong(S(124), 293.66, .26); gong(S(T.HEAL), 293.66, .5); gong(S(T.HEAL + 4), 440, .24);
  // 倒れかける: きしみが詰まっていき、ふるえて、がたんと戻る
  for (let j = 0; j < 26; j++) { const u = j / 26, t = S(T.TEETER + .3 + 6.6 * Math.sqrt(u)); clack(t, 240 + 340 * u + 60 * rnd(j), .2 + .2 * u, .2 + .5 * u, 30); add(t, .16, .4, x => .1 * Math.sin(TAU * (170 + 240 * u) * x + 5 * Math.sin(TAU * 31 * x)) * Math.exp(-x * 16)); }
  body(S(138.4), 1.3, 52); for (let j = 0; j < 22; j++) clack(S(138.3) + .03 * rnd(j), note(4 + j % 7), .14, (rnd(j) - .5) * 1.5, 50); body(S(139.8), .6, 60);
  // 直す: 足元の段から順に、かちかちとずれていく
  for (let y = T.FOOT; y > 2; y -= 2) { const u = (T.FOOT - y) / 92; clack(S(T.FIX + .6 + (T.FOOT - y) * .022), note(4 + Math.floor(u * 18)), .2, (u - .5), 90); }
  // 行きすぎて反対へ倒れる: きしみ
  for (let j = 0; j < 18; j++) { const u = j / 18, t = S(150.6 + 5 * u); clack(t, 560 - 260 * u, .2, -.2 - .5 * u, 30); add(t, .16, -.4, x => .11 * Math.sin(TAU * (420 - 220 * u) * x + 5 * Math.sin(TAU * 31 * x)) * Math.exp(-x * 16)); }
  // ばねのように戻る
  body(S(T.SNAP), 1.5, 50); let bp = 0; add(S(T.SNAP), 1.1, 0, x => { bp += (130 + 190 * Math.exp(-x * 3) + 70 * Math.exp(-x * 2.5) * Math.cos(TAU * 7.5 * x)) / SR; return .5 * Math.exp(-x * 3.6) * (Math.sin(TAU * bp) + .4 * Math.sin(TAU * 2 * bp)) * Math.min(1, x * 300); });
  for (let j = 0; j < 46; j++) clack(S(T.SNAP) + .5 * rnd(j) ** 2, note(3 + j % 12), .13, (rnd(j + 3) - .5) * 1.7, 70);
  for (let h = 0; h < T.THINK; h += 2) { const k = h / 2 % 2; clack(HS(h), k ? 1500 : 2050, .3 + .01 * h, k ? .2 : -.2, 75); if (h % 8 === 0) { body(HS(h), .7, 60); body(HS(h + 1.3), .45, 56); } } // 考える間: 時計と鼓動
  for (let j = 0; j < 70; j++) { const u = j / 70; clack(S(T.SINK + .5 + u * 5), note(18 - Math.floor(u * 9) + (j % 2)), .04, (rnd(j) - .5) * 1.6, 90); }
  slide(S(T.OUT), S(8.6), .5, 0); for (let j = 0; j < 260; j++) { const u = rnd(j * 3.1); clack(S(T.OUT + 1 + 8 * u), note(16 - Math.floor(u * 9) + (j % 3)), .07, (rnd(j) - .5) * 1.8, 130); }
  return ch;
}
// 低音・和音の厚み・上昇音・衝撃音（電子音の層）
function synth() {
  const ch = bus(), add = adder(ch), hz = k => 440 * 2 ** ((k - 69) / 12);
  const saw = (s, len, ks, a, bright) => { for (const k of ks) for (let v = 0; v < 6; v++) { const f = hz(k) * 2 ** ((v - 2.5) * 9 / 1200); let p = rnd(v + k * 7), l1 = 0, l2 = 0; add(S(s), S(len) + .12, (v - 2.5) / 3, x => { p += f / SR; if (p > 1) p -= 1; const c = Math.min(.6, (bright(x) * TAU) / SR); let y = p * 2 - 1; if (p < f / SR) y *= .5; l1 += c * (y - l1); l2 += c * (l1 - l2); return a * l2 * Math.min(1, x * 60) * cl((S(len) + .12 - x) / .12); }); } };
  const sub = (s, len, k, a) => add(S(s), S(len), 0, x => a * (.45 * Math.sin(TAU * hz(k) * x) + .3 * Math.sin(TAU * hz(k) * 2 * x) + .16 * Math.sin(TAU * hz(k) * 3 * x)) * Math.min(1, x * 200) * cl((S(len) - x) / .03));
  const riser = (a, b, g) => { let l = 0, hp = 0; const d = S(b - a); add(S(a), d, 0, x => { const u = x / d, c = .02 + .5 * u * u; l += c * (nz() - l); hp += .02 * (l - hp); return g * u ** 2.4 * ((l - hp) + .25 * Math.sin(TAU * (180 * x + 520 * x * u * u))); }); };
  const boom = (s, g) => { add(S(s), 2.6, 0, x => g * Math.exp(-x * 1.9) * Math.sin(TAU * (34 * x + 6 * (1 - Math.exp(-x * 14))))); let l = 0; add(S(s), 1.6, 0, x => { l += .35 * Math.exp(-x * 3) * (nz() - l); return g * .8 * Math.exp(-x * 3.2) * l; }); };
  // 前半はニ短調、最後の1枚からニ長調
  for (const [a, b, k, c] of [[16, 24, 26, [50, 57]], [24, 28, 34, [53, 58]], [28, 32, 24, [52, 60]], [32, 36, 29, [53, 57, 60]], [36, 42, 31, [50, 58]], [42, 48, 24, [52, 60]], [66, 72, 26, [50, 57, 65]], [72, 78, 34, [53, 58, 65]], [78, 84, 31, [50, 58, 67]], [84, 88, 26, [50, 57, 65]], [88, 92, 34, [53, 58, 65]], [92, 96, 24, [52, 60, 67]], [96, 99, 33, [57, 61, 69]]]) { sub(a, b - a, k < 28 ? k + 12 : k, .3); saw(a, b - a, c, .05, x => a >= 84 ? 900 + 5200 * (S(a - 84) + x) / S(15) : 1500 + 700 * Math.sin(x * 9)); }
  for (const [a, b, k, c] of [[116, 124, 38, [50, 57, 62, 66, 74]], [124, 128, 31, [50, 55, 62, 67, 71]], [128, 130, 33, [52, 57, 61, 64, 69]], [160, 170, 38, [50, 57, 62, 66, 74]]]) { sub(a, b - a, k, .32); saw(a, b - a, c, .05, () => 4200); }
  riser(6, 16, .5); riser(28, 32, .3); riser(59, 66, .8); riser(86, 99, .7); riser(130, 137, .45); riser(147, 156, .4); riser(172, 180, .5); boom(16, .7); boom(36.5, .6); boom(66, 1); boom(116, 1); boom(126, 1); boom(138.4, .7); boom(T.SNAP, .9); boom(T.HEAL, 1);
  add(S(59), S(1), 0, () => 0); return ch;
}
const load = f => { const r = spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-af', 'highpass=f=95,equalizer=f=3200:t=q:w=1:g=3,acompressor=threshold=-20dB:ratio=4:attack=4:release=90:makeup=2.2', '-ac', '1', '-ar', SR, '-f', 'f32le', '-'].map(String), { maxBuffer: 1 << 28 }); return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length)); };
let base; // 伴奏と牌の音は言語によらず同じ
export function renderAudio(file, lang) {
  base ??= { sfx: tiles(), syn: synth(), mus: renderMusic(path.dirname(file)) };
  const lines = lang ? JSON.parse(fs.readFileSync(path.join(DIR, 'voice.json')))[lang] : [], vo = new Float32Array(N), duck = new Float32Array(N).fill(1), pump = new Float32Array(N).fill(1), gate = new Float32Array(N).fill(1);
  lines.forEach((l, i) => { const f = path.join(DIR, 'voice', `${lang}_${i}.wav`); if (!fs.existsSync(f)) return console.log(`${lang}_${i} の声がないので無音`); const a = load(f), s = Math.round((l.hold ? HS(l.hold) : S(l.step)) * SR); let e = 0; for (const v of a) e += v * v; const g = .17 / Math.sqrt(e / a.length); for (let j = 0; j < a.length; j++) vo[(s + j) % N] += Math.tanh(a[j] * g * 1.1) ; for (let j = -2400; j < a.length + 7200; j++) { const k = (s + j + N) % N, d = j < 0 ? 1 + j / 2400 : j < a.length ? 1 : 1 - (j - a.length) / 7200; duck[k] = Math.min(duck[k], 1 - .7 * d); } });
  for (let b = 16; b < 168; b += 4) if ((b < 48 || b >= 66) && !(b >= 99 && b < 116) && !(b >= 128 && b < 160) && !(b === 32)) { const s = S(b) * SR | 0; for (let i = 0; i < S(4) * SR; i++) pump[s + i] = Math.min(pump[s + i], 1 - .6 * Math.exp(-i / SR * 9)); }
  for (const [a, b] of [[60.5, 66], [99.3, 106.8], [107.1, 116]]) for (let i = S(a) * SR | 0; i < S(b) * SR; i++) gate[i] = Math.max(.12, 1 - (i / SR - S(a)) * 9) + (a > 90 ? .4 * cl((i / SR - S(a)) * 3) : 0);
  const { sfx, syn, mus } = base, out = bus();
  for (let c = 0; c < 2; c++) { const o = out[c];
    for (const [n, g, p] of [['drums', 1.05, 0], ['low', .8, .8], ['high', 1.75, .3]]) { const m = mus[n]; for (let i = 0; i * 2 + c < m.length && i < N * 1.2; i++) { const k = i % N; o[k] += m[i * 2 + c] * MUS * g * (1 - p + p * pump[k]) * gate[k] * duck[k] * swell(k / SR / T.STEP); } }
    for (let i = 0; i < N; i++) o[i] += syn[c][i] * .4 * (1 - .8 * (1 - pump[i])) * duck[i] + sfx[c][i] * .42 * (.25 + .75 * duck[i]) + vo[i] * 2.2; }
  let e = 0; for (const o of out) for (const v of o) e += v * v; const G = .165 / Math.sqrt(e / N / 2); // ならして、軽く歪ませて止める
  const b = Buffer.alloc(44 + N * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
  let env = 1; const look = 240; for (let i = 0; i < N; i++) { let pk = 0; const j = (i + look) % N; pk = Math.max(Math.abs(out[0][j]), Math.abs(out[1][j])) * G; const want = pk > .86 ? .86 / pk : 1; env = want < env ? env + (want - env) * .02 : env + (1 - env) * .00012; for (let c = 0; c < 2; c++) { const v = out[c][i] * G * env, a = Math.abs(v), y = a < .7 ? v : Math.sign(v) * (.7 + .19 * Math.tanh((a - .7) / .19)); b.writeInt16LE(Math.round(y * 32767), 44 + i * 4 + c * 2); } } fs.writeFileSync(file, b);
  const rms = x => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length).toFixed(4); if (process.env.LEVELS) console.log('rms', Object.entries(mus).map(([k, v]) => k + ' ' + rms(v)).join(' '), 'synth', rms(syn[0]), 'tiles', rms(sfx[0]), 'voice', rms(vo));
}
const MUS = 2.7, swell = s => s < 16 || (s > 48 && s < 59) ? 1.5 : s > T.HOLD && s < T.HOLD + T.THINK ? 1.3 : 1; // 静かな場面を持ち上げる
