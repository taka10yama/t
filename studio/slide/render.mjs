// node render.mjs [--ep giza] [--still 0,12] [--audio] [--lang none,en_gemini] [--from 秒] [--workers 4]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'playwright')); }
const dir = import.meta.dirname, a = process.argv.slice(2), opt = n => { const i = a.indexOf(n); return i < 0 ? null : a[i + 1] ?? true; }, ep = opt('--ep') ?? 'sagrada', src = ep === 'sagrada' ? '.' : './' + ep; // 1本目は直下、2本目以降は同名のフォルダ
const { FPS, END } = await import(src + '/timeline.mjs');
const out = path.join(dir, 'out'), fr = path.join(out, ep); fs.mkdirSync(fr, { recursive: true });
const html = `<!doctype html><meta charset=utf8><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type=module src="${src.slice(1)}/stage.js"></script>`;
const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
// 映像を1回だけ圧縮し、声なし・各言語の音を付け替える
const mux = async () => { const { renderAudio } = await import(src + '/audio.mjs');
  const ff = (...x) => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...x].map(String), { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg'); }, pic = path.join(out, `${ep}_picture.mp4`), newest = fs.readdirSync(fr).filter(f => /^\d{5}/.test(f)).reduce((m, f) => Math.max(m, fs.statSync(path.join(fr, f)).mtimeMs), 0);
  if (!fs.existsSync(pic) || fs.statSync(pic).mtimeMs < newest) ff('-framerate', FPS, '-i', path.join(fr, '%05d.jpg'), '-c:v', 'libx264', '-crf', '20', '-maxrate', '28M', '-bufsize', '56M', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-color_range', 'tv', pic);
  for (const lang of (opt('--lang') ?? (ep === 'sagrada' ? 'none,ja_gemini,en_gemini' : `none,en_${ep}`)).split(',')) {
    const none = lang === 'none', name = none ? ep : `${ep}_${lang}`; if (!none && !fs.existsSync(path.join(dir, 'voice', `${lang}_0.wav`))) { console.log(lang, '声がないので省略'); continue; }
    const w = path.join(out, `${name}.wav`), v = path.join(out, `${name}.mp4`); renderAudio(w, none ? null : lang); ff('-i', pic, '-i', w, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', v); console.log('done', v);
  } };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (q.method === 'POST') { q.pipe(fs.createWriteStream(path.join(fr, path.basename(u)))).on('finish', () => s.end()); return; }
  if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end(html); }
  const f = path.join(dir, path.normalize(u)); if (!f.startsWith(dir) || !fs.existsSync(f)) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', mime[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(s);
}).listen(0, '127.0.0.1'); await new Promise(r => srv.on('listening', r));
const brs = [], launch = async () => { const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); brs.push(b); return b; }; // 描画は1ブラウザ1コアなので、並列ぶんだけブラウザを開く
const open = async () => { const p = await (await launch()).newPage(); p.on('pageerror', e => console.error('page:', e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text())); await p.goto(`http://127.0.0.1:${srv.address().port}/?ep=${ep}`); await p.waitForFunction('window.ready', null, { timeout: 60000 }); return p; };
if (opt('--audio')) await mux();
else if (opt('--still')) { const p = await open(), ts = opt('--still').split(','); for (const t of ts) { const s = Date.now(); await p.evaluate(([t, f]) => post(t, f), [+t, `s_${t}.jpg`]); console.log(t, Date.now() - s, 'ms'); } }
else {
  const from = Math.round(+(opt('--from') ?? 0) * FPS);
  for (const f of fs.readdirSync(fr)) if (/^\d{5}\.jpg$/.test(f) && parseInt(f) >= from) fs.unlinkSync(path.join(fr, f));
  const N = Math.round(END * FPS); let i = from; const t0 = Date.now();
  await Promise.all(Array.from({ length: +(opt('--workers') ?? 4) }, async () => { const p = await open(); while (i < N) { const n = i++; await p.evaluate(([t, f]) => post(t, f), [n / FPS, String(n).padStart(5, '0') + '.jpg']); if (n % 100 === 0) console.log(n, '/', N, ((Date.now() - t0) / 1000 | 0) + 's'); } }));
  await mux();
}
await Promise.all(brs.map(b => b.close())); srv.close();
