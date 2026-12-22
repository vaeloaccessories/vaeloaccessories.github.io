// Elle yazılmış sayfalara (sözleşmeler, bayi, ödeme sonucu, rehber) temanın üst/alt kısmını ve CSS'ini koyar.
// Üst/alt kısım değişirse tekrar çalıştır: node .github/scripts/giydir.mjs
import fs from 'node:fs';
import { UST, ALT, CSS } from './tema.mjs';
const D = ['404', 'bayi', 'gizlilik-politikasi', 'hesap-islem', 'iade-degisim', 'kampanya-sartlari', 'kvkk-aydinlatma-metni', 'mesafeli-satis-sozlesmesi', 'odeme-basarili', 'odeme-hata', 'on-bilgilendirme-formu', 'yorum', ...fs.readdirSync('rehber').filter((f) => f.endsWith('.html')).map((f) => 'rehber/' + f.slice(0, -5))];
for (const f of D) {
  let h = fs.readFileSync(f + '.html', 'utf8');
  if (!/<header[\s>]/.test(h) || !/<\/head>/.test(h)) { console.log('atlandı', f); continue; }
  const ust = /<!-- TEMA-UST -->[\s\S]*?<!-- \/TEMA-UST -->/, alt = /<!-- TEMA-ALT -->[\s\S]*?<!-- \/TEMA-ALT -->/;
  h = ust.test(h) ? h.replace(ust, () => UST) : h.replace(/<header[\s>][\s\S]*?<\/header>/, () => UST);
  h = alt.test(h) ? h.replace(alt, () => ALT) : /<footer[\s>][\s\S]*?<\/footer>/.test(h) ? h.replace(/<footer[\s>][\s\S]*?<\/footer>/, () => ALT) : h.replace('</body>', () => ALT + '\n</body>');
  h = h.replace(/<link rel="stylesheet" href="\/assets\/tema\/tema\.css[^>]*>\n?/g, '').replace('</head>', () => CSS + '\n</head>');
  h = h.replace(/<link[^>]*fonts\.g(oogleapis|static)\.com[^>]*>\n?/g, '');
  if (!/<body class="eski"/.test(h)) h = h.replace(/<body[^>]*>/, '<body class="eski">');
  if (!h.includes('sepet.js')) h = h.replace('</body>', '<script src="/assets/sepet.js?v=19" defer></script>\n</body>');
  if (h.includes('uye.js')) h = h.replace(/uye\.js\?v=\d+/g, 'uye.js?v=4'); else h = h.replace('</body>', '<script type="module" src="/assets/uye.js?v=4"></script>\n</body>');
  fs.writeFileSync(f + '.html', h); console.log('tamam', f);
}
