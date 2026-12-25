// お題 = 2026年の話題。絵はすべてコードで描いた自作（外部画像・人物写真・既製品の図柄は使わない）。
// 2048角のうち中央1024角がクイズ画面、正解時に全体が見える。
const TAU = Math.PI * 2;
const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296);
const ell = (g, x, y, a, b, r, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
const rr = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const rad = (g, x, y, r0, r1, ...st) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
const shadow = (g, c, b, y = 0) => { g.shadowColor = c; g.shadowBlur = b; g.shadowOffsetY = y; };
const noShadow = g => shadow(g, 'transparent', 0);

// 今年の漢字「嵐」: 大きな和紙に筆文字
function arashi(g) {
  const R = rng(3);
  rr(g, 330, 180, 1388, 1688, 24, '#7a4a24'); rr(g, 352, 202, 1344, 1644, 14, '#c99a5b'); rr(g, 384, 234, 1280, 1580, 6, '#f8f3e6');
  g.save(); g.beginPath(); g.rect(384, 234, 1280, 1580); g.clip();
  for (let i = 0; i < 1500; i++) { g.strokeStyle = R() > .5 ? 'rgba(190,165,120,.16)' : 'rgba(255,255,255,.6)'; g.lineWidth = 1 + R() * 2.5; const x = 384 + R() * 1280, y = 234 + R() * 1580, a = R() * TAU, l = 20 + R() * 70; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .6) * l * 1.6, y + Math.sin(a + .6) * l * 1.6); g.stroke(); }
  g.font = '1040px "Yuji Boku"'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#15110f'; g.strokeStyle = '#15110f'; g.lineWidth = 16; g.lineJoin = 'round';
  const m = g.measureText('嵐'), y = 1024 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, x = 1024 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2; g.fillText('嵐', x, y); g.strokeText('嵐', x, y);
  for (let i = 0; i < 70; i++) { const a = R() * TAU, d = 480 + R() * 190, s = R() ** 3 * 13 + 2; ell(g, 1024 + Math.cos(a) * d, 1024 + Math.sin(a) * d * 1.1, s, s * .8, a, '#15110f'); }
  g.font = '92px "Yuji Boku"'; g.lineWidth = 0; g.fillText('二〇二六年', 1024, 400); g.fillText('今年の漢字', 1024, 1735);
  rr(g, 1490, 1610, 124, 124, 14, '#c5281f'); g.fillStyle = '#f8f3e6'; g.font = '96px "Yuji Boku"'; g.fillText('嵐', 1552, 1707);
  g.restore();
}

