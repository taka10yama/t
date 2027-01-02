// 4本目「モアイ」の伴奏。前半は太鼓と笛の謎めいた短調、最後の1枚から合唱と太鼓の長調へ。0-16 緊張 / 16- 突進 / 32- 見えた！（止まる）/ 36- 奪われる / 48- 潜る / 60- 無音 / 66- 一撃 / 84- 追い込み / 99- 息を止める / 116- 解放（長調）
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import * as T from './timeline.mjs';
const FONT = process.env.SOUNDFONT ?? '/usr/share/sounds/sf3/MuseScore_General_Full.sf3', PPQ = 480, TPS = PPQ / 4;
const G = { spic: 48, trem: 44, pizz: 45, brass: 61, bone: 57, horn: 60, choir: 52, timp: 47, bell: 14, harp: 46, piano: 0, glock: 9, taiko: 116, cello: 42, bass: 43, flute: 75, marimba: 12, log: 115, voice: 53 };
export function score() {
  const st = { drums: [], low: [], high: [] }, put = (stem, inst, step, len, key, vel, pan = 64) => st[stem].push({ inst, step: T.real(step), len, key, vel: Math.max(1, Math.min(127, Math.round(vel))), pan });
  const D = (s, k, v) => put('drums', 'kit', s, .5, k, v), chord = (stem, inst, s, l, ks, v, pan) => ks.forEach(k => put(stem, inst, s, l, k, v, pan));
  // 和音: [開始, 終わり, 低音, 構成音]
  const H = [[0, 16, 38, [62, 65, 69]], [16, 24, 38, [62, 65, 69]], [24, 28, 34, [62, 65, 70]], [28, 32, 36, [64, 67, 72]], [32, 36, 41, [65, 69, 72]], [36, 42, 31, [62, 67, 70]], [42, 48, 36, [64, 67, 72]], [48, 60, 34, [62, 65, 70]], [66, 72, 38, [62, 65, 69]], [72, 78, 34, [62, 65, 70]], [78, 84, 31, [62, 67, 70]], [84, 88, 38, [62, 65, 69]], [88, 92, 34, [62, 65, 70]], [92, 96, 36, [64, 67, 72]], [96, 99, 33, [61, 64, 69]],
    [116, 124, 38, [62, 66, 69]], [124, 128, 36, [60, 64, 67]], [128, 132, 31, [62, 67, 71]], [132, 135, 33, [61, 64, 69]], [135, 140, 38, [62, 66, 69]], [140, 144, 36, [60, 64, 67]], [144, 148, 31, [62, 67, 71]], [148, 159, 38, [62, 66, 69]]];
  const at = s => H.find(h => s >= h[0] && s < h[1]);
  // 緊張: 刻みがだんだん詰まる
  for (let s = 0; s < 16; s++) { put('high', 'spic', s, .6, [50, 50, 57, 50, 53, 50, 57, 48][s % 8], 42 + s * 3.4 + (s % 4 ? 0 : 14), 44); if (s % 2 === 0) put('high', 'pizz', s, .5, 74 - (s % 4) * 1.5 | 0, 50 + s * 2, 84); }
  chord('low', 'cello', 0, 16, [38, 45], 60); for (let s = 8; s < 16; s += s < 12 ? 2 : 1) put('drums', 'taiko', s, 1, 48, 50 + s * 4);
  // 突進・一撃後・追い込み・解放
  for (let s = 16; s < 159; s++) {
    const h = at(s); if (!h || (s > 33 && s < 36)) continue; /* 絵が見えた瞬間に止まる */ const [a, , b, c] = h, big = s >= 116, dive = s >= 48 && s < 60, m = s % 16, arp = [c[0], c[1], c[2], c[1], c[0] + 12, c[2], c[1], c[2]];
    const lift = s < 48 ? 0 : s < 66 ? -14 : s < 84 ? 4 : s < 99 ? 6 + (s - 84) * .8 : 10;
    if (!dive) { put('high', 'spic', s, .55, arp[s % 8], 74 + lift + (s % 4 ? 0 : 18), 40); put('high', 'spic', s, .55, arp[(s + 4) % 8] + (s >= 84 ? 12 : -12), 66 + lift + ((s + 2) % 4 ? 0 : 14), 90); }
    else if (s % 2 === 0) { put('high', 'harp', s, 3, arp[(s / 2) % 8] + 12, 74, 40 + (s % 8) * 6); put('high', 'piano', s, 3, arp[(s / 2 + 3) % 8], 62); }
    if ([0, 3, 6].includes(s % 8) && !dive) { put('low', 'bass', s, 1.6, b, 104); put('low', 'cello', s, 1.4, b + 12, 100 + lift / 2); if (s >= 24) chord('low', 'bone', s, 1.3, [b + 12, b + 19], 78 + lift); }
    if (s === a) { chord('low', 'voice', s, h[1] - a, big ? [...c, c[0] + 12] : c, dive ? 92 : 74 + lift); chord('low', 'horn', s, h[1] - a, [c[0], c[2]].map(k => k - 12), dive ? 60 : 82 + lift); if (big) chord('low', 'brass', s, h[1] - a - .3, c, 96); put('low', 'timp', s, 2, b < 36 ? b + 12 : b, 100 + lift); }
    // 太鼓とドラム
    if (!dive) { if (s % 4 === 0) { D(s, 36, 118); put('drums', 'taiko', s, 1, 43, 104); } if (s % 8 === 4) { D(s, 38, 104 + lift); D(s, 39, 84); } if ([3, 6, 11, 14].includes(m)) put('drums', 'taiko', s, 1, 50 + (m % 3) * 2, 80 + lift); D(s, m % 4 === 2 ? 46 : 42, m % 4 === 2 ? 74 : 44 + (m % 2 ? 0 : 14)); }
    else if (s % 8 === 0) { put('drums', 'taiko', s, 2, 40, 96); }
  }
  // 突進の旋律。解放で長調になって戻ってくる
  for (const [s, l, k] of [[16, 3, 62], [19, 1, 62], [20, 2, 69], [22, 2, 67], [24, 3, 70], [27, 1, 69], [28, 2, 67], [30, 2, 64], [32, 2, 72], [36, 3, 74], [39, 1, 72], [40, 2, 70], [42, 3, 72], [45, 1, 70], [46, 2, 67], [66, 3, 74], [69, 1, 74], [70, 2, 77], [72, 3, 77], [75, 1, 79], [76, 2, 77], [78, 4, 79], [82, 2, 74], [84, 4, 77], [88, 4, 77], [92, 3, 79], [95, 1, 79], [96, 3, 81]]) { put('high', 'horn', s, l, k - (k > 74 ? 12 : 0), 112, 52); put('high', 'trem', s, l, k + 12, 88, 78); if (s >= 66) put('high', 'brass', s, l, k, 104); }
  // 解放の旋律（ホルンと弦、鐘）
  for (const [s, l, k] of [[116, 3, 74], [119, 1, 76], [120, 4, 78], [124, 3, 79], [127, 1, 78], [128, 3, 74], [131, 1, 76], [132, 3, 76], [135, 5, 81], [140, 3, 79], [143, 1, 78], [144, 2, 74], [146, 2, 71], [148, 10, 74]]) { put('high', 'flute', s, l * .92, k, 120, 58); put('high', 'flute', s, l * .92, k + 12, 92, 74); put('high', 'horn', s, l, k - 12, 100, 50); put('high', 'trem', s, l, k + 12, 84, 80); }
  for (let s = 116; s < 158; s++) { const c = at(s)[3]; put('high', 'marimba', s, 1, c[[0, 2, 1, 2][s % 4]] + 12, 96 - (s % 2) * 18, 84); if ([0, 3, 6, 10, 12, 14].includes(s % 16)) put('drums', 'taiko', s, 1, 45 + (s % 3) * 3, 112); if (s % 4 === 2) put('drums', 'log', s, .5, 72, 96); } // 木の太鼓と木琴
  // 前半: 木の音の刻みと、笛の合図
  for (let s = 0; s < 99; s++) if (!(s > 31 && s < 36) && !(s >= 48 && s < 66) && [0, 3, 6, 8, 11, 14].includes(s % 16)) put('drums', 'log', s, .5, [67, 74, 70][s % 3], 58 + Math.min(40, s)); for (const [s, l, k] of [[2, 3, 74], [6, 1.5, 77], [8, 4, 72], [50, 3, 77], [54, 2, 74], [56, 3, 69]]) put('high', 'flute', s, l, k, 118, 72);
  for (const s of [116, 120, 124, 128, 132, 136, 140, 144, 148, 152]) put('high', 'bell', s, 6, 74 + ((s - 116) % 8 ? -5 : 0), s === 116 ? 118 : 84); for (let i = 0; i < 24; i++) put('high', 'harp', 117 + i * .5, 4, [62, 66, 69, 74][i % 4] + 12 * Math.floor(i / 8), 80, 30 + i * 3);
  // 追い込みの突き上げと連打
  for (let s = 84, i = 0; s < 99; s += s < 92 ? 1 : .5, i++) { D(s, 38, 44 + (s - 84) * 5); put('high', 'trem', s, 1, 69 + Math.floor((s - 84) * .8), 60 + (s - 84) * 4); }
  for (const [s, v] of [[71, 0]]) { chord('low', 'brass', s, 1.6, at(s)[3].map(k => k - 12), 118); put('drums', 'taiko', s, 2, 36, 124); }
  // 区切りのシンバルと一撃
  for (const s of [16, 32, 36, 66, 84, 116, 132, 148]) { D(s, 49, s === 116 || s === 66 ? 124 : 100); if (s >= 66) D(s, 57, 104); } for (const s of [16, 66, 116]) { for (const k of [26, 38, 45]) put('low', 'brass', s, 4, k + 12, 122); put('drums', 'taiko', s, 4, 31, 127); put('low', 'timp', s, 4, 38, 124); }
  // 息を止める: 高い弦だけ
  chord('high', 'trem', 99.5, 7.3, [81, 88], 46); chord('high', 'trem', 111, 4.8, [79, 85], 54); for (const s of [102, 104, 112, 114]) { put('low', 'timp', s, 1, 38, 66); put('low', 'timp', s + 1.1, 1, 38, 46); }
  // 考える間: 1拍に1手の太鼓と木琴。1小節ごとに音を足して、だれさせない
  const hold = (stem, inst, h, len, key, vel, pan = 64) => st[stem].push({ inst, step: T.HOLD + h, len, key, vel: Math.round(Math.min(127, vel)), pan }), root = h => [34, 31, 36, 33][h >> 3], tri = h => [[62, 65, 70], [62, 67, 70], [64, 67, 72], [61, 64, 69]][h >> 3];
  for (let h = 0; h < T.THINK; h++) { const c = tri(h); hold('high', 'marimba', h, 1, c[[0, 1, 2, 1][h % 4]] + 12, 88 + h, 50); hold('high', 'spic', h, .55, c[[0, 2, 1, 2][h % 4]], 62 + h * 1.6, 40); hold('drums', 'kit', h, .5, h % 4 === 2 ? 46 : 42, h % 4 === 2 ? 70 : 46);
    if (h % 4 === 0) { hold('drums', 'kit', h, .5, 36, 116); hold('drums', 'taiko', h, 1, 43, 104); hold('low', 'bass', h, 3, root(h), 104); hold('low', 'cello', h, 3, root(h) + 12, 96); } if (h % 8 === 4) hold('drums', 'kit', h, .5, 39, 92); if (h % 8 === 0) { for (const k of c) hold('low', 'voice', h, Math.min(7.6, T.THINK - h), k, 78 + h); hold('high', 'trem', h, Math.min(7.6, T.THINK - h), c[2] + 12, 60 + h); }
    if (h >= 12 && h % 4 === 3) hold('drums', 'taiko', h, 1, 50, 84 + h); if (h >= 20) hold('drums', 'log', h, .5, 70 + h % 3 * 3, 80 + h); }
  return st;
}
function midi(ev) {
  const vlq = n => { const a = [n & 127]; while (n >>= 7) a.unshift((n & 127) | 128); return a; }, chunk = (id, b) => Buffer.concat([Buffer.from(id), Buffer.from([b.length >>> 24, b.length >> 16 & 255, b.length >> 8 & 255, b.length & 255]), Buffer.from(b)]), names = [...new Set(ev.map(e => e.inst))], ch = Object.fromEntries(names.map((n, i) => [n, n === 'kit' ? 9 : i < 9 ? i : i + 1])), q = [];
  for (const n of names) { const c = ch[n]; q.push([0, 0, [0xc0 | c, n === 'kit' ? 16 : G[n]]], [0, 0, [0xb0 | c, 91, { kit: 18, taiko: 50, spic: 45, bell: 80, choir: 85 }[n] ?? 60]], [0, 0, [0xb0 | c, 7, 104]]); }
  for (const e of ev) { const c = ch[e.inst], a = Math.round(e.step * TPS), b = Math.round((e.step + e.len) * TPS) - 2; if (e.pan !== 64) q.push([a, 1, [0xb0 | c, 10, e.pan]]); q.push([a, 2, [0x90 | c, e.key, e.vel]], [Math.max(a + 20, b), 0, [0x80 | c, e.key, 0]]); }
  q.push([Math.round((T.STEPS + 34) * TPS), 3, [0xb0, 123, 0]]); q.sort((x, y) => x[0] - y[0] || x[1] - y[1]); const us = Math.round(T.STEP * 4e6), b = [0, 0xff, 0x51, 3, us >> 16, us >> 8 & 255, us & 255]; let t = 0; for (const [a, , d] of q) { for (const v of vlq(a - t)) b.push(v); for (const v of d) b.push(v); t = a; } b.push(0, 0xff, 0x2f, 0);
  return Buffer.concat([chunk('MThd', [0, 0, 0, 1, PPQ >> 8, PPQ & 255]), chunk('MTrk', b)]);
}
export function renderMusic(dir) {
  const out = {}; for (const [n, ev] of Object.entries(score())) {
    const f = `${dir}/m_${n}`; fs.writeFileSync(f + '.mid', midi(ev)); const r = spawnSync('fluidsynth', ['-ni', '-q', '-g', '.35', '-r', '48000', '-o', 'synth.reverb.room-size=.72', '-o', 'synth.reverb.level=.7', '-o', 'synth.polyphony=512', '-O', 'float', '-T', 'raw', '-F', f + '.raw', FONT, f + '.mid']); if (r.status) throw new Error('fluidsynth: ' + r.stderr);
    const b = fs.readFileSync(f + '.raw'); out[n] = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
  return out;
}
