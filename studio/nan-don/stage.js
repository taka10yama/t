import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EPISODES } from './episodes.js';
import * as T from './timeline.mjs';

const { W, H, SIDE, HITS } = T, TH = 0.34;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
const ease = u => 1 - (1 - clamp(u)) ** 3, io = u => { u = clamp(u); return u * u * (3 - 2 * u); };
// library: motion.pop-overshoot = cubic-bezier(.3,1.5,.5,1)
const pop = u => { u = clamp(u); let a = 0, b = 1; for (let i = 0; i < 18; i++) { const s = (a + b) / 2, x = 3 * (1 - s) ** 2 * s * .3 + 3 * (1 - s) * s * s * .5 + s ** 3; x < u ? a = s : b = s; } const s = (a + b) / 2; return 3 * (1 - s) ** 2 * s * 1.5 + 3 * (1 - s) * s * s + s ** 3; };

const ep = EPISODES[new URLSearchParams(location.search).get('ep')];
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const out = mk(W, H), g = out.getContext('2d'); document.body.append(out);

// --- お題の絵と、各段階の平均色 ---
await Promise.all([document.fonts.load('100px "Yuji Boku"', '嵐二〇六年今の漢字'), document.fonts.load('100px "Dela Gothic One"', JSON.stringify(ep) + 'これなーんだ2026年の話題何ドンでわかるいまに見える？ざんねんハズレ！じゃあしょう正解は…た枚コメントで教えて0123456789,')]);
const art = mk(2048, 2048), ag = art.getContext('2d', { willReadFrequently: true }); ep.paint(ag);
const px = ag.getImageData(512, 512, 1024, 1024).data;
let cur = new Float32Array(128 * 128 * 3);
for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) { const i = (y * 1024 + x) * 4, j = ((y >> 3) * 128 + (x >> 3)) * 3; for (let c = 0; c < 3; c++) cur[j + c] += px[i + c] / 64 / 255; }
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const srgb = [], cols = []; srgb[14] = cur;
for (let k = 14; k > 0; k--) { const [n, m] = T.dims(k - 1), wide = T.dims(k)[0] > n, N = T.dims(k)[0], a = new Float32Array(n * m * 3); for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) for (let q = 0; q < 3; q++) { const i1 = wide ? r * N + c * 2 : r * 2 * N + c, i2 = wide ? i1 + 1 : i1 + N; a[(r * n + c) * 3 + q] = (srgb[k][i1 * 3 + q] + srgb[k][i2 * 3 + q]) / 2; } srgb[k - 1] = a; }
for (let k = 0; k <= 14; k++) cols[k] = srgb[k].map(lin);