// 金メダル: リンクの氷を思わせる箱。中央にペアのリフトの浮き彫り
function medal(g) {
  const R = rng(9), cx = 1024, cy = 1024;
  rr(g, 200, 120, 1648, 1808, 150, '#0e1a3a'); rr(g, 232, 152, 1584, 1744, 124, '#1d3a78');
  g.save(); g.beginPath(); g.roundRect(232, 152, 1584, 1744, 124); g.clip();
  g.fillStyle = rad(g, cx, cy, 200, 1200, [0, '#2c56a8'], [1, '#142a5c']); g.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 130; i++) { const x = R() * 2048, y = R() * 2048, s = 3 + R() * 9; if (Math.hypot(x - cx, y - cy) > 520) ell(g, x, y, s, s, 0, 'rgba(255,255,255,.55)'); }
  shadow(g, 'rgba(0,0,0,.45)', 30, 12); // リボン
  for (const d of [-1, 1]) for (const [w, c] of [[150, '#d4262c'], [92, '#fff'], [44, '#d4262c']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx + d * 420, 60); g.lineTo(cx + d * 40, 585); g.stroke(); noShadow(g); }
  shadow(g, 'rgba(0,0,0,.5)', 24, 10); rr(g, cx - 105, 545, 210, 74, 30, '#c8901c'); noShadow(g); rr(g, cx - 90, 555, 180, 26, 13, '#ffe38a');
  shadow(g, 'rgba(0,0,0,.6)', 60, 26); ell(g, cx, cy, 440, 440, 0, '#a86f0e'); noShadow(g);
  const lin = g.createLinearGradient(700, 640, 1350, 1420); lin.addColorStop(0, '#fff0a8'); lin.addColorStop(.35, '#f6c234'); lin.addColorStop(.7, '#d9940f'); lin.addColorStop(1, '#f9d65a');
  ell(g, cx, cy, 430, 430, 0, lin); ell(g, cx, cy, 376, 376, 0, '#b67a10'); ell(g, cx, cy + 5, 368, 368, 0, rad(g, 930, 880, 40, 470, [0, '#ffe886'], [.5, '#f4bf33'], [1, '#dc9a16']));
  g.save(); g.beginPath(); g.arc(cx, cy, 366, 0, TAU); g.clip(); g.lineWidth = 2; for (let i = 0; i < 180; i++) { g.strokeStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(130,80,0,.09)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(i / 180 * TAU) * 380, cy + Math.sin(i / 180 * TAU) * 380); g.stroke(); } g.restore();
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; ell(g, cx + Math.cos(a) * 403, cy + Math.sin(a) * 403, 9, 9, 0, '#fff0a8'); }
  const pair = (o, c) => { // 特定の写真に基づかない、記号的なリフト
    g.save(); g.translate(cx - 6, cy + 30 + o); g.strokeStyle = g.fillStyle = c; g.lineCap = g.lineJoin = 'round'; const L = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
    L(64, 0, -20, -4, 62); L(46, -14, 76, -58, 160, -76, 238); L(46, 12, 76, 58, 150, 84, 232); L(12, -118, 262, -40, 262); L(12, 48, 256, 126, 256); ell(g, 4, -92, 38, 42, 0, c);
    L(30, -26, -34, -58, -112, -34, -190); L(30, 28, -34, 62, -112, 44, -190);
    L(50, -62, -218, 58, -222); L(34, 58, -222, 158, -262, 232, -244); L(34, 58, -218, 150, -196, 206, -150); L(24, -70, -222, -146, -262, -214, -238); L(24, -70, -214, -150, -190); ell(g, -112, -238, 32, 34, 0, c);
    g.beginPath(); g.moveTo(10, -240); g.lineTo(96, -178); g.lineTo(20, -176); g.lineTo(-10, -200); g.fill(); g.restore();
  };
  pair(10, '#8d5a06'); pair(-5, '#fff2b4'); pair(0, '#c98a14');
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, 402, 3.55, 4.15); g.stroke();
  g.fillStyle = '#ffe38a'; g.textAlign = 'center'; g.font = '210px "Dela Gothic One"'; g.fillText('2026', cx, 1755);
  g.restore();
}

