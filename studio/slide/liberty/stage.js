import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as T from './timeline.mjs'; // 3本目。giza/stage.js から分けた。エッフェル塔の牌は空色の裏面で伏せておき、最後の1枚で裏返す
const { W, H, NX, NY, N, STEP, SINGLES, MOVES, BX, BY, rnd } = T, TH = .5;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u, io = u => { u = cl(u); return u * u * (3 - 2 * u); }, io5 = u => { u = cl(u); return u * u * u * (u * (6 * u - 15) + 10); }, mod = (a, n) => ((a % n) + n) % n;
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const out = mk(W, H), g = out.getContext('2d'); document.body.append(out);
const B = T.build(), HOLE = B.HOLE_ID;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#14233f'); scene.fog = new THREE.Fog('#14233f', 240, 620); scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .38;
const cam = new THREE.PerspectiveCamera(26, W / H, 1, 1600), sun = new THREE.DirectionalLight('#fff3e0', 1.75); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); sun.shadow.radius = 3; sun.shadow.normalBias = .02; scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight('#fff', '#d8c8e0', .75); scene.add(hemi);
// 写真を9:16に切り出し、曇り空を青空寄りに、銅像と塔をくっきりさせる（形は変えない）
const img = new Image(); img.src = '/photo/liberty.jpg'; await img.decode(); const CW = 1620, CH = 2880, crop = mk(CW, CH), under = mk(CW, CH), SKY = new Float32Array(CW * CH), LEAF = new Uint8Array(CW * CH);
const TOWER = new Path2D('M700 60 L760 60 L770 262 L804 285 L804 405 L790 470 L820 1000 L852 1315 L872 1330 L872 1460 L915 1470 L905 1742 L596 1742 L590 1470 L628 1465 L678 470 L660 405 L660 285 L704 262Z'), STAT = new Path2D('M180 530 L240 530 L250 600 L244 690 L256 760 L320 722 L415 765 L415 815 L375 830 L378 900 L425 980 L460 955 L530 992 L522 1060 L450 1150 L450 1480 L490 1498 L490 1545 L470 1560 L486 1920 L182 1920 L190 1545 L166 1545 L166 1498 L200 1480 L228 1400 L228 1150 L210 1095 L212 960 L190 880 L212 800 L205 700 L178 605Z');
{ const q = crop.getContext('2d', { willReadFrequently: true }), k = img.naturalWidth / 1920; q.drawImage(img, 511 * k, 124 * k, 1254 * k, 2230 * k, 0, 0, CW, CH); const D = q.getImageData(0, 0, CW, CH), d = D.data;
  const m = mk(CW, CH), mq = m.getContext('2d', { willReadFrequently: true }); mq.scale(1.5, 1.5); mq.fillStyle = '#f00'; mq.fill(TOWER); mq.fillStyle = '#0f0'; mq.fill(STAT); const mm = mq.getImageData(0, 0, CW, CH).data;
  for (let i = 0; i < d.length; i += 4) { const y = (i / 4 / CW | 0) / CH, L = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2], st = mm[i + 1] > 127, tw = mm[i] > 127; let [a, b, c] = [d[i], d[i + 1], d[i + 2]];
    const leaf = y > .77 && b > a + 1 && b > c + 10 && L < 160, sky = y > .906 || (st && y > .782) ? 0 : Math.max(cl((c - b + (tw ? 1 : st ? 9 : 5)) / 8) * cl((L - (tw ? 146 : 132)) / (tw || st ? 18 : 30)), tw ? cl((L - 172) / 14) : 0); SKY[i / 4] = sky; LEAF[i / 4] = leaf;
    const w = cl((L - 172) / 62) ** 1.5 * .8, hz = y / .9, S = [lerp(lerp(66, 128, hz), 252, w), lerp(lerp(142, 184, hz), 252, w), lerp(lerp(222, 236, hz), 255, w)];
    if (a > c + 28 && st && y < .6) { a *= 1.2; b *= 1.08; c *= .6; } // 金色の炎・冠・文字
    else if (st && y < .782) { const v = Math.min(182, (L - 118) * 1.35 + 122); a = v * .7 + (a - L) * 1.2; b = v * 1.04 + (b - L) * 1.2; c = v * .97 + (c - L) * 1.2; }
    else if (tw && !leaf && y < .906) { const v = Math.min(172, (L - 112) * 1.75 + 104); a = v * 1.14; b = v * .95; c = v * .76; }
    else { const v = (L - 100) * 1.15 + 104, f = v / Math.max(30, L); a = a * f; b = b * f; c = c * f * .95; }
    d[i] = lerp(a, S[0], sky); d[i + 1] = lerp(b, S[1], sky); d[i + 2] = lerp(c, S[2], sky); } q.putImageData(D, 0, 0);
  // 伏せた牌の裏面: 塔の左右の空の色をなめらかにつないだもの
  const u = under.getContext('2d'); u.drawImage(crop, 0, 0); const bl = mk(CW, CH), bq = bl.getContext('2d', { willReadFrequently: true }); bq.filter = 'blur(26px)'; bq.drawImage(crop, 0, 0); const E = bq.getImageData(0, 0, CW, CH).data, V = u.getImageData(0, 0, CW, CH), v = V.data, pt = (x, y, k) => E[(y * CW + x) * 4 + k];
  for (let y = 0; y < CH; y++) { const yl = Math.min(y, 2190), yr = Math.min(y, 2080), xa = 840, xb = y < 1700 ? 1330 : 1420; for (let x = 860; x < CW; x++) { const t = io((x - xa) / (xb - xa)), o = (y * CW + x) * 4; for (let k = 0; k < 3; k++) v[o + k] = lerp(pt(xa, yl, k), pt(xb, yr, k), t); } } u.putImageData(V, 0, 0); }