// --- 3D ---
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .3;
const cam = new THREE.PerspectiveCamera(26, W / H, .1, 50);
const sun = new THREE.DirectionalLight('#fff1dc', 1.55); sun.position.set(-2.6, 6, 1.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .01;
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, far: 12 }); scene.add(sun, new THREE.HemisphereLight('#ffffff', '#c9b8a8', .5));
{ // 青海波のテーブル
  const c = mk(1024, 1024), q = c.getContext('2d'), r = 64; q.fillStyle = ep.table[0]; q.fillRect(0, 0, 1024, 1024); q.lineWidth = 3; q.strokeStyle = ep.table[1];
  for (let y = -1; y < 34; y++) for (let x = -1; x < 9; x++) for (const f of [1, .72, .44]) { q.fillStyle = ep.table[0]; q.beginPath(); q.arc(x * 128 + (y & 1 ? 64 : 0), y * 32 + 64, r * f, 0, Math.PI * 2); q.fill(); q.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.anisotropy = 8;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: t, roughness: .85 })); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; scene.add(p);
}
const world = new THREE.Group(); scene.add(world);
// 牌: 上面=前の色 / 下面=次の色 / 側面=象牙色。裏返ると次の色が出る
const tileMat = new THREE.MeshStandardMaterial({ roughness: .24, metalness: 0 });
tileMat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cA;attribute vec3 cB;varying vec3 vA;varying vec3 vB;varying vec3 vN;varying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=cA;vB=cB;vN=normal;vY=position.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vA;varying vec3 vB;varying vec3 vN;varying float vY;').replace('#include <color_fragment>', `vec3 fc=vY>0.?vA:vB; float side=smoothstep(.${'20'},.30,abs(vY)/${TH.toFixed(2)}); diffuseColor.rgb=mix(vec3(.86,.80,.68),fc,side);`);
};
const meshes = []; for (let k = 0; k <= 14; k++) {
  const [n, m] = T.dims(k), gap = Math.min(.03, .1 * SIDE / n), w = SIDE / n - gap, d = SIDE / m - gap;
  const geo = k < 10 ? new RoundedBoxGeometry(w, TH, d, k < 6 ? 4 : 2, Math.min(.05, w * .2)) : new THREE.BoxGeometry(w, TH, d);
  geo.setAttribute('cA', new THREE.InstancedBufferAttribute(new Float32Array(n * m * 3), 3)); geo.setAttribute('cB', new THREE.InstancedBufferAttribute(new Float32Array(n * m * 3), 3));
  const M = new THREE.InstancedMesh(geo, tileMat, n * m); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; M.visible = false; world.add(M); meshes.push(M);
  const A = geo.attributes.cA.array, B = geo.attributes.cB.array, [pn] = T.dims(Math.max(0, k - 1)), wide = k && n > pn;
  for (let i = 0; i < n * m; i++) { const c = i % n, r = i / n | 0, p = k ? (wide ? r * pn + (c >> 1) : (r >> 1) * pn + c) : 0; for (let q = 0; q < 3; q++) { A[i * 3 + q] = cols[Math.max(0, k - 1)][p * 3 + q]; B[i * 3 + q] = cols[k][i * 3 + q]; } }
}
// 正解の立体: 絵の輪郭どおりに重ねた板。切り抜きを広げると全体が現れる
const at = new THREE.CanvasTexture(art); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 8;
const clip = { value: .25 }, slab = new THREE.Group(); world.add(slab);
const clipMat = (m, dark) => { m.customProgramCacheKey = () => 'clip' + dark; m.onBeforeCompile = s => { s.uniforms.uC = clip; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uC;').replace('#include <map_fragment>', `#include <map_fragment>\n vec2 q=abs(vMapUv-.5); if(max(q.x,q.y)>uC) discard; diffuseColor.rgb*=${dark};`); }; return m; };
for (let i = 0; i < 14; i++) { const top = i === 13, p = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), clipMat(new THREE.MeshStandardMaterial({ map: at, alphaTest: .5, roughness: .85, envMapIntensity: .4 }), top ? '1.12' : '.55')); p.rotation.x = -Math.PI / 2; p.position.y = TH * (i + 1) / 14; p.castShadow = i === 6; p.receiveShadow = top; if (i === 6) p.customDepthMaterial = clipMat(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: at, alphaTest: .5, side: 2 }), '1.'); slab.add(p); }
// 木槌
const mal = new THREE.Group(); scene.add(mal); {
  const c = mk(256, 256), q = c.getContext('2d'); q.fillStyle = '#d9a566'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { q.strokeStyle = `rgba(120,70,25,${.1 + T.rnd(i) * .3})`; q.lineWidth = 1 + T.rnd(i + 9) * 3; q.beginPath(); const y = T.rnd(i + 50) * 256; q.moveTo(0, y); q.bezierCurveTo(80, y + 9, 170, y - 9, 256, y + 4); q.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const wm = new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), dm = new THREE.MeshStandardMaterial({ color: '#8b1e1a', roughness: .4 });
  const add = (geo, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; mal.add(o); };
  add(new THREE.CylinderGeometry(.25, .25, .66, 40), wm, -2.4, .33, 0); for (const y of [.12, .54]) add(new THREE.CylinderGeometry(.258, .258, .05, 40), dm, -2.4, y, 0);
  add(new THREE.CylinderGeometry(.055, .07, 2.6, 20), wm, -1.05, .33, 0, Math.PI / 2);
}
// 破片
const dust = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.03), new THREE.MeshStandardMaterial({ color: '#fff3d6', roughness: .5 }), 40); dust.frustumCulled = false; scene.add(dust);