// ぷっくり立体シール（図柄はオリジナル）
function sticker(g) {
  const R = rng(4);
  rr(g, 170, 90, 1708, 1868, 110, '#fff'); g.save(); g.beginPath(); g.roundRect(170, 90, 1708, 1868, 110); g.clip();
  const h = g.createLinearGradient(170, 90, 1878, 1958);['#fdeaf6', '#e8f4ff', '#f1fbe9', '#fff6e0', '#f3eaff'].forEach((c, i) => h.addColorStop(i / 4, c)); g.fillStyle = h; g.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 260; i++) { const x = R() * 2048, y = R() * 2048, s = 3 + R() * 8; ell(g, x, y, s, s, 0, ['#ffc9e6', '#bfe3ff', '#ffe9a6', '#d8c8ff'][i % 4]); }
  const P = {
    heart: () => { g.moveTo(0, 88); g.bezierCurveTo(-150, -10, -100, -112, -40, -92); g.bezierCurveTo(-16, -84, 0, -62, 0, -48); g.bezierCurveTo(0, -62, 16, -84, 40, -92); g.bezierCurveTo(100, -112, 150, -10, 0, 88); },
    star: () => { for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 56 : 104; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); },
    flower: () => { for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU, r = 78 + 22 * Math.cos(a * 5); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } },
    cloud: () => { g.arc(-48, 18, 42, 0, TAU); g.moveTo(48, -24); g.arc(4, -24, 58, 0, TAU); g.moveTo(98, 18); g.arc(56, 18, 42, 0, TAU); g.rect(-48, 16, 104, 44); },
    berry: () => { g.moveTo(0, 100); g.bezierCurveTo(-50, 84, -108, 0, -82, -48); g.bezierCurveTo(-60, -84, -20, -72, 0, -58); g.bezierCurveTo(20, -72, 60, -84, 82, -48); g.bezierCurveTo(108, 0, 50, 84, 0, 100); },
  };
  const puff = (kind, x, y, s, [hi, mid, lo], rot = 0, extra) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = 'round'; const path = () => { g.beginPath(); P[kind](); };
    shadow(g, 'rgba(90,60,120,.38)', 22 * s, 9 * s); path(); g.lineWidth = 22; g.strokeStyle = g.fillStyle = '#fff'; g.stroke(); g.fill(); noShadow(g);
    path(); g.lineWidth = 8; g.strokeStyle = lo; g.stroke(); g.fillStyle = rad(g, 14, 36, 6, 128, [0, hi], [.55, mid], [1, lo]); g.fill();
    g.save(); path(); g.clip(); extra?.(); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.38)'; g.save(); g.scale(.86, .86); path(); g.stroke(); g.restore();
    ell(g, -46, -52, 27, 13, -.6, 'rgba(255,255,255,.95)'); ell(g, -72, -22, 8, 8, 0, 'rgba(255,255,255,.9)'); ell(g, 40, 38, 26, 8, -.8, 'rgba(255,255,255,.45)');
    for (let i = 0; i < 9; i++) ell(g, (R() - .5) * 130, (R() - .5) * 120, 3, 3, 0, 'rgba(255,255,255,.8)'); g.restore(); g.restore();
  };
  const pink = ['#ff9ccb', '#ff5aa5', '#e02c83'], blue = ['#a6e6ff', '#4fbdf5', '#2389d6'], yel = ['#fff09a', '#ffd23b', '#f2a313'], pur = ['#dcbcff', '#ab78f2', '#7d47d0'], grn = ['#c8f5a4', '#7ed957', '#46ab34'], red = ['#ff8f8f', '#f8434f', '#cf1c36'];
  puff('heart', 1024, 1050, 4.1, pink, 0, () => { for (const x of [-34, 34]) { ell(g, x, -4, 8, 11, 0, '#5a1740'); ell(g, x - 3, -8, 3, 4, 0, '#fff'); ell(g, x * 1.75, 14, 12, 7, 0, 'rgba(255,205,225,.9)'); } g.strokeStyle = '#5a1740'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(0, 8, 11, .3, 2.84); g.stroke(); });
  const small = [['star', 400, 300, 1.5, yel, -.2], ['cloud', 830, 270, 1.6, blue, 0], ['berry', 1230, 290, 1.5, red, .15], ['flower', 1640, 310, 1.55, pur, 0], ['flower', 340, 740, 1.25, yel, 0], ['heart', 1712, 740, 1.25, blue, .2], ['berry', 330, 1230, 1.3, red, -.2], ['star', 1715, 1230, 1.3, grn, .2], ['heart', 390, 1720, 1.5, pur, -.15], ['flower', 820, 1750, 1.45, blue, 0], ['star', 1235, 1745, 1.5, pink, 0], ['cloud', 1660, 1740, 1.45, yel, 0]];
  for (const [k, x, y, s, c, r] of small) puff(k, x, y, s, c, r, k === 'berry' ? () => { for (let i = 0; i < 12; i++) ell(g, -52 + (i % 4) * 34 + (i >> 2) % 2 * 12, -20 + (i >> 2) * 32, 4, 6, 0, '#ffe58a'); g.fillStyle = '#58b947'; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(-72 + i * 18, i % 2 ? -44 : -84); g.fill(); } : null);
  g.restore();
}

export const EPISODES = {
  arashi: { no: 1, paint: arashi, bbox: [330, 180, 1388, 1688], table: ['#b8322a', '#cb473c'], accent: '#ffd93b', lure: ['どう見ても', '風だよね？'], pre: '今年の漢字は', answer: '嵐' },
  medal: { no: 2, paint: medal, bbox: [200, 120, 1648, 1808], table: ['#3f9fd0', '#5ab3df'], accent: '#ffe04a', lure: ['どう見ても', '500円玉だよね？'], pre: '流行語大賞「りくりゅう」の', answer: '金メダル' },
  sticker: { no: 3, paint: sticker, bbox: [170, 90, 1708, 1868], table: ['#7a5cc9', '#8d70d8'], accent: '#ffe95c', lure: ['どう見ても', 'グミだよね？'], pre: '子どもに大流行', answer: 'ボンボンドロップシール' },
};
