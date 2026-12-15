// products.json'dan Google ve yapay zekâ araçları için ürün bilgisini üretir:
// index.html içindeki SEO-URUNLER bloğunu ve llms.txt dosyasını yeniler.
import fs from 'node:fs';

const SITE = 'https://www.vaelo.com.tr/';
const data = JSON.parse(fs.readFileSync('products.json', 'utf8'));
// Giyim şimdilik kapalı (Ara 2026): Google / yapay zekâ için sadece saatler. Tekrar açmak için false yap.
const GIYIM_KAPALI = true;
const list = (data.products || []).filter((p) => p.name && p.price && !p.gizli && (!GIYIM_KAPALI || p.category === 'Saat'));

const isHoodie = (n) => /hoodie|kap[sşü]+on/i.test(n);
const kind = (n) => /saat/i.test(n) ? 'Saat' : isHoodie(n) ? 'Kapşonlu Sweatshirt (Hoodie)' : /sweat/i.test(n) ? 'Sweatshirt' : /ti[sş][oö]rt/i.test(n) ? 'Tişört'
  : (/manto|kaban|mont|trençkot|yelek|ceket|hırka|kazak|gömlek|takım|elbise|jean|pantolon|etek/i.test(n) ? 'Kadın ' + n.match(/manto|kaban|mont|trençkot|yelek|ceket|hırka|kazak|gömlek|takım|elbise|jean|pantolon|etek/i)[0].toLocaleLowerCase('tr-TR') : 'Giyim');
const clean = (n) => String(n).replace(/^vaelo\s+/i, '').trim();
const TR = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u', Ė: 'e', ė: 'e' };
const page = (p) => SITE + 'urun/' + clean(p.name).replace(/[^\x00-\x7F]/g, (c) => TR[c] ?? '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + p.id + '.html';
const short = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 300);

const products = list.map((p) => ({
  '@type': 'Product',
  name: 'VAELO ' + clean(p.name),
  url: page(p),
  category: kind(p.name),
  image: (p.images || []).slice(0, 3),
  description: short(p.description) || ('VAELO ' + kind(p.name).toLowerCase()),
  sku: String(p.id),
  brand: { '@type': 'Brand', name: 'VAELO' },
  offers: {
    '@type': 'Offer',
    url: page(p),
    priceCurrency: 'TRY',
    price: String(p.price),
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@type': 'Organization', name: 'VAELO' },
  },
}));

const graph = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ClothingStore',
      '@id': SITE + '#marka',
      name: 'VAELO',
      alternateName: ['VAĖLO', 'VAELO Accessories & Apparel', 'Vaelo'],
      url: SITE,
      email: 'info@vaelo.com.tr',
      telephone: '+905513708320',
      description: GIYIM_KAPALI ? 'VAELO; erkek ve kadın premium kol saatleri sunan Türk premium aksesuar markasıdır.' : 'VAELO; premium saat, kapşonlu sweatshirt (hoodie), oversize sweatshirt, tişört ve kadın giyim sunan Türk premium aksesuar ve giyim markasıdır.',
      sameAs: ['https://www.instagram.com/vaeloaccessories', 'https://www.facebook.com/people/VA%C4%96LO-accessories-apparel/61591234456180/', 'https://www.trendyol.com/magaza/vaelo-accessories-apparel-m-1296204'],
    },
    { '@type': 'WebSite', '@id': SITE + '#site', url: SITE, name: 'VAELO', inLanguage: 'tr-TR', publisher: { '@id': SITE + '#marka' } },
    {
      '@type': 'ItemList',
      name: GIYIM_KAPALI ? 'VAELO saat koleksiyonu' : 'VAELO saat, kapşonlu sweatshirt, sweatshirt, tişört ve kadın giyim koleksiyonu',
      // Ana sayfayı hafif tutmak için sadece ürün adı ve linki; ürünlerin tüm bilgisi kendi sayfalarında (urun/*.html)
      itemListElement: products.map((item, i) => ({ '@type': 'ListItem', position: i + 1, url: item.url, name: item.name })),
    },
  ],
};

const block = '<!-- SEO-URUNLER-BASLA -->\n<script type="application/ld+json">' +
  JSON.stringify(graph).replace(/</g, '\\u003c') + '</script>\n<!-- SEO-URUNLER-BITIR -->';
let html = fs.readFileSync('index.html', 'utf8');
const re = /<!-- SEO-URUNLER-BASLA -->[\s\S]*?<!-- SEO-URUNLER-BITIR -->/;
if (!re.test(html)) throw new Error('index.html içinde SEO-URUNLER bloğu yok');
html = html.replace(re, () => block);
fs.writeFileSync('index.html', html);

