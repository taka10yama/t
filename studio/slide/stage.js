import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as T from './timeline.mjs';
const { W, H, NX, NY, N, STEP, SINGLES, MOVES, BX, BY, rnd } = T, TH = .5;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u, io = u => { u = cl(u); return u * u * (3 - 2 * u); }, io5 = u => { u = cl(u); return u * u * u * (u * (6 * u - 15) + 10); }, mod = (a, n) => ((a % n) + n) % n;
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const out = mk(W, H), g = out.getContext('2d'); document.body.append(out);
const B = T.build(), HOLE = B.HOLE_ID;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#0d0b1e'); scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .38;
const cam = new THREE.PerspectiveCamera(26, W / H, 1, 600), sun = new THREE.DirectionalLight('#fff3e0', 1.75); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); sun.shadow.radius = 3; sun.shadow.normalBias = .02; scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight('#fff', '#d8c8e0', .75); scene.add(hemi);
// 写真を9:16に切り出す（十字架の中心が HOLE のマスに来る位置）。full=完成後の色 / それ以外は少し沈めて、完成の瞬間に鮮やかさを残す
const img = new Image(); img.src = '/photo/sagrada.jpg'; await img.decode();
const paint = (g, S, full) => { const h = img.naturalHeight, w = h * 9 / 16, x = img.naturalWidth * T.CROP_X; g.filter = full ? 'saturate(1.12) contrast(1.04)' : 'saturate(.82) brightness(.96)'; g.drawImage(img, x, 0, w, h, 0, 0, 1080 * S, 1920 * S); };
const tex = l => { const c = mk(3240, 5760); paint(c.getContext('2d'), 3, l); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const U = { tA: { value: tex(false) }, tB: { value: tex(true) }, uR: { value: 0 }, uW: { value: 0 }, uG: { value: -1 }, uS: { value: 0 }, uC: { value: new THREE.Vector2(T.HOLE[0] + .5, T.HOLE[1] + .5) } };
const mat = new THREE.MeshStandardMaterial({ roughness: .3 });
mat.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;varying vec2 vP;varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=cell+vec2(.5)+position.xz;vH=position.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA,tB;uniform float uR,uS;uniform vec2 uC;varying vec2 vP;varying float vH;float lt;vec3 tx;')
    .replace('#include <color_fragment>', `vec2 uvp=vec2(vP.x/${NX}.,1.-vP.y/${NY}.); float dd=distance(vP,uC); lt=1.-smoothstep(uR-7.,uR,dd); float ring=smoothstep(uR-9.,uR-2.,dd)*(1.-smoothstep(uR-2.,uR+1.,dd))*step(.1,uR); tx=mix(texture2D(tA,uvp).rgb,texture2D(tB,uvp).rgb,lt)+ring*vec3(1.,.8,.5)*.35; float top=smoothstep(${(TH * .12).toFixed(3)},${(TH * .3).toFixed(3)},vH); diffuseColor.rgb=mix(mix(vec3(.66,.47,.30),tx*.6,uS),tx,top);`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=tx*lt*.25;');
};
const geo = new RoundedBoxGeometry(.975, TH, .975, 2, .055), cell = new Float32Array(N * 2); for (let i = 0; i < N; i++) { cell[i * 2] = i % NX; cell[i * 2 + 1] = i / NX | 0; } geo.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2));
const M = new THREE.InstancedMesh(geo, mat, N); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; scene.add(M);
const add = (ge, m, x, y, z) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); o.receiveShadow = o.castShadow = true; scene.add(o); return o; };
add(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#1a1533', roughness: .9 }), 0, -TH / 2 - .4, 0).rotation.x = -Math.PI / 2;
const bed = add(new THREE.PlaneGeometry(NX, NY), new THREE.MeshStandardMaterial({ color: '#241a3d', roughness: .8 }), 0, -TH / 2 - .01, 0); bed.rotation.x = -Math.PI / 2;
const wood = new THREE.MeshStandardMaterial({ color: '#c08a4a', roughness: .45 }); for (const s of [-1, 1]) { add(new RoundedBoxGeometry(1.5, 1.5, NY + 3, 3, .2), wood, s * (NX / 2 + .75), .05, 0); add(new RoundedBoxGeometry(NX + 3, 1.5, 1.5, 3, .2), wood, 0, .05, s * (NY / 2 + .75)); }
const holeGlow = add(new THREE.PlaneGeometry(.96, .96), new THREE.MeshBasicMaterial({ color: '#ffc94d' }), 0, -TH / 2 + .01, 0); holeGlow.rotation.x = -Math.PI / 2; holeGlow.castShadow = false;
// 完成後: 継ぎ目が消えて1枚の写真になる
const whole = new THREE.Mesh(new THREE.PlaneGeometry(NX, NY), new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tB;uniform float uW,uG;uniform vec2 uC;varying vec2 u;void main(){float d=distance(vec2(u.x*${NX}.,(1.-u.y)*${NY}.),uC);float a=1.-smoothstep(uW-6.,uW,d);if(a<=0.)discard;float gl=exp(-pow((u.x*.55+u.y-uG)/.07,2.));gl_FragColor=vec4(texture2D(tB,u).rgb*(1.+gl*.55)+gl*vec3(.10,.08,.04),a);
#include <colorspace_fragment>
}` })); whole.rotation.x = -Math.PI / 2; whole.position.y = TH / 2 + .03; scene.add(whole);
// 写真から高さを作る: 空は0、大聖堂と木は輪郭から内側ほど高い
const RELIEF = (() => {
  const c = mk(NX * 4, NY * 4), q = c.getContext('2d', { willReadFrequently: true }), h = img.naturalHeight; q.drawImage(img, img.naturalWidth * T.CROP_X, 0, h * 9 / 16, h, 0, 0, NX * 4, NY * 4); const d = q.getImageData(0, 0, NX * 4, NY * 4).data;
  const poly = new Path2D('M0 640 L0 560 L62 402 L186 402 L203 205 L240 86 L290 86 L305 158 L352 180 L396 440 L445 470 L450 600 L500 640 L500 706 L0 706Z'), m = new Float32Array(N), tree = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const x = i % NX, y = i / NX | 0; let sky = 0, gr = 0; for (let b = 0; b < 16; b++) { const k = ((y * 4 + (b >> 2)) * NX * 4 + x * 4 + (b & 3)) * 4, [R0, G0, B0] = [d[k], d[k + 1], d[k + 2]]; if (B0 > R0 + 28 && B0 > 105) sky++; if (G0 > R0 && G0 > B0 + 18) gr++; } m[i] = q.isPointInPath(poly, 49 + (x + .5) * 422 / NX, (y + .5) * 750 / NY) && sky < 9 ? 1 : 0; tree[i] = y > 61 && gr > 7 ? 1 : 0; }
  const at = (x, y) => y >= NY - 6 && x >= 0 && x < NX ? 1 : x < 0 || x >= NX || y < 0 ? 0 : m[y * NX + x]; let o = new Float32Array(N);
  for (let i = 0; i < N; i++) if (m[i]) { const x = i % NX, y = i / NX | 0; let best = 7; for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) if (!at(x + a, y + b)) best = Math.min(best, Math.hypot(a, b)); const nave = x < 20 && y > 50; o[i] = (nave ? 3 : 4.5) + (nave ? .5 : 1.25) * best + (tree[i] ? 2 : 0); o[i] *= cl((NY - 5 - y) / 12, .04); }
  const s2 = o.slice(); for (let i = 0; i < N; i++) if (o[i]) { let a = 0, n = 0; for (const e of [0, 0, 1, -1, NX, -NX]) if (o[i + e]) { a += o[i + e]; n++; } s2[i] = a / n; } return s2;
})();
const X = c => (c % NX) - NX / 2 + .5, Z = c => Math.floor(c / NX) - NY / 2 + .5, O = new THREE.Object3D();
const set = (i, x, y, z, rx = 0, ry = 0, s = 1, tall = 0) => { O.position.set(x, y + tall / 2, z); O.rotation.set(rx, ry, 0); O.scale.set(s, s * (1 + tall / TH), s); O.updateMatrix(); M.setMatrixAt(i, O.matrix); };
const env = (s, a, b, c, d) => io((s - a) / (b - a)) * (1 - io((s - c) / (d - c)));
const back = u => { u = cl(u); return 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; }, h0 = [X(B.startHole), Z(B.startHole)], fx = X(HOLE), fz = Z(HOLE);
// ---- カメラ: [ステップ, 注視x, 注視z, 距離, 傾き, 回り込み, ひねり] を滑らかにつなぐ ----
const CAM = [[0, ...h0, 26, .62, .12, .05], [9, ...h0, 27.5, .6, .06, .03], [16, h0[0] * .9, h0[1] * .9, 44, .5, 0, 0], [24, 0, 0, 176, .3, -.12, -.05], [30, 0, 2, 206, .16, -.1, -.03], [37, 0, 6, 178, .74, .42, 0], [44, 0, 4, 150, .86, -.42, 0], [48, 0, 22, 50, 1.16, -.16, -.05], [59, 0, -14, 44, 1.12, .2, .07], [65.4, 0, 0, 236, .05, .02, 0], [66.6, 0, 0, 212, .02, 0, 0], [80, 0, 0, 198, .2, .14, .02], [84, 0, 0, 212, .04, 0, 0], [98, 0, -1, 199, .02, 0, 0], [103.6, fx, fz, 27, .62, .14, .05], [108, fx, fz, 23.5, .6, .06, .02], [110, fx, fz + .5, 27, .66, 0, 0], [117, 0, -3, 148, .9, -.55, -.03], [125, 0, -11, 142, .92, .08, 0], [132, 0, -7, 154, .8, .5, .02], [139.5, 0, 0, 211, .02, 0, 0], [150, 0, 0, 203, 0, 0, 0], [153, 0, 0, 200, .06, 0, 0], [158.6, ...h0, 26.4, .62, .12, .05], [160, ...h0, 26, .62, .12, .05]];
const track = k => { const v = CAM.map(c => k === 3 ? Math.log(c[3]) : c[k]), x = CAM.map(c => c[0]), n = x.length, d = v.slice(1).map((e, i) => (e - v[i]) / (x[i + 1] - x[i])), m = v.map((_, i) => i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return s => { let i = 0; while (i < n - 2 && s > x[i + 1]) i++; const h = x[i + 1] - x[i], t = cl((s - x[i]) / h); return (1 + 2 * t) * (1 - t) ** 2 * v[i] + t * (1 - t) ** 2 * h * m[i] + t * t * (3 - 2 * t) * v[i + 1] + t * t * (t - 1) * h * m[i + 1]; }; };
const camAt = [1, 2, 3, 4, 5, 6].map(track);
window.frame = t => {
  const s = t / STEP; let hx, hz, kick = 0;
  const pyr = env(s, 30.5, 35, 43, 47.5), sea = env(s, 43.5, 48, 57, 62), blk = env(s, 64, 66, 81, 84), hush = env(s, 59, 65, 65, 66), pulse4 = Math.exp(-((s % 4) / 4) * 2.6);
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
      if (pyr) { const e = Math.min(px + 27, 27 - px, pz + 48, 48 - pz); y += pyr * (Math.max(0, e) * .62 + .5 * pulse4 * Math.sin(e * .8)); }
      if (sea) y += sea * (1.5 + 1.5 * Math.sin(px * .42 + s * .35) * Math.sin(pz * .24 + s * .62)) * (.75 + .5 * pulse4);
      if (hush) y += hush * (1.2 + 5 * rnd(i + 3)); // 静寂: 重力が消える → 66で叩きつけ
      if (s < 30) { const r = (s - T.DROP) * 6.5, dd = Math.hypot(px - h0[0], pz - h0[1]); y += 2.6 * Math.exp(-(((dd - r) / 3) ** 2)); }
      if (s > T.SLAM && s < 76) { const r = (s - T.SLAM) * 12, dd = Math.hypot(px, pz); y += 2.4 * Math.exp(-(((dd - r) / 4.5) ** 2)); }
      if (s > T.LAST && s < T.RISE + 14) { const r = (s - T.GLOW) * 9.5, dd = Math.hypot(px - fx, pz - fz); y += r > 0 ? 1.4 * Math.exp(-(((dd - r) / 3.2) ** 2)) : 0; }
      if (rise && RELIEF[i]) { const at = T.RISE + (1 - (z - 12) / 78) * (T.TOP - T.RISE - 3), up = back((s - at) / 3.4), dn = io5((s - T.SINK - .03 * (NY - z)) / 4); tall = Math.max(0, RELIEF[i] * up * (1 - dn)); }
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
  else if (s < T.LAST) { const a = cl((s - 101.5) / 2), f = cl((s - 106.3) / (T.LAST - 106.3)); set(HOLE, hx, lerp(5.5 - 2.9 * io(a) + .12 * Math.sin(s * 1.6), 0, f ** 3), hz, (1 - io(a)) * 3 + .1 * Math.sin(s * 1.1) * (1 - f), (1 - io(a)) * 2.5 + .18 * Math.sin(s * .8) * (1 - f)); }
  if (s >= T.OUT) { const u = cl((s - T.OUT) / 5); set(HOLE, X(HOLE), 22 * u * u, Z(HOLE), u * 6, u * 4, 1 - u); }
  M.instanceMatrix.needsUpdate = true;
  holeGlow.position.x = hx; holeGlow.position.z = hz; holeGlow.visible = (s < T.LAST && pyr + sea + hush === 0) || s > T.OUT + 5; const pulse = .75 + .25 * Math.cos(s * Math.PI / 2); holeGlow.material.color.setRGB(pulse, .62 * pulse, .16 * pulse);
  U.uR.value = s < T.GLOW ? 0 : s < T.OUT ? (s - T.GLOW) * 9.5 : Math.max(0, 120 * (1 - (s - T.OUT) / 5)); U.uS.value = env(s, T.GLOW, T.RISE, T.HEAL, T.HEAL + 1); U.uW.value = (s - T.HEAL) * 32; U.uG.value = -.2 + (s - T.HEAL - 2.5) / 6 * 2; whole.visible = s >= T.HEAL && s < T.OUT;
  // ---- カメラと太陽 ----
  const [tx, tz, ld, tilt, az, rl] = camAt.map(f => f(s)), d = Math.exp(ld) * (1 - kick * .04), sh = kick * d * .0018 * Math.sin(s * 9), sT = Math.sin(tilt), cT = Math.cos(tilt), sA = Math.sin(az), cA = Math.cos(az), cy = pyr * 6 + sea * 1.5 + U.uS.value * 3 * io((s - 112) / 5) * (1 - io((s - T.SINK) / 6));
  const up = new THREE.Vector3(-sA * cT, sT, -cA * cT), dir = new THREE.Vector3(-sA * sT, -cT, -cA * sT); up.applyAxisAngle(dir, rl); cam.up.copy(up); cam.position.set(tx + sA * sT * d + sh, cy + cT * d, tz + cA * sT * d); cam.lookAt(tx + sh, cy, tz);
  const v = Math.min(58, d * .3 + 8), low = Math.max(pyr * .6, sea * .75, env(s, 110, 115, 131, 138)), sa = lerp(2.0, 2.0 + 1.5 * (s - 110) / 26, env(s, 110, 114, 133, 139)); sun.target.position.set(tx, 0, tz); sun.position.set(tx - Math.sin(sa) * lerp(55, 95, low), lerp(110, 66, low), tz - Math.cos(sa) * lerp(55, 95, low)); Object.assign(sun.shadow.camera, { left: -v, right: v, top: v, bottom: -v, near: 5, far: 260 }); sun.shadow.camera.updateProjectionMatrix(); sun.intensity = lerp(1.75, 2.5, low); hemi.intensity = lerp(.75, .5, low);
  R.render(scene, cam); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(R.domElement, 0, 0, W, H);
  // ---- 光 ----
  g.globalCompositeOperation = 'lighter';
  const flare = (s0, y, pow, n) => { const a = s - s0; if (a < 0 || a > 14 || s > T.OUT) return; const q = new THREE.Vector3(fx, y, fz).project(cam), px = (q.x + 1) * W / 2, py = (1 - q.y) * H / 2, e = Math.exp(-a * .55) * pow, rr = 260 + a * 130, gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(255,246,220,${.9 * e})`); gr.addColorStop(.3, `rgba(255,220,150,${.35 * e})`); gr.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) { const an = i * 2.39996, sp = 160 + 620 * rnd(i + s0), k = 1 - Math.exp(-a * .34), x = px + Math.cos(an) * sp * k, yy = py + Math.sin(an) * sp * k + a * a * 2.2, o = Math.max(0, 1 - a / (6 + 7 * rnd(i + 7))) * (.55 + .45 * Math.sin(a * 5 + i)); g.globalAlpha = Math.max(0, o); g.fillStyle = i % 3 ? '#ffd98a' : '#fffbe8'; g.beginPath(); g.arc(x, yy, 2 + 3.5 * rnd(i + 2), 0, 7); g.fill(); } g.globalAlpha = 1; };
  flare(T.LAST, 0, 1, 90); flare(T.TOP, 9, .75, 150);
  g.globalCompositeOperation = 'multiply'; const vg = g.createRadialGradient(W / 2, H / 2, H * .34, W / 2, H / 2, H * .64); vg.addColorStop(0, '#fff'); vg.addColorStop(1, whole.visible ? '#d8d4de' : '#b9b3c4'); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
};
window.post = (t, f) => { window.frame(t); return new Promise(r => out.toBlob(async b => { await fetch('/frame/' + f, { method: 'POST', body: b }); r(); }, 'image/jpeg', .95)); };
window.ready = true;
