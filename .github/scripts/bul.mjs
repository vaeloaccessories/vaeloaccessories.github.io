// "Fotoğrafla bul" dizinini üretir. Exclusive'e saat eklenince çalıştır: npm i --no-save playwright && node .github/scripts/bul.mjs
// shortcut: elle çalışır, yeni saatler sık eklenirse urunler.yml'ye bağlanmalı
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright';
const saat = JSON.parse(fs.readFileSync('products.json')).products.filter((p) => p.grup === 'exclusive' && !p.gizli).map((p) => p.id);
const T = { js: 'text/javascript', wasm: 'application/wasm', html: 'text/html', webp: 'image/webp' };
const sv = http.createServer((q, r) => { const f = '.' + decodeURIComponent(q.url.split('?')[0]); if (f === './') { r.setHeader('content-type', 'text/html'); return r.end('<script src="/assets/bul/ort.wasm.min.js"></script><script src="/assets/bul/bul.js"></script>'); } if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await chromium.launch(), s = await b.newPage(); await s.goto(`http://localhost:${sv.address().port}/`);
// görünüşler: koldaki fotoğraf, yakın çekim (iki ölçek), stüdyo
const G = [['', '-1', .55, .46, .7], ['', '-2', .5, .5, 1], ['', '-2', .5, .5, 1.3], ['studyo/', '', .52, .5, .55]];
const P = [];
for (const id of saat) P.push(Buffer.from(await s.evaluate(async ([id, G]) => {
  const o = []; for (const [k, e, x, y, z] of G) { const v = await vektor(kare(await resim(`/assets/exclusive/${k}${id}${e}.webp`), x, y, z)), m = Math.max(...v.map(Math.abs)); o.push(...v.map((t) => Math.round(t / m * 127))); } return o;
}, [id, G])));
fs.writeFileSync('assets/bul/dizin.bin', Buffer.concat(P)); // işaretli bayt (Int8)
fs.writeFileSync('assets/bul/dizin.json', JSON.stringify({ gorunus: G.length, saat, sayfa: saat.map((id) => fs.readdirSync('urun').find((f) => f.endsWith(`-${id}.html`)) || '') }));
await b.close(); sv.close(); console.log(saat.length, 'saat');
