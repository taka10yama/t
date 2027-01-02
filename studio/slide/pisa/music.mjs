// 5本目「ピサの斜塔」の伴奏。マンドリン風の弦とアコーディオンのイタリア調。傾きに気づくと音楽が止まり、抜き足差し足で直し、失敗のあと鐘で締める。0-16 緊張 / 16- 突進 / 32- 見えた！（止まる）/ 36- 奪われる / 48- 潜る / 60- 無音 / 66- 一撃 / 84- 追い込み / 99- 息を止める / 116- 解放（長調）
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import * as T from './timeline.mjs';
const FONT = process.env.SOUNDFONT ?? '/usr/share/sounds/sf3/MuseScore_General_Full.sf3', PPQ = 480, TPS = PPQ / 4;
const G = { spic: 48, trem: 44, pizz: 45, brass: 61, bone: 57, horn: 60, choir: 52, timp: 47, bell: 14, harp: 46, piano: 0, glock: 9, taiko: 116, cello: 42, bass: 43, flute: 21, marimba: 25, log: 115, voice: 53 };
export function score() {
  const st = { drums: [], low: [], high: [] }, put = (stem, inst, step, len, key, vel, pan = 64) => st[stem].push({ inst, step: T.real(step), len, key, vel: Math.max(1, Math.min(127, Math.round(vel))), pan });
  const D = (s, k, v) => put('drums', 'kit', s, .5, k, v), chord = (stem, inst, s, l, ks, v, pan) => ks.forEach(k => put(stem, inst, s, l, k, v, pan));
  // 和音: [開始, 終わり, 低音, 構成音]
  const H = [[0, 16, 38, [62, 65, 69]], [16, 24, 38, [62, 65, 69]], [24, 28, 34, [62, 65, 70]], [28, 32, 36, [64, 67, 72]], [32, 36, 41, [65, 69, 72]], [36, 42, 31, [62, 67, 70]], [42, 48, 36, [64, 67, 72]], [48, 60, 34, [62, 65, 70]], [66, 72, 38, [62, 65, 69]], [72, 78, 34, [62, 65, 70]], [78, 84, 31, [62, 67, 70]], [84, 88, 38, [62, 65, 69]], [88, 92, 34, [62, 65, 70]], [92, 96, 36, [64, 67, 72]], [96, 99, 33, [61, 64, 69]],
    [116, 124, 38, [62, 66, 69]], [124, 128, 31, [62, 67, 71]], [128, 130, 33, [61, 64, 69]], [157, 167, 38, [62, 66, 69]]];
  const at = s => H.find(h => s >= h[0] && s < h[1]);
  // 緊張: 刻みがだんだん詰まる
  for (let s = 0; s < 16; s++) { put('high', 'spic', s, .6, [50, 50, 57, 50, 53, 50, 57, 48][s % 8], 42 + s * 3.4 + (s % 4 ? 0 : 14), 44); if (s % 2 === 0) put('high', 'pizz', s, .5, 74 - (s % 4) * 1.5 | 0, 50 + s * 2, 84); }
  chord('low', 'cello', 0, 16, [38, 45], 60); for (let s = 8; s < 16; s += s < 12 ? 2 : 1) put('drums', 'taiko', s, 1, 48, 50 + s * 4);
  // 突進・一撃後・追い込み・解放
  for (let s = 16; s < 167; s++) {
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
  for (const [s, l, k] of [[16, 1.5, 69], [17.5, .5, 68], [18, 1.5, 69], [19.5, .5, 70], [20, 2, 69], [22, 2, 65], [24, 1.5, 70], [25.5, .5, 69], [26, 2, 70], [28, 1.5, 72], [29.5, .5, 70], [30, 2, 67], [32, 2, 69], [36, 1.5, 74], [37.5, .5, 73], [38, 1.5, 74], [39.5, .5, 75], [40, 2, 74], [42, 1.5, 72], [43.5, .5, 70], [44, 2, 72], [46, 2, 76], [66, 3, 74], [69, 1, 74], [70, 2, 77], [72, 3, 77], [75, 1, 79], [76, 2, 77], [78, 4, 79], [82, 2, 74], [84, 4, 77], [88, 4, 77], [92, 3, 79], [95, 1, 79], [96, 3, 81]]) { put('high', 'horn', s, l, k - (k > 74 ? 12 : 0), 112, 52); put('high', 'trem', s, l, k + 12, 88, 78); for (let j = 0; j < l * 2; j++) put('high', 'marimba', s + j / 2, .5, k + (k < 76 ? 12 : 0), 104 - (j % 2) * 16, 46); if (s >= 66) put('high', 'brass', s, l, k, 104); }
  // 解放の旋律（ホルンと弦、鐘）
  for (const [s, l, k] of [[116, 1.5, 74], [117.5, .5, 76], [118, 2, 78], [120, 1.5, 81], [121.5, .5, 79], [122, 2, 78], [124, 1.5, 79], [125.5, .5, 81], [126, 2, 83], [128, 2, 76], [157, 1.5, 74], [158.5, .5, 78], [159, 2, 81], [161, 5.5, 86]]) { put('high', 'flute', s, l * .92, k, 120, 58); put('high', 'flute', s, l * .92, k + 12, 92, 74); put('high', 'horn', s, l, k - 12, 100, 50); put('high', 'trem', s, l, k + 12, 84, 80); }
  for (let s = 116; s < 166; s++) { const c = at(s)?.[3]; if (!c) continue; put('high', 'marimba', s, 1, c[[0, 2, 1, 2][s % 4]] + 12, 96 - (s % 2) * 18, 84); if ([0, 3, 6, 10, 12, 14].includes(s % 16)) put('drums', 'taiko', s, 1, 45 + (s % 3) * 3, 112); if (s % 4 === 2) put('drums', 'log', s, .5, 72, 96); } // 木の太鼓と木琴
  // 前半: 木の音の刻みと、笛の合図
  for (let s = 0; s < 99; s++) if (!(s > 31 && s < 36) && !(s >= 48 && s < 66) && [0, 3, 6, 8, 11, 14].includes(s % 16)) put('drums', 'log', s, .5, [67, 74, 70][s % 3], 58 + Math.min(40, s)); for (const [s, l, k] of [[2, 3, 74], [6, 1.5, 77], [8, 4, 72], [50, 3, 77], [54, 2, 74], [56, 3, 69]]) put('high', 'flute', s, l, k, 118, 72);
  for (const s of [116, 120, 124, 128, 157, 161]) put('high', 'bell', s, 6, 74 + ((s - 116) % 8 ? -5 : 0), s === 116 || s === 157 ? 118 : 84); for (let i = 0; i < 24; i++) put('high', 'harp', 117 + i * .5, 4, [62, 66, 69, 74][i % 4] + 12 * Math.floor(i / 8), 80, 30 + i * 3);
  // 追い込みの突き上げと連打
  for (let s = 84, i = 0; s < 99; s += s < 92 ? 1 : .5, i++) { D(s, 38, 44 + (s - 84) * 5); put('high', 'trem', s, 1, 69 + Math.floor((s - 84) * .8), 60 + (s - 84) * 4); }
  for (const [s, v] of [[71, 0]]) { chord('low', 'brass', s, 1.6, at(s)[3].map(k => k - 12), 118); put('drums', 'taiko', s, 2, 36, 124); }
  // 区切りのシンバルと一撃
  for (const s of [16, 32, 36, 66, 84, 116, 157]) { D(s, 49, s === 116 || s === 66 ? 124 : 100); if (s >= 66) D(s, 57, 104); } for (const s of [16, 66, 116, 157]) { for (const k of [26, 38, 45]) put('low', 'brass', s, 4, k + 12, 122); put('drums', 'taiko', s, 4, 31, 127); put('low', 'timp', s, 4, 38, 124); }
  // 息を止める: 高い弦だけ
  chord('high', 'trem', 99.5, 7.3, [81, 88], 46); chord('high', 'trem', 111, 4.8, [79, 85], 54); for (const s of [102, 104, 112, 114]) { put('low', 'timp', s, 1, 38, 66); put('low', 'timp', s + 1.1, 1, 38, 46); }
  // 考える間: 1拍に1手の太鼓と木琴。1小節ごとに音を足して、だれさせない
  const hold = (stem, inst, h, len, key, vel, pan = 64) => st[stem].push({ inst, step: T.HOLD + h, len, key, vel: Math.round(Math.min(127, vel)), pan }), root = h => [34, 31, 36, 33][h >> 3], tri = h => [[62, 65, 70], [62, 67, 70], [64, 67, 72], [61, 64, 69]][h >> 3];
  for (let h = 0; h < T.THINK; h++) { const c = tri(h); hold('high', 'marimba', h, 1, c[[0, 1, 2, 1][h % 4]] + 12, 88 + h, 50); hold('high', 'spic', h, .55, c[[0, 2, 1, 2][h % 4]], 62 + h * 1.6, 40); hold('drums', 'kit', h, .5, h % 4 === 2 ? 46 : 42, h % 4 === 2 ? 70 : 46);
    if (h % 4 === 0) { hold('drums', 'kit', h, .5, 36, 116); hold('drums', 'taiko', h, 1, 43, 104); hold('low', 'bass', h, 3, root(h), 104); hold('low', 'cello', h, 3, root(h) + 12, 96); } if (h % 8 === 4) hold('drums', 'kit', h, .5, 39, 92); if (h % 8 === 0) { for (const k of c) hold('low', 'voice', h, Math.min(7.6, T.THINK - h), k, 78 + h); hold('high', 'trem', h, Math.min(7.6, T.THINK - h), c[2] + 12, 60 + h); }
    if (h >= 12 && h % 4 === 3) hold('drums', 'taiko', h, 1, 50, 84 + h); if (h >= 20) hold('drums', 'log', h, .5, 70 + h % 3 * 3, 80 + h); }
  // 傾きに気づいて止まる → 弦がずり上がる → 抜き足差し足 → 1段ずつ直す → がっかり
  for (let i = 0; i < 14; i++) chord('high', 'trem', 130 + i * .5, .6, [57 + i, 63 + i], 62 + i * 3); for (const [s, k] of [[138.5, 38], [140, 50], [141, 57], [142, 56], [143, 55], [144, 54], [145, 53], [146, 52]]) { put('high', 'pizz', s, .6, k + 12, 112); put('low', 'bass', s, .8, k < 45 ? k : k - 12, 100); }
  for (let i = 0; i < 12; i++) { put('high', 'pizz', 147 + i * .5, .5, 62 + i, 84 + i * 3); put('high', 'marimba', 147 + i * .5, .5, 74 + i, 84 + i * 3); if (i % 2 === 0) put('drums', 'log', 147 + i * .5, .5, 68 + i, 96); }
  for (const [s, l, k] of [[153, .7, 58], [153.8, .7, 57], [154.6, 1.6, 56]]) chord('low', 'bone', s, l, [k, k - 7], 112);
  for (let i = 0; i < 20; i++) { const s = 167 + i * .5, k = [50, 53, 57, 62, 65][i % 5] + 12 * Math.floor(i / 10); put('high', 'marimba', s, .6, k + 12, 84 + i, 46); put('high', 'spic', s, .5, k, 76 + i * 1.5, 84); if (i % 4 === 0) put('drums', 'taiko', s, 1, 45, 74 + i); } // 崩れながら短調へ戻り、冒頭へ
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