const O = new THREE.Object3D();
function text(s, x, y, size, { fill = '#fff', scale = 1, rot = 0, stroke = .24 } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px "Dela Gothic One"`; g.letterSpacing = `${-.02 * size}px`; const w = g.measureText(s).width, fit = Math.min(1, 980 / w); g.scale(scale * fit, scale * fit);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * stroke; g.strokeStyle = '#1b1420'; g.fillStyle = '#1b1420'; g.strokeText(s, 0, size * .07); g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore();
}

window.frame = t => {
  const k = T.levelAt(t), last = k ? t - HITS[k - 1] : 9, revealed = t >= T.REVEAL, loop = t >= T.LOOP;
  // カメラ
  const z = io((t - T.LAND - .1) / .7) * (1 - io((t - T.LOOP) / .3)), shake = k && !revealed ? .035 * Math.exp(-last * 13) * Math.sin(last * 75) : t >= T.LAND && t < T.LOOP ? .06 * Math.exp(-(t - T.LAND) * 11) * Math.sin((t - T.LAND) * 75) : 0;
  const push = io((t - 12) / 4.5) * (1 - io((t - T.ROLL) / .8)) * .55, dist = 9.9 - push;
  cam.position.set(shake, dist * .87 + shake, dist * .49); cam.lookAt(shake, 0, .12);
  tileMat.roughness = revealed && !loop ? .9 : .24;
  // 牌
  meshes.forEach(m => m.visible = false); slab.visible = false; world.position.set(0, 0, 0); world.rotation.set(0, 0, 0); world.scale.setScalar(1);
  const showLoop = loop && t > T.LOOP + .18, lv = showLoop ? 0 : k;
  if (t < T.REVEAL + .27 || showLoop) {
    const M = meshes[lv], [n, m] = T.dims(lv), hit = lv ? HITS[lv - 1] : -9, amp = lv <= 3 ? .5 : lv <= 7 ? .42 : lv <= 10 ? .34 : .24; M.visible = true;
    for (let i = 0; i < n * m; i++) {
      const { x, z } = T.tile(lv, i), a = lv ? t - hit - T.land(lv, i, x, z) : 9, u = clamp(1 + a / T.flip(lv || 1)); let bounce = a > 0 && lv ? .06 * amp * Math.abs(Math.sin(a * 26)) * Math.exp(-a * 14) : 0;
      if (lv) for (const [st, grp] of T.hops(lv)) { const q = (t - hit - st * T.STEP) / .16 + 1; if (q > 0 && q < 1 && (grp === 2 || (Math.floor((x + 1) * 4) + Math.floor((z + 1) * 4)) % 2 === grp)) bounce += .13 * 4 * q * (1 - q); }
      const half = lv && T.dims(lv)[0] > T.dims(lv - 1)[0]; // 割れた方向に回す
      O.position.set(x, TH / 2 + amp * 4 * u * (1 - u) + bounce, z); O.rotation.set(0, 0, 0); O.rotation[half ? 'z' : 'x'] = Math.PI * (u < 1 ? io(u) : 1) * (half ? -1 : 1);
      O.updateMatrix(); M.setMatrixAt(i, O.matrix);
    }
    M.instanceMatrix.needsUpdate = true;
  }
  // 「ちがうちがう」と首を振る
  if (t > T.TWIST && t < T.TWIST + T.STEP * 7) { const a = (t - T.TWIST) / T.STEP; world.rotation.y = .15 * Math.sin(a / 2 * Math.PI) * (1 - a / 8); }
  if (t > T.ROLL && t < T.REVEAL) { const a = (t - T.ROLL) / .8; world.position.x = .012 * a * Math.sin(t * 95); world.position.y = .015 * a * Math.abs(Math.sin(t * 60)); }
  if (revealed && !showLoop) {
    const u = clamp((t - T.REVEAL) / (T.LAND - T.REVEAL)); world.position.y = 1.5 * 4 * u * (1 - u) * .55; world.rotation.x = -Math.PI * 2 * u;
    if (t >= T.REVEAL + .27) { slab.visible = true; clip.value = lerp(.25, .5, z); const [bx, by, bw, bh] = ep.bbox, s = lerp(1, 2.15 / (Math.max(bw, bh * 1.06) / 512), z) * (loop ? 1 - ease((t - T.LOOP) / .18) * .6 : 1); slab.scale.set(s, 1, s); slab.position.set(-((bx + bw / 2 - 1024) / 512) * s * z, 0, -((by + bh / 2 - 1024) / 512) * s * z); world.rotation.y = .035 * Math.sin((t - T.LAND) * 2) * z; }
  }
  if (showLoop) world.scale.setScalar(lerp(.75, 1, pop((t - T.LOOP - .18) / .36)));
  // 木槌
  let r = 9; for (const h of HITS) if (t > h - .3 && t < h + .26) r = t - h; mal.visible = r < 9;
  if (r < 9) { const ang = r < 0 ? 1.25 * Math.pow(-r / .3, .6) : 1.35 * ease(r / .26); mal.position.set(2.05, TH, 1.25); mal.rotation.set(0, -.545, 0); mal.rotateZ(-ang); }
  for (let i = 0; i < 40; i++) { const a = T.rnd(i + k * 50) * 6.283, v = .9 + T.rnd(i * 3 + k) * 1.7, on = k && last < .5 && !revealed; O.position.set(Math.cos(a) * v * last, Math.max(.02, TH + 2.4 * T.rnd(i + 7) * last - 5 * last * last), Math.sin(a) * v * last); O.rotation.set(last * 20 + i, last * 14, 0); O.scale.setScalar(on ? 1 - last / .5 : 0); O.updateMatrix(); dust.setMatrixAt(i, O.matrix); O.scale.setScalar(1); } dust.instanceMatrix.needsUpdate = true;
  R.render(scene, cam); g.drawImage(R.domElement, 0, 0, W, H);
  // 衝撃の白フチ
  if (k && last < .12 && !revealed && !loop) { g.strokeStyle = `rgba(255,255,255,${.75 * (1 - last / .12)})`; g.lineWidth = 7; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + k; g.beginPath(); g.moveTo(540 + Math.cos(a) * (300 + last * 1500), 840 + Math.sin(a) * (300 + last * 1500)); g.lineTo(540 + Math.cos(a) * (380 + last * 2600), 840 + Math.sin(a) * (380 + last * 2600)); g.stroke(); } }
  // 文字
  const cues = [[-9, '2026年の話題', '何ドンでわかる？'], [T.HITS[5] + T.STEP * 8, 'いま', '何に見える？'], [T.LURE, ...ep.lure], [T.TWIST, 'ざんねん！', 'ハズレ！'], [T.ASK2, 'じゃあ', '何でしょう？'], [T.ROLL, '正解は…', ''], [T.LAND, ep.pre, `${ep.answer}！`], [T.LOOP + .18, '2026年の話題', '何ドンでわかる？']];
  const beat = 1 + .035 * Math.exp(-(t % (T.STEP * 4)) * 12);
  const c = cues.filter(c => t >= c[0]).pop(), a = t - c[0], ps = beat * (c[0] < 0 ? 1 : lerp(.4, 1, pop(a / .34))), bad = c[2] === 'ハズレ！', solo = !c[2];
  text(c[1], 540, solo ? 330 : 238, solo ? 130 : 74, { scale: ps }); if (c[2]) text(c[2], 540 + (bad ? 14 * Math.sin(a * 60) * Math.exp(-a * 6) : 0), 366, 138, { fill: bad ? '#ff5a4d' : ep.accent, scale: ps, rot: bad ? -.05 : 0 });
  if (t < T.LAND || showLoop) { const kk = showLoop ? 0 : k, b = 1 + .42 * Math.exp(-last * 11) * (kk ? 1 : 0); text(`${kk}ドン`, 540, 1405, 150, { fill: ep.accent, scale: b, rot: kk ? .05 * Math.exp(-last * 9) : 0 }); text(`${(2 ** kk).toLocaleString('en')}枚`, 540, 1522, 64); }
  else if (a > .9) { const s = beat * lerp(.4, 1, pop((a - .9) / .34)); text('何ドンでわかった？', 540, 1405, 100, { scale: s }); text('コメントで教えて！', 540, 1515, 62, { fill: ep.accent, scale: s }); }
};
window.lowres = k => { const [n, m] = T.dims(k), c = mk(n, m), q = c.getContext('2d'), d = q.createImageData(n, m); for (let i = 0; i < n * m; i++) { for (let j = 0; j < 3; j++) d.data[i * 4 + j] = srgb[k][i * 3 + j] * 255; d.data[i * 4 + 3] = 255; } q.putImageData(d, 0, 0); return c; };
window.sheet = () => { const c = mk(1500, 300), q = c.getContext('2d'); q.imageSmoothingEnabled = false;[6, 8, 9, 10].forEach((k, i) => q.drawImage(window.lowres(k), i * 300, 0, 295, 295)); q.fillStyle = '#888'; q.fillRect(1200, 0, 300, 300); q.drawImage(art, 1200, 0, 300, 300); return c.toDataURL('image/png'); };
window.post = (t, f) => { window.frame(t); return new Promise(r => out.toBlob(async b => { await fetch('/frame/' + f, { method: 'POST', body: b }); r(); }, 'image/jpeg', .94)); };
window.ready = true;
