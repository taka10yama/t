import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as T from './timeline.mjs';
const { W, H, NX, NY, N, STEP, SINGLES, BULK, rnd } = T, TH = .5;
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
const U = { tA: { value: tex(false) }, tB: { value: tex(true) }, uR: { value: 0 }, uC: { value: new THREE.Vector2(T.HOLE[0] + .5, T.HOLE[1] + .5) } };
const mat = new THREE.MeshStandardMaterial({ roughness: .3 });
mat.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;varying vec2 vP;varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=cell+vec2(.5)+position.xz;vH=position.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA,tB;uniform float uR;uniform vec2 uC;varying vec2 vP;varying float vH;float lt;vec3 tx;')
    .replace('#include <color_fragment>', `vec2 uvp=vec2(vP.x/${NX}.,1.-vP.y/${NY}.); float dd=distance(vP,uC); lt=1.-smoothstep(uR-7.,uR,dd); float ring=smoothstep(uR-9.,uR-2.,dd)*(1.-smoothstep(uR-2.,uR+1.,dd))*step(.1,uR); tx=mix(texture2D(tA,uvp).rgb,texture2D(tB,uvp).rgb,lt)+ring*vec3(1.,.8,.5)*.35; float top=smoothstep(${(TH * .12).toFixed(3)},${(TH * .3).toFixed(3)},vH); diffuseColor.rgb=mix(vec3(.66,.47,.30),tx,top);`)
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
const whole = new THREE.Mesh(new THREE.PlaneGeometry(NX, NY), new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tB;uniform float uR;uniform vec2 uC;varying vec2 u;void main(){float d=distance(vec2(u.x*${NX}.,(1.-u.y)*${NY}.),uC);float a=1.-smoothstep(uR-13.,uR-8.,d);if(a<=0.)discard;gl_FragColor=vec4(texture2D(tB,u).rgb,a);
#include <colorspace_fragment>
}` })); whole.rotation.x = -Math.PI / 2; whole.position.y = TH / 2 + .03; scene.add(whole);
const X = c => (c % NX) - NX / 2 + .5, Z = c => Math.floor(c / NX) - NY / 2 + .5, O = new THREE.Object3D();
const set = (i, x, y, z, rx = 0, ry = 0, s = 1) => { O.position.set(x, y, z); O.rotation.set(rx, ry, 0); O.scale.setScalar(s); O.updateMatrix(); M.setMatrixAt(i, O.matrix); };
window.frame = t => {
  const s = t / STEP; let hx, hz, kick = 0;
  // ---- ピース ----
  if (s < SINGLES.at(-1)) {
    let k = 0; while (s >= SINGLES[k]) k++; const m = B.singles[k], u = io5((s - (m.step - 1.7)) / 1.7);
    for (let i = 0; i < N; i++) { const c = m.before[i]; set(i, i === m.id ? lerp(X(m.from), X(m.to), u) : X(c), 0, i === m.id ? lerp(Z(m.from), Z(m.to), u) : Z(c)); }
    hx = X(m.to); hz = Z(m.to); if (u > .5) { hx = X(m.from); hz = Z(m.from); } if (k) kick = .05 * Math.exp(-(s - SINGLES[k - 1]) * 2.4);
  } else if (s < T.OUT) {
    let k = 0; while (k < BULK.length && s >= BULK[k]) k++; const P = B.pos[k], m = B.moves[k]; const d = m ? T.durOf(k) : 1, q0 = m ? (s - (m.step - d)) / d : 0;
    for (let i = 0; i < N; i++) {
      const c = P[i]; let x = c % NX, z = Math.floor(c / NX), y = 0;
      if (m && q0 > 0) { const l = m.axis ? x : z, q = cl((q0 - .22 * rnd(l * 7 + k)) / .78), u = q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 2.4 / 2, o = m.off[l] * u; if (m.axis) z = mod(z + o + .5, NY) - .5; else x = mod(x + o + .5, NX) - .5; y = (l % 2 ? .34 : .04) * Math.sin(Math.PI * q); }
      if (i === HOLE) { hx = x - NX / 2 + .5; hz = z - NY / 2 + .5; continue; }
      set(i, x - NX / 2 + .5, y, z - NY / 2 + .5);
    }
    if (k) kick = Math.min(.5, .15 + k * .02) * Math.exp(-(s - BULK[k - 1]) * 1.9) * (s < T.CLOSE ? 1 : 0);
    if (s > T.LAST) { // 完成の波紋: 十字架から外へ牌が持ち上がる
      const r = (s - T.GLOW) * 9.5; if (r > 0 && r < 130) for (let i = 0; i < N; i++) { const dd = Math.hypot(X(i) - hx, Z(i) - hz), a = Math.exp(-(((dd - r) / 3.2) ** 2)); set(i, X(i), 1.5 * a, Z(i)); }
    }
  } else {
    const st = B.start; for (let i = 0; i < N; i++) { const u = io5((s - T.OUT - 2.2 * rnd(i)) / 6.4), a = Math.sin(Math.PI * u), c = st[i]; set(i, lerp(X(i), X(c), u) + a * 5 * (rnd(i + 5) - .5), a * (4 + 11 * rnd(i + 9)), lerp(Z(i), Z(c), u) + a * 5 * (rnd(i + 6) - .5), (rnd(i + 1) > .6 ? 1 : 0) * Math.PI * 2 * u, 0); }
    hx = X(B.startHole); hz = Z(B.startHole);
  }
  // 最後の1枚
  if (s < 101.5) set(HOLE, 0, -9, 0, 0, 0, 0);
  else if (s < T.LAST) { const a = cl((s - 101.5) / 2), f = cl((s - 106.3) / (T.LAST - 106.3)); set(HOLE, hx, lerp(5.5 - 2.9 * io(a) + .12 * Math.sin(s * 1.6), 0, f ** 3), hz, (1 - io(a)) * 3 + .1 * Math.sin(s * 1.1) * (1 - f), (1 - io(a)) * 2.5 + .18 * Math.sin(s * .8) * (1 - f)); }
  else if (s < T.GLOW) set(HOLE, hx, 0, hz);
  if (s >= T.OUT) { const u = cl((s - T.OUT) / 5); set(HOLE, X(HOLE), 22 * u * u, Z(HOLE), u * 6, u * 4, 1 - u); }
  M.instanceMatrix.needsUpdate = true;
  holeGlow.position.x = hx; holeGlow.position.z = hz; holeGlow.visible = s < T.LAST || s > T.OUT + 5; const pulse = .75 + .25 * Math.cos(s * Math.PI / 2); holeGlow.material.color.setRGB(1 * pulse, .62 * pulse, .16 * pulse);
  U.uR.value = s < T.GLOW ? 0 : s < T.OUT ? (s - T.GLOW) * 9.5 : Math.max(0, 120 * (1 - (s - T.OUT) / 5)); whole.visible = s >= T.GLOW && s < T.OUT;
  // ---- カメラ ----
  const FULL = 213, NEAR = 26, h0x = X(B.startHole), h0z = Z(B.startHole), fx = X(HOLE), fz = Z(HOLE);
  let z = 0, cx = 0, cz = 0; // z: 0=引き 1=寄り
  if (s < 60) { z = 1 - io5((s - 13) / 17); cx = h0x; cz = h0z; } else if (s < T.OUT) { z = io5((s - 98.6) / 4.6) * (1 - io5((s - 109.6) / 8.5)); cx = fx; cz = fz; } else { z = io5((s - T.OUT - 1) / 8.6); cx = h0x; cz = h0z; }
  const push = s > 30 && s < 99 ? .06 * io((s - 34) / 60) : s > 118 && s < T.OUT ? .05 * io((s - 112) / 20) : s >= T.OUT ? .05 : 0;
  const d = Math.exp(lerp(Math.log(FULL * (1 - push)), Math.log(NEAR), z)) * (1 - kick * .035), foc = cl(z * 1.0) ** .55, flat = io((s - 110) / 8) * (1 - io((s - T.OUT) / 6)), tilt = lerp(.05 * (1 - flat), .62, z ** 2) + (s > 30 && s < 98 ? .05 * Math.sin((s - 30) / 68 * Math.PI) : 0), roll = (s > 24 && s < 98 ? .035 * Math.sin((s - 24) / 74 * Math.PI * 2) : 0) + (z > 0 ? z * .1 : 0);
  const tx = cx * foc, tz = cz * foc, sh = kick * d * .0016 * Math.sin(s * 9); cam.position.set(tx + Math.sin(roll) * d * .16 + sh, d * Math.cos(tilt), tz + d * Math.sin(tilt)); cam.up.set(Math.sin(roll * .35), 0, -1).normalize(); if (tilt > .02) cam.up.set(Math.sin(roll * .35), Math.sin(tilt), -Math.cos(tilt)); cam.lookAt(tx + sh, 0, tz);
  const v = Math.min(56, d * .26 + 6); sun.target.position.set(tx, 0, tz); sun.position.set(tx - 50, 110, tz + 24); Object.assign(sun.shadow.camera, { left: -v, right: v, top: v, bottom: -v, near: 20, far: 220 }); sun.shadow.camera.updateProjectionMatrix();
  R.render(scene, cam); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(R.domElement, 0, 0, W, H);
  // ---- 光 ----
  g.globalCompositeOperation = 'lighter';
  if (s > T.LAST - .01 && s < T.OUT) { const q = new THREE.Vector3(fx, 0, fz).project(cam), px = (q.x + 1) * W / 2, py = (1 - q.y) * H / 2, a = Math.exp(-(s - T.LAST) * .55), rr = 260 + (s - T.LAST) * 130, gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(255,246,220,${.9 * a})`); gr.addColorStop(.3, `rgba(255,220,150,${.35 * a})`); gr.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; const vg = g.createRadialGradient(W / 2, H / 2, H * .34, W / 2, H / 2, H * .64); vg.addColorStop(0, '#fff'); vg.addColorStop(1, whole.visible ? '#d8d4de' : '#b9b3c4'); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
};
window.post = (t, f) => { window.frame(t); return new Promise(r => out.toBlob(async b => { await fetch('/frame/' + f, { method: 'POST', body: b }); r(); }, 'image/jpeg', .95)); };
window.ready = true;
