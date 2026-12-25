// node render.mjs <ep> [--still 0,6.2,11.3] [--sheet] [--workers 4]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
import { FPS, END } from './timeline.mjs'; import { renderAudio } from './audio.mjs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'playwright')); }
const dir = import.meta.dirname, [ep, ...a] = process.argv.slice(2), opt = n => { const i = a.indexOf(n); return i < 0 ? null : a[i + 1] ?? true; };
const out = path.join(dir, 'out'), fr = path.join(out, ep); fs.mkdirSync(fr, { recursive: true });
const html = `<!doctype html><meta charset=utf8><link rel=stylesheet href="/node_modules/@fontsource/dela-gothic-one/400.css"><link rel=stylesheet href="/node_modules/@fontsource/yuji-boku/400.css"><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type=module src="/stage.js"></script>`;
const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (q.method === 'POST') { q.pipe(fs.createWriteStream(path.join(fr, path.basename(u)))).on('finish', () => s.end()); return; }
  if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end(html); }
  const f = path.join(dir, path.normalize(u)); if (!f.startsWith(dir) || !fs.existsSync(f)) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', mime[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(s);
}).listen(0, '127.0.0.1'); await new Promise(r => srv.on('listening', r));
const br = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async () => { const p = await br.newPage(); p.on('pageerror', e => console.error('page:', e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text())); await p.goto(`http://127.0.0.1:${srv.address().port}/?ep=${ep}`); await p.waitForFunction('window.ready', null, { timeout: 60000 }); return p; };
if (a.includes('--sheet')) { const p = await open(); fs.writeFileSync(path.join(out, `${ep}-sheet.png`), Buffer.from((await p.evaluate('sheet()')).split(',')[1], 'base64')); }
else if (opt('--still')) { const p = await open(), ts = opt('--still').split(','); for (const t of ts) { const s = Date.now(); await p.evaluate(([t, f]) => post(t, f), [+t, `s_${t}.jpg`]); console.log(t, Date.now() - s, 'ms'); } }
else {
  for (const f of fs.readdirSync(fr)) if (/^\d{5}\.jpg$/.test(f)) fs.unlinkSync(path.join(fr, f));
  const N = Math.round(END * FPS); let i = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: +(opt('--workers') ?? 4) }, async () => { const p = await open(); while (i < N) { const n = i++; await p.evaluate(([t, f]) => post(t, f), [n / FPS, String(n).padStart(5, '0') + '.jpg']); if (n % 100 === 0) console.log(n, '/', N, ((Date.now() - t0) / 1000 | 0) + 's'); } }));
  renderAudio(path.join(out, `${ep}.wav`));
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', FPS, '-i', path.join(fr, '%05d.jpg'), '-i', path.join(out, `${ep}.wav`), '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', path.join(out, `${ep}.mp4`)].map(String), { stdio: 'inherit' }); if (r.status) process.exitCode = 1; else console.log('done', path.join(out, `${ep}.mp4`));
}
await br.close(); srv.close();