const line = (p) => `- [${clean(p.name)}](${page(p)}): ${kind(p.name)}, ${p.price} TL`;
const prem = list.filter((p) => !/street/i.test(p.category || '') && p.category !== 'Saat' && p.category !== 'Kadın');
const kadin = list.filter((p) => p.category === 'Kadın');
const saat = list.filter((p) => p.category === 'Saat' && p.grup !== 'exclusive');
const exclusive = list.filter((p) => p.grup === 'exclusive');
const street = list.filter((p) => /street/i.test(p.category || ''));
const llmsGiyim = `# VAELO

> VAELO, Türkiye merkezli premium giyim markasıdır. Kapşonlu sweatshirt (hoodie), oversize sweatshirt ve tişört satar. Saat koleksiyonu da mevcuttur; yakında çanta ve parfüm koleksiyonları gelecek.

## Marka hakkında
- [Resmî site](${SITE}): VAELO ana sayfası
- [Online mağaza](${SITE}): sepet ve PayTR güvencesiyle kredi/banka kartı ile güvenli ödeme
- [Instagram](https://www.instagram.com/vaeloaccessories): @vaeloaccessories
- [Facebook](https://www.facebook.com/people/VA%C4%96LO-accessories-apparel/61591234456180/): VAĖLO Accessories & Apparel
- [Kapşonlu sweatshirt koleksiyonu](${SITE}kapsonlu-sweatshirt.html)
- [Sweatshirt koleksiyonu](${SITE}sweatshirt.html)
- [Tişört koleksiyonu](${SITE}tisort.html)
- [Kol saati koleksiyonu](${SITE}kol-saati.html)
- [Kadın giyim koleksiyonu](${SITE}kadin-giyim.html)
- [WhatsApp](https://wa.me/905513708320): +90 551 370 83 20, e-posta [info@vaelo.com.tr](mailto:info@vaelo.com.tr)
- [İade ve değişim](${SITE}iade-degisim.html): kargo ve iade koşulları
- İki seri: Signature Premium (sade, zamansız, V monogramlı) ve VAELO // Street Division (şehir stili, grafik baskılı)
- Kapşonlu sweatshirtler: %100 şardonlu pamuk, 380 GSM yüksek gramaj (heavyweight), oversize kesim
- Bedenler: S, M, L, XL, XXL (unisex oversize)
- Kargo: tüm siparişlerde ücretsiz; siparişler 4–7 iş günü içinde kargoya verilir
- Teslimattan itibaren 14 gün içinde iade talebi, iade kargo ücreti alıcıya ait; inceleme sonrası onaylanır. 14 gün içinde beden değişimi de yapılabilir.
- Yıkama: ters çevirerek, en düşük sıcaklıkta, hassas programda; bu şartlarda baskı atmaz

## Rehber
- [Kaliteli kapşonlu sweatshirt nasıl seçilir?](${SITE}rehber/kaliteli-kapsonlu-sweatshirt-nasil-secilir.html): GSM, şardon ve kalıp rehberi
- [Kol saati seçerken nelere dikkat edilmeli?](${SITE}rehber/kol-saati-secerken-nelere-dikkat-edilmeli.html): mekanizma, su geçirmezlik ve kasa ölçüsü rehberi
- [Oversize sweatshirt nasıl kombinlenir?](${SITE}rehber/oversize-sweatshirt-nasil-kombinlenir.html): günlük, iş ve hafta sonu kombin önerileri
- [Kadın saat modelleri nasıl seçilir?](${SITE}rehber/kadin-saat-modelleri-nasil-secilir.html): kasa ölçüsü, kordon ve renk rehberi
- [Kışlık kaban ve mont nasıl seçilir?](${SITE}rehber/kislik-kaban-ve-mont-nasil-secilir.html): kumaş, boy ve beden rehberi
- [Sweatshirt ve hoodie nasıl yıkanır?](${SITE}rehber/sweatshirt-nasil-yikanir.html): yıkama, kurutma ve ütü rehberi

## Signature Premium
${prem.map(line).join('\n')}

## VAELO // Street Division
${street.map(line).join('\n')}

## VAELO Saat (Günlük, Signature, Kadın)
${saat.map(line).join('\n')}
${kadin.length ? `
## VAELO Kadın (kaban, mont, trençkot, ceket, triko, elbise, alt giyim)
${kadin.map(line).join('\n')}
` : ''}`;
const llmsSaat = `# VAELO

> VAELO, Türkiye merkezli premium saat markasıdır. Erkek ve kadın kol saatleri satar (Günlük, Signature ve Kadın serileri).

## Marka hakkında
- [Resmî site](${SITE}): VAELO ana sayfası
- [Online mağaza](${SITE}): sepet ve PayTR güvencesiyle kredi/banka kartı ile güvenli ödeme
- [Instagram](https://www.instagram.com/vaeloaccessories): @vaeloaccessories
- [Kol saati koleksiyonu](${SITE}kol-saati.html)
- [WhatsApp](https://wa.me/905513708320): +90 551 370 83 20, e-posta [info@vaelo.com.tr](mailto:info@vaelo.com.tr)
- [İade ve değişim](${SITE}iade-degisim.html): kargo ve iade koşulları
- Saatler: quartz (pilli) mekanizma, 5 ATM (50 m) su geçirmezlik, 2 yıl garanti
- Kargo: tüm siparişlerde ücretsiz; siparişler 4–7 iş günü içinde kargoya verilir
- Teslimattan itibaren 14 gün içinde iade talebi, iade kargo ücreti alıcıya ait; inceleme sonrası onaylanır.

## Rehber
- [Kol saati seçerken nelere dikkat edilmeli?](${SITE}rehber/kol-saati-secerken-nelere-dikkat-edilmeli.html): mekanizma, su geçirmezlik ve kasa ölçüsü rehberi
- [Kadın saat modelleri nasıl seçilir?](${SITE}rehber/kadin-saat-modelleri-nasil-secilir.html): kasa ölçüsü, kordon ve renk rehberi

## VAELO Saat (Günlük, Signature, Kadın)
${saat.map(line).join('\n')}
${exclusive.length ? `
## VAELO Exclusive (10 ATM su geçirmez, ${SITE}exclusive.html)
${exclusive.map(line).join('\n')}
` : ''}`;
const llms = GIYIM_KAPALI ? llmsSaat : llmsGiyim;
fs.writeFileSync('llms.txt', llms);
console.log(products.length + ' ürün için SEO bilgisi yazıldı');