const paint = (g, S, full, from = crop) => { g.filter = full ? 'saturate(1.18) contrast(1.05)' : 'saturate(.86) brightness(.95)'; g.drawImage(from, 0, 0, 1080 * S, 1920 * S); };
const tex = (l, from) => { const c = mk(3240, 5760); paint(c.getContext('2d'), 3, l, from); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const U = { tA: { value: tex(false) }, tB: { value: tex(true) }, tC: { value: tex(false, under) }, uR: { value: 0 }, uW: { value: 0 }, uG: { value: -1 }, uS: { value: 0 }, uC: { value: new THREE.Vector2(T.HOLE[0] + .5, T.HOLE[1] + .5) } };
const mat = new THREE.MeshStandardMaterial({ roughness: .3 });
mat.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;varying vec2 vP,vC;varying float vH,vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=cell+vec2(.5);vP=vC+position.xz;vH=position.y;vD=-normal.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA,tB,tC;uniform float uR,uS;uniform vec2 uC;varying vec2 vP,vC;varying float vH,vD;float lt;vec3 tx;')
    .replace('#include <color_fragment>', `vec2 uvp=vec2(vP.x/${NX}.,1.-vP.y/${NY}.); float dd=distance(vP,uC); lt=1.-smoothstep(uR-7.,uR,dd); float ring=smoothstep(uR-9.,uR-2.,dd)*(1.-smoothstep(uR-2.,uR+1.,dd))*step(.1,uR); tx=mix(texture2D(tA,uvp).rgb,texture2D(tB,uvp).rgb,lt)+ring*vec3(1.,.8,.5)*.35; float top=smoothstep(${(TH * .12).toFixed(3)},${(TH * .3).toFixed(3)},vH); diffuseColor.rgb=mix(mix(vec3(.66,.47,.30),texture2D(tB,vec2(vC.x/${NX}.,1.-vC.y/${NY}.)).rgb*.62,uS),tx,top); float bot=smoothstep(.02,.4,vD); diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(tC,uvp).rgb,bot); lt*=1.-bot;`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=tx*lt*.25;');
};
const geo = new RoundedBoxGeometry(.975, TH, .975, 2, .055), cell = new Float32Array(N * 2); for (let i = 0; i < N; i++) { cell[i * 2] = i % NX; cell[i * 2 + 1] = i / NX | 0; } geo.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2));
const M = new THREE.InstancedMesh(geo, mat, N); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; scene.add(M);
const add = (ge, m, x, y, z) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); o.receiveShadow = o.castShadow = true; scene.add(o); return o; };
add(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: '#101c33', roughness: .9 }), 0, -TH / 2 - .4, 0).rotation.x = -Math.PI / 2;
const bed = add(new THREE.PlaneGeometry(NX, NY), new THREE.MeshStandardMaterial({ color: '#241a3d', roughness: .8 }), 0, -TH / 2 - .01, 0); bed.rotation.x = -Math.PI / 2;
const wood = new THREE.MeshStandardMaterial({ color: '#c08a4a', roughness: .45 }); for (const s of [-1, 1]) { add(new RoundedBoxGeometry(1.5, 1.5, NY + 3, 3, .2), wood, s * (NX / 2 + .75), .05, 0); add(new RoundedBoxGeometry(NX + 3, 1.5, 1.5, 3, .2), wood, 0, .05, s * (NY / 2 + .75)); }
const holeGlow = add(new THREE.PlaneGeometry(.96, .96), new THREE.MeshBasicMaterial({ color: '#ffc94d' }), 0, -TH / 2 + .01, 0); holeGlow.rotation.x = -Math.PI / 2; holeGlow.castShadow = false;
// 完成後: 継ぎ目が消えて1枚の写真になる
const whole = new THREE.Mesh(new THREE.PlaneGeometry(NX, NY), new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tB;uniform float uW,uG;uniform vec2 uC;varying vec2 u;void main(){float d=distance(vec2(u.x*${NX}.,(1.-u.y)*${NY}.),uC);float a=1.-smoothstep(uW-6.,uW,d);if(a<=0.)discard;float gl=exp(-pow((u.x*.55+u.y-uG)/.07,2.));gl_FragColor=vec4(texture2D(tB,u).rgb*(1.+gl*.55)+gl*vec3(.10,.08,.04),a);
#include <colorspace_fragment>
}` })); whole.rotation.x = -Math.PI / 2; whole.position.y = TH / 2 + .03; scene.add(whole);
// 伏せておく牌（塔と街灯）と、立体の高さ。上の行ほど高いので、正面から見ると像と塔が立って見える
const isIn = (() => { const q = mk(1080, 1920).getContext('2d'); return (p, i) => q.isPointInPath(p, (i % NX + .5) * 20, ((i / NX | 0) + .5) * 20); })(), CT = Uint8Array.from({ length: N }, (_, i) => isIn(TOWER, i) ? 1 : 0);
const share = (i, f) => { let n = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) n += f((((i / NX | 0) * 30 + 3 + b * 6) * CW) + (i % NX) * 30 + 3 + a * 6); return n / 25; }, solid = i => share(i, k => SKY[k] < .5); for (let i = 0; i < N; i++) { const x = i % NX, y = i / NX | 0; if (x > 28 && y < 74 && share(i, k => SKY[k] < .75) > .03) CT[i] = 1; if (x > 28 && x < 46 && y > 72 && y < 87) CT[i] = 1; if (CT[i] && share(i, k => LEAF[k]) > .5) CT[i] = 0; } // 塔のはみ出しも伏せる。手前の木は伏せない
const RELIEF = Float32Array.from({ length: N }, (_, i) => { const x = i % NX, y = i / NX | 0, f = solid(i); if (i === HOLE) return .62 * (96 - y); if (CT[i]) return x > 48 || f < .45 ? 0 : 6 + .62 * (96 - y); if (isIn(STAT, i)) return f > .5 ? .62 * (96 - y) : 0; return y > 72 && f > .6 ? (y > 86 && x > 29 && x < 41 ? 1.5 : 2.5 + 3 * rnd(i >> 1)) : 0; });
const X = c => (c % NX) - NX / 2 + .5, Z = c => Math.floor(c / NX) - NY / 2 + .5, O = new THREE.Object3D();
let flip = () => 1; const set = (i, x, y, z, rx = 0, ry = 0, s = 1, tall = 0, rz = 0) => { O.position.set(x, y + tall / 2, z); O.rotation.set(rx + (CT[i] ? Math.PI * (1 - flip(i)) : 0), ry, rz); O.scale.set(s, s * (1 + tall / TH), s); O.updateMatrix(); M.setMatrixAt(i, O.matrix); };
const env = (s, a, b, c, d) => io((s - a) / (b - a)) * (1 - io((s - c) / (d - c)));
const back = u => { u = cl(u); return 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; }, h0 = [X(B.startHole), Z(B.startHole)], fx = X(HOLE), fz = Z(HOLE);
// ---- カメラ: [ステップ, 注視x, 注視z, 距離, 傾き, 回り込み, ひねり] を滑らかにつなぐ ----
const CAM = [[0, ...h0, 26, .62, -.12, -.05], [9, ...h0, 27.5, .6, -.06, -.03], [16, h0[0] * .9, h0[1] * .9, 44, .5, 0, 0], [23, 0, 0, 176, .3, .12, .05], [31, 0, 0, 205, .03, 0, 0], [36, 0, 0, 200, .02, 0, 0], [38, 0, 2, 206, .16, .1, .03], [42, 0, 6, 182, .72, -.42, 0], [47, 0, 4, 150, .84, .42, 0], [50.5, 0, 22, 50, 1.16, .16, .05], [55, 0, -8, 56, 1.06, -.2, -.07], [59.6, 0, 0, 206, .04, 0, 0], [65.4, 0, 0, 224, .04, -.02, 0], [66.6, 0, 0, 210, .02, 0, 0], [74, 0, 0, 196, .2, -.14, -.02], [80, 0, 0, 212, .04, 0, 0], [98, 0, -1, 199, .02, 0, 0], [103.6, fx + .5, fz, 25, .66, .16, .05], [111, fx + .5, fz, 19, .74, .1, .03], [116, fx, fz, 18.5, .62, .04, .01], [117.6, fx + 2, fz + 5, 52, .95, 0, 0], [120.6, -9, -4, 118, 1.22, .3, .03], [124.4, -5, -4, 142, 1.2, .14, .02], [130, 0, -4, 212, 1.16, -.1, 0], [139, 0, -4, 206, 1.08, -.3, -.02], [147.5, 0, 0, 211, .02, 0, 0], [158, 0, 0, 203, 0, 0, 0], [161, 0, 0, 200, .06, 0, 0], [166.6, ...h0, 26.4, .62, -.12, -.05], [168, ...h0, 26, .62, -.12, -.05]];
const track = k => { const v = CAM.map(c => k === 3 ? Math.log(c[3]) : c[k]), x = CAM.map(c => c[0]), n = x.length, d = v.slice(1).map((e, i) => (e - v[i]) / (x[i + 1] - x[i])), m = v.map((_, i) => i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return s => { let i = 0; while (i < n - 2 && s > x[i + 1]) i++; const h = x[i + 1] - x[i], t = cl((s - x[i]) / h); return (1 + 2 * t) * (1 - t) ** 2 * v[i] + t * (1 - t) ** 2 * h * m[i] + t * t * (3 - 2 * t) * v[i + 1] + t * t * (t - 1) * h * m[i + 1]; }; };
const camAt = [1, 2, 3, 4, 5, 6].map(track);
window.frame = t => {
  const s = t / STEP; let hx, hz, kick = 0;
  const crown = env(s, 37, 41, 45, 48.5), sea = env(s, 47, 50, 55, 59), blk = env(s, 64, 66, 79, 82), hush = env(s, 60, 65, 65, 66), pulse4 = Math.exp(-((s % 4) / 4) * 2.6);
  const wave = i => s < T.OUT ? cl((s - T.FLIP - Math.hypot(X(i) - fx, Z(i) - fz) / 9.2) / 2.6) : 1 - io5((s - T.OUT - 2.2 * rnd(i)) / 6.4); flip = i => io(wave(i));
  if (s < T.DROP) {
    let k = 0; while (k < SINGLES.length && s >= SINGLES[k]) k++; const m = B.singles[k], P = m ? m.before : B.pos[0], len = m ? Math.min(1.7, (m.step - (k ? SINGLES[k - 1] : 0)) * .92) : 1, u = m ? io5((s - (m.step - len)) / len) : 0;
    for (let i = 0; i < N; i++) { const c = P[i]; if (m && i === m.id) set(i, lerp(X(m.from), X(m.to), u), 0, lerp(Z(m.from), Z(m.to), u)); else set(i, X(c), 0, Z(c)); }
    hx = X(P[HOLE]); hz = Z(P[HOLE]); if (m && u > .5) { hx = X(m.from); hz = Z(m.from); } if (k) kick = .06 * Math.exp(-(s - SINGLES[k - 1]) * 2.4);
  } else if (s < T.OUT) {
    let k = 0; while (k < MOVES.length && s >= MOVES[k].step) k++; const P = B.pos[k], m = B.moves[k], d = m ? T.durOf(k) : 1, q0 = m ? (s - (m.step - d)) / d : 0, block = m?.phase === 'block', slam = m?.step === T.SLAM;
    const rise = s >= T.RISE && s < T.HEAL;
    for (let i = 0; i < N; i++) {
      const c = P[i]; let x = c % NX, z = Math.floor(c / NX), y = 0, tall = 0; const lx = x % BX - (BX - 1) / 2, lz = z % BY - (BY - 1) / 2;
      if (m && q0 > 0) {
        if (m.kind === 'ring') { const r = T.ringOf[c], a = T.RINGS[r], u = io5(cl((q0 - .12 * (r / 27)) / .88)), f = mod(T.slot[c] + m.off[r] * u, a.length), j = Math.floor(f), w = f - j, c0 = a[j], c1 = a[(j + 1) % a.length]; x = lerp(c0 % NX, c1 % NX, w); z = lerp(Math.floor(c0 / NX), Math.floor(c1 / NX), w); }
        else {
          const l = m.kind === 'c' ? x : z, bnd = block ? Math.floor(l / (m.kind === 'c' ? BX : BY)) : l, st = block ? .34 : .22, q = cl((q0 - st * rnd(bnd * 7 + k)) / (1 - st)), u = slam ? q ** 3.2 : q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 2.4 / 2, o = m.off[l] * u, bell = Math.sin(Math.PI * q);
          if (m.kind === 'c') z = mod(z + o + .5, NY) - .5; else x = mod(x + o + .5, NX) - .5; y = (bnd % 2 ? (block ? 2.2 : .34) : .04) * bell;
        }
      }
      x -= lx * .045 * blk; z -= lz * .045 * blk; const px = x - NX / 2 + .5, pz = z - NY / 2 + .5;
      if (crown) { const e = Math.min(px + 27, 27 - px, pz + 48, 48 - pz); const r = Math.hypot(px, pz), an = Math.atan2(px, -pz); y += crown * (Math.max(0, e) * .16 + 17 * (.5 + .5 * Math.cos(7 * an + s * .16)) ** 3 * cl(r / 13) * (1 - cl((r - 22) / 34) * .8) + .5 * pulse4 * Math.sin(e * .8)); } // 女神の冠のような7本の放射
      if (sea) y += sea * (1.5 + 1.5 * Math.sin(px * .42 + s * .35) * Math.sin(pz * .24 + s * .62)) * (.75 + .5 * pulse4);
      if (hush) y += hush * (1.2 + 5 * rnd(i + 3)); // 静寂: 重力が消える → 66で叩きつけ
      if (s < 26) { const r = (s - T.DROP) * 6.5, dd = Math.hypot(px - h0[0], pz - h0[1]); y += 2.6 * Math.exp(-(((dd - r) / 3) ** 2)); }
      if (s > T.SLAM && s < 76) { const r = (s - T.SLAM) * 12, dd = Math.hypot(px, pz); y += 2.4 * Math.exp(-(((dd - r) / 4.5) ** 2)); }
      if (s > T.LAST && s < T.LAST + 14) { const r = (s - T.GLOW) * 9.5, dd = Math.hypot(px - fx, pz - fz); y += r > 0 ? 1.4 * Math.exp(-(((dd - r) / 3.2) ** 2)) : 0; }
      if (rise && RELIEF[i]) { const at = CT[i] ? T.FLIP + Math.hypot(px - fx, pz - fz) / 9.2 + 1.3 : T.RISE + (95 - z) / 24, up = back((s - at) / (CT[i] ? 3 : 2.6)), dn = io5((s - T.SINK - .03 * (NY - z)) / 4); tall = Math.max(0, RELIEF[i] * up * (1 - dn)); }
      if (CT[i] && s > T.FLIP && s < T.RISE + 14) y += 3.4 * Math.sin(Math.PI * wave(i));
      if (i === HOLE) { hx = px; hz = pz; if (s < T.LAST) continue; }
      set(i, px, y, pz, 0, 0, 1 - .035 * blk, tall);
    }
    const last = k ? MOVES[k - 1].step : -99, pw = last === T.SLAM ? 1.5 : k && MOVES[k - 1].phase === 'block' ? .75 : .4; if (s < T.CLOSE + 2) kick = pw * Math.exp(-(s - last) * 1.7); if (s < 20) kick = .7 * Math.exp(-(s - T.DROP) * 1.2);
  } else {
    const st = B.start; for (let i = 0; i < N; i++) { const u = io5((s - T.OUT - 2.2 * rnd(i)) / 6.4), a = Math.sin(Math.PI * u), c = st[i]; set(i, lerp(X(i), X(c), u) + a * 5 * (rnd(i + 5) - .5), a * (4 + 11 * rnd(i + 9)), lerp(Z(i), Z(c), u) + a * 5 * (rnd(i + 6) - .5), (rnd(i + 1) > .6 ? 1 : 0) * Math.PI * 2 * u, 0); }
    hx = h0[0]; hz = h0[1];
  }
  // 最後の1枚
  if (s < 101.5) set(HOLE, 0, -9, 0, 0, 0, 0);
  else if (s < T.LAST) { // 惜しい外れ: 1マス隣に乗ってしまい、ぐらついてから戻る
    const a = io((s - 101.5) / 2.5), d = cl((s - T.MISS + 2) / 2) ** 3, up = io((s - 111) / 1.8), f = cl((s - 114) / 2) ** 3, on = s >= T.MISS && s < 111.3 ? 1 : 0, w = on * Math.sin((s - T.MISS) * 3.1) * .16 * Math.exp(-(s - T.MISS) * .28);
    set(HOLE, hx + 1 - up, lerp(lerp(5.5 - 2.4 * a, TH + .02 + Math.abs(w) * .4, d), 3 * (1 - f), up), hz, (1 - a) * 3 + .12 * up * (1 - f) * Math.sin(s * 2), (1 - a) * 2.5, 1, 0, w + .1 * Math.sin(s * 1.1) * a * (1 - d)); }
  if (s >= T.OUT) { const u = cl((s - T.OUT) / 5); set(HOLE, X(HOLE), 22 * u * u, Z(HOLE), u * 6, u * 4, 1 - u); }
  M.instanceMatrix.needsUpdate = true;
  holeGlow.position.x = hx; holeGlow.position.z = hz; holeGlow.visible = (s < T.LAST && crown + sea + hush === 0) || s > T.OUT + 5; const pulse = .75 + .25 * Math.cos(s * Math.PI / 2); holeGlow.material.color.setRGB(pulse, .62 * pulse, .16 * pulse);
  U.uR.value = s < T.GLOW ? 0 : s < T.OUT ? (s - T.GLOW) * 9.5 : Math.max(0, 120 * (1 - (s - T.OUT) / 5)); U.uS.value = env(s, T.LAST, T.LAST + .8, T.HEAL, T.HEAL + 1); U.uW.value = (s - T.HEAL) * 32; U.uG.value = -.2 + (s - T.HEAL - 2.5) / 6 * 2; whole.visible = s >= T.HEAL && s < T.OUT;
  // ---- カメラと太陽 ----
  const [tx, tz, ld, tilt, az, rl] = camAt.map(f => f(s)), d = Math.exp(ld) * (1 - kick * .04), sh = kick * d * .0018 * Math.sin(s * 9), sT = Math.sin(tilt), cT = Math.cos(tilt), sA = Math.sin(az), cA = Math.cos(az), cy = crown * 6 + sea * 1.5 + U.uS.value * (17 * io((s - 117) / 3) + 10 * io((s - 124) / 6)) * (1 - io((s - T.SINK) / 6));
  const up = new THREE.Vector3(-sA * cT, sT, -cA * cT), dir = new THREE.Vector3(-sA * sT, -cT, -cA * sT); up.applyAxisAngle(dir, rl); cam.up.copy(up); cam.position.set(tx + sA * sT * d + sh, cy + cT * d, tz + cA * sT * d); cam.lookAt(tx + sh, cy, tz);
  const v = Math.min(58, d * .3 + 8), low = Math.max(crown * .6, sea * .75, env(s, 118, 123, 139, 146)), sa = lerp(2.0, 2.0 + 1.5 * (s - 118) / 26, env(s, 118, 122, 141, 147)); sun.target.position.set(tx, 0, tz); sun.position.set(tx - Math.sin(sa) * lerp(55, 95, low), lerp(110, 66, low), tz - Math.cos(sa) * lerp(55, 95, low)); Object.assign(sun.shadow.camera, { left: -v, right: v, top: v, bottom: -v, near: 5, far: 260 }); sun.shadow.camera.updateProjectionMatrix(); sun.intensity = lerp(1.75, 2.5, low); hemi.intensity = lerp(.75, .5, low);
  R.render(scene, cam); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(R.domElement, 0, 0, W, H);
  // ---- 光 ----
  g.globalCompositeOperation = 'lighter';
  const flare = (s0, y, pow, n, X0 = fx, Z0 = fz) => { const a = s - s0; if (a < 0 || a > 14 || s > T.OUT) return; const q = new THREE.Vector3(X0, y, Z0).project(cam), px = (q.x + 1) * W / 2, py = (1 - q.y) * H / 2, e = Math.exp(-a * .55) * pow, rr = 260 + a * 130, gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(255,246,220,${.9 * e})`); gr.addColorStop(.3, `rgba(255,220,150,${.35 * e})`); gr.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) { const an = i * 2.39996, sp = 160 + 620 * rnd(i + s0), k = 1 - Math.exp(-a * .34), x = px + Math.cos(an) * sp * k, yy = py + Math.sin(an) * sp * k + a * a * 2.2, o = Math.max(0, 1 - a / (6 + 7 * rnd(i + 7))) * (.55 + .45 * Math.sin(a * 5 + i)); g.globalAlpha = Math.max(0, o); g.fillStyle = i % 3 ? '#ffd98a' : '#fffbe8'; g.beginPath(); g.arc(x, yy, 2 + 3.5 * rnd(i + 2), 0, 7); g.fill(); } g.globalAlpha = 1; };
  flare(T.LAST, 0, 1, 90); flare(T.TOP, 43, .7, 90); flare(T.EIFFEL, 63, 1, 170, 9.3, -43.5);
  g.globalCompositeOperation = 'multiply'; const vg = g.createRadialGradient(W / 2, H / 2, H * .34, W / 2, H / 2, H * .64); vg.addColorStop(0, '#fff'); vg.addColorStop(1, whole.visible ? '#d8d4de' : '#b9b3c4'); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
};
window.post = (t, f) => { window.frame(t); return new Promise(r => out.toBlob(async b => { await fetch('/frame/' + f, { method: 'POST', body: b }); r(); }, 'image/jpeg', .95)); };
window.ready = true;
