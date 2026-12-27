// node check.mjs [giza]
// 手順どおりに動かすと本当に解けるか、1枚ずつの手が隣どうしかを確かめる
const T = await import(process.argv[2] ? `./${process.argv[2]}/timeline.mjs` : './timeline.mjs'), B = T.build(); let p = B.start.slice(), ok = true;
for (const s of B.singles) { const d = Math.abs(s.from % T.NX - s.to % T.NX) + Math.abs((s.from / T.NX | 0) - (s.to / T.NX | 0)); if (d !== 1 || p[B.HOLE_ID] !== s.to || p[s.id] !== s.from) ok = false; p[s.id] = s.to; p[B.HOLE_ID] = s.from; }
for (const m of B.moves) p = p.map(c => T.applyMove(m, c));
ok &&= p.every((c, i) => c === i); const h = B.startHole; console.log(ok ? 'OK: 解ける' : 'NG', '| start hole', h % T.NX, h / T.NX | 0); process.exitCode = ok ? 0 : 1;
