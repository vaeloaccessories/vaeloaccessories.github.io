// VAELO teması (22 Ara 2026): ortak üst/alt kısım, ana sayfa, liste ve saat sayfaları.
// pages.mjs çağırır. Stüdyo fotoğrafı eklemek için: assets/exclusive/studyo/<ürün no>.webp
import fs from 'node:fs';

const SITE = 'https://www.vaelo.com.tr/', V = '3';
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tl = (n) => Number(n).toLocaleString('tr-TR') + ' TL';
const low = (s) => String(s || '').toLocaleLowerCase('tr-TR');
const ad = (p) => String(p.name).replace(/^vaelo\s+/i, '').replace(/\s+saat$/i, '').trim();
const aile = (p) => ad(p).split(' ')[0];
const studyo = (p) => fs.existsSync(`assets/exclusive/studyo/${p.id}.webp`) ? `/assets/exclusive/studyo/${p.id}.webp` : '';
const yerel = (u) => String(u).replace(SITE, '/');
const gorsel = (p) => { const s = studyo(p), i = (p.images || []).map(yerel); return s ? [s, i[1] || i[0], i[0]] : p.grup === 'exclusive' ? [i[1] || i[0], i[0], ...i.slice(2)] : i; };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

export const RN = { siyah: ['Siyah', '#17171a'], gumus: ['Gümüş', '#b9bfc6'], beyaz: ['Beyaz', '#fff'], mavi: ['Mavi', '#27407c'], yesil: ['Yeşil', '#2c5a43'], bordo: ['Bordo', '#7a1d2b'], pembe: ['Pembe ve mor', '#d79db4'], turkuaz: ['Turkuaz', '#6cc4c0'], sampanya: ['Şampanya', '#d6c391'], kahve: ['Kahve', '#5b3a29'], turuncu: ['Turuncu ve sarı', '#dc7a35'], desenli: ['Desenli', 'conic-gradient(#e0563f,#f0c33c,#4aa56a,#3d6fd0,#a04cc0,#e0563f)'] };
export const KS = { yuvarlak: ['Yuvarlak'], kare: ['Kare'], oval: ['Oval'], sekizgen: ['Sekizgen'], damla: ['Damla ve fıçı'] };
export const KD = { metal: ['Metal bileklik'], bilezik: ['Bilezik tipi'], silikon: ['Silikon'], deri: ['Deri görünümlü'], aski: ['Askılı'] };
const RK = [['desenli', ['graffiti', 'karikatür', 'televizyon', 'gece', 'astronot', 'dalga', 'bisküvi', 'el yazısı']], ['bordo', ['bordo', 'kırmızı kadran']], ['yesil', ['yeşil', 'haki']], ['turkuaz', ['turkuaz', 'mint']], ['mavi', ['lacivert', 'mavi']], ['pembe', ['pembe', 'lila', 'mor']], ['turuncu', ['turuncu', 'sarı']], ['kahve', ['kahve']], ['siyah', ['siyah']], ['sampanya', ['şampanya']], ['beyaz', ['beyaz']], ['gumus', ['gümüş', 'gri']]];
const var_ = (o, L) => L.some((x) => o.includes(x));
function sinif(p) {
  const [k = '', d = '', s = ''] = (p.ozellik || []).map(low), n = low(p.name);
  const rn = (RK.find(([, L]) => var_(d, L)) || [n.includes('bordo') ? 'bordo' : var_(n, ['siyah', 'gold']) ? 'siyah' : 'gumus'])[0];
  const ks = var_(k, ['damla', 'fıçı', 'akışkan']) ? 'damla' : var_(k, ['sekizgen', 'zümrüt', 'çok köşeli', 'köşeleri kesik']) ? 'sekizgen'
    : var_(k, ['kare', 'dikdörtgen', 'köşeli', 'köşeleri yumuşatılmış', 'biri büyük']) ? 'kare' : k.startsWith('oval hatlı') ? 'yuvarlak' : k.includes('oval') ? 'oval' : 'yuvarlak';
  const kd = s.includes('askı') ? 'aski' : var_(s, ['silikon', 'aynı renk']) ? 'silikon' : var_(s, ['deri', 'siyah kordon']) ? 'deri' : var_(s, ['bilezi', 'kola dolanan']) ? 'bilezik' : 'metal';
  return { rn, ks, kd };
}

const SSS = [['Siparişim ne zaman gelir?', 'Teslimat süresi 4–7 iş günüdür. Gönderim Aras Kargo ile yapılır ve tüm siparişlerde kargo ücretsizdir.'], ['Kargom nerede?', 'Üyeyseniz siparişinizi hesabınızdan takip edebilirsiniz. Üye olmadan sipariş verdiyseniz sipariş numaranızla bize ulaşın, durumunu iletelim.'], ['İade koşulları neler?', 'Ürünü teslim aldığınız tarihten itibaren 14 gün içinde gerekçe göstermeden iade edebilirsiniz. Talebinizi bize iletin, ürünü 10 gün içinde geri gönderin. İade kargo ücreti alıcıya aittir. Olağan kullanım dışında oluşan çizik ve yıpranma iade tutarından düşülebilir.'], ['İade ödemem ne zaman yapılır?', 'Ürün bize ulaştıktan sonra ödemeniz en geç 14 gün içinde kartınıza iade edilir.'], ['Ürün hasarlı veya yanlış gelirse ne yapmalıyım?', 'Fotoğrafını bize gönderin. Ücretsiz onarım, yenisiyle değişim, bedel indirimi veya bedel iadesi seçeneklerinden birini kullanabilirsiniz. Bu durumda kargo ücreti VAĖLO’ya aittir.'], ['Exclusive serisi nedir?', 'VAĖLO’nun kadran, kasa ve kordon seçimiyle öne çıkan saat serisidir. Kadın, Erkek ve Özel Tasarım olarak üç bölüme ayrılır.'], ['Saatler su geçirir mi?', 'Exclusive serisindeki tüm saatler 10 ATM (100 metre) su geçirmezdir.'], ['Mekanizması nedir?', 'Pilli (quartz) mekanizma kullanılır.'], ['Garanti var mı?', 'Her saat 2 yıl garantilidir. Arıza durumunda bize ulaşmanız yeterlidir.'], ['Nasıl sipariş verebilirim?', 'Saatin sayfasında “Sepete Ekle”ye basın, sepetten ödemeye geçin. Ödeme PayTR güvencesiyle, 256-bit SSL ile alınır.'], ['Hediye paketi var mı?', 'Var. Ödeme adımında özel kutu ve paketleme seçeneğini işaretleyebilirsiniz.']];

const OK = '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>', AS = '<svg viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg>';
const IK = { kargo: '<svg viewBox="0 0 24 24"><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>', iade: '<svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 1 1-1 5M4 4v5h5"/></svg>', garanti: '<svg viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>', kart: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14"/><path d="M3 10h18"/></svg>' };
const B = { kadin: ['/kadin-saatleri.html', 'Kadın saatleri', 'Kadın'], erkek: ['/erkek-saatleri.html', 'Erkek saatleri', 'Erkek'], ozel: ['/ozel-tasarim.html', 'Özel Tasarım', 'Özel Tasarım'], cift: ['/cift-saatleri.html', 'Çift saatleri', 'Çift saatleri'], tumu: ['/kol-saati.html', 'Tüm saatler', 'Tüm saatler'] };
const ML = { kadin: ['Cleo', 'Prisma', 'Sofia', 'Diva', 'Perla', 'Lara'], erkek: ['Regent', 'Poseidon', 'Bosfor', 'Tempo', 'Marmara', 'Apex'], ozel: ['Graffiti', 'Unity', 'Late', 'Charm'] };
const WA = 'https://wa.me/905513708320';
const FACEBOOK = 'https://www.facebook.com/people/VA%C4%96LO-accessories-apparel/61591234456180/', TRENDYOL = 'https://www.trendyol.com/magaza/vaelo-accessories-apparel-m-1296204';

const mega = (g) => `<div class="mg"><div><h3>Modeller</h3>${ML[g].map((a) => `<a href="${B[g][0]}?model=${a}">${a}</a>`).join('')}</div><div><h3>Kasa</h3>${Object.keys(KS).map((k) => `<a href="${B[g][0]}?kasa=${k}">${KS[k][0]}</a>`).join('')}</div><div><h3>Kordon</h3>${Object.keys(KD).filter((k) => k !== 'aski' || g === 'ozel').map((k) => `<a href="${B[g][0]}?kordon=${k}">${KD[k][0]}</a>`).join('')}<a href="${B[g][0]}"><b>Tümünü gör</b></a></div></div>`;
export const UST = `<!-- TEMA-UST -->
<div class="sr1"><span>${IK.kargo}Tüm siparişlerde ücretsiz kargo</span><span>${IK.iade}14 gün iade hakkı</span><span>${IK.garanti}2 yıl garanti</span></div>
<header id="ust"><div class="h1r"><div><button type="button" class="ik ham" data-ac="menu" aria-label="Menüyü aç"><svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button><button type="button" class="ik" data-ac="ara" aria-label="Ara"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></svg></button></div>
<a class="lg" href="/" aria-label="VAELO ana sayfa"><img src="/assets/tema/logo.png" alt="VAELO" height="27"></a>
<div><a class="ik uye" href="#hesap" aria-label="Hesabım"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3-7 8-7s8 3 8 7"/></svg></a><a class="ik" href="#sepet" aria-label="Sepetim"><svg viewBox="0 0 24 24"><path d="M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2"/></svg><b id="sn" hidden></b></a></div></div>
<nav class="anm" id="anm" aria-label="Ana menü">${['kadin', 'erkek', 'ozel'].map((g) => `<div><a href="${B[g][0]}">${B[g][2]}${AS}</a>${mega(g)}</div>`).join('')}<div><a href="${B.cift[0]}">Çift saatleri</a></div><div><a href="${B.tumu[0]}">Tüm saatler</a></div><div><a href="/bayi.html">Bayimiz Olun</a></div></nav></header>
<template id="menu-ic"><div class="mn">${['kadin', 'erkek', 'ozel'].map((g) => `<details><summary>${B[g][2]}</summary><a href="${B[g][0]}">Tümü</a>${ML[g].map((a) => `<a href="${B[g][0]}?model=${a}">${a}</a>`).join('')}</details>`).join('')}<a href="${B.cift[0]}">Çift saatleri</a><a href="${B.tumu[0]}">Tüm saatler</a><a href="/bayi.html">Bayimiz Olun</a><div class="al3"><a href="#hesap">Giriş / Üye Ol</a><a href="/iletisim.html#siparis">Sipariş takibi</a><a href="/hikaye.html">Hikâyemiz</a><a href="/sss.html">Sık sorulan sorular</a><a href="/iletisim.html">İletişim</a><a href="#sepet">Sepetim</a></div></div></template>
<!-- /TEMA-UST -->`;
export const ALT = `<!-- TEMA-ALT -->
<footer><div class="kl"><div><img src="/assets/tema/logo.png" alt="VAELO"><p class="kucuk gri" style="margin-top:14px">Ecevit Yıldırım (VAELO)<br>İlkyerleşim Mah. Sularkent Sitesi 2/11<br>Yenimahalle / Ankara<br>Ostim V.D. 9550250842</p></div>
<details open><summary>Saatler</summary>${Object.values(B).map((b) => `<a href="${b[0]}">${b[2]}</a>`).join('')}</details>
<details open><summary>Müşteri hizmetleri</summary><a href="/iletisim.html#siparis">Sipariş ve kargo takibi</a><a href="/iade-degisim.html">İade politikası</a><a href="/sss.html">Sık sorulan sorular</a><a href="/iletisim.html">Bize ulaşın</a><a href="mailto:info@vaelo.com.tr?subject=%C5%9Eik%C3%A2yet%20ve%20%C3%B6neri">Şikâyet ve öneri</a></details>
<details open><summary>Kurumsal</summary><a href="/hikaye.html">Hikâyemiz</a><a href="/bayi.html">Bayimiz Olun</a><a href="https://www.instagram.com/vaeloaccessories" target="_blank" rel="noopener">Instagram</a><a href="${FACEBOOK}" target="_blank" rel="noopener">Facebook</a><a href="${TRENDYOL}" target="_blank" rel="noopener">Trendyol mağazamız</a></details>
<details open><summary>Sözleşmeler</summary><a href="/mesafeli-satis-sozlesmesi.html">Mesafeli satış sözleşmesi</a><a href="/on-bilgilendirme-formu.html">Ön bilgilendirme formu</a><a href="/kampanya-sartlari.html">Kampanya şartları</a><a href="/gizlilik-politikasi.html">Gizlilik politikası</a><a href="/kvkk-aydinlatma-metni.html">KVKK aydınlatma metni</a><a href="/#cerez-tercihi">Çerez tercihleri</a></details></div>
<div class="sn"><span>© 2026 VAĖLO. Tüm hakları saklıdır.</span><div class="kt"><span>Visa</span><span>Mastercard</span><span>Troy</span><span>PayTR, 256-bit SSL</span></div></div></footer>
<button type="button" class="as gz" data-ac="asistan" aria-label="VAELO Asistan"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg></button><div id="pk"></div>
<script>window.VAELO_SSS=${JSON.stringify(SSS)}</script>
<script src="/assets/tema/tema.js?v=${V}" defer></script>
<!-- /TEMA-ALT -->`;
export const CSS = `<link rel="stylesheet" href="/assets/tema/tema.css?v=${V}">`;

const OLCUM = (ek = '') => `<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
var y=function(){s.parentNode.insertBefore(t,s)},c=null;try{c=localStorage.getItem('vaelo-cerez')}catch(x){}
if(c==='kabul')y();else b.addEventListener('vaelo:cerez',y,{once:true})}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
try{if(localStorage.getItem('vaelo-cerez')!=='kabul')fbq('consent','revoke');}catch(e){fbq('consent','revoke');}
fbq('init', '2281581592691564');
fbq('track', 'PageView');
${ek}</script>
<!-- End Meta Pixel Code -->
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}var vcz=null;try{vcz=localStorage.getItem('vaelo-cerez')}catch(e){}var vcg=vcz==='kabul'?'granted':'denied';gtag('consent','default',{ad_storage:vcg,analytics_storage:vcg,ad_user_data:vcg,ad_personalization:vcg});</script>
<script>(function(){function y(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-KW2TETDD7C';document.head.appendChild(s)}var c=null;try{c=localStorage.getItem('vaelo-cerez')}catch(e){}if(c==='kabul')y();else document.addEventListener('vaelo:cerez',y,{once:true})})();</script>
<script>gtag('js',new Date());gtag('config','G-KW2TETDD7C');</script>`;
const UYE = `<script>(function(){function y(){var s=document.createElement('script');s.type='module';s.src='/assets/uye.js?v=4';document.body.appendChild(s)}function g(){'requestIdleCallback' in window?requestIdleCallback(y,{timeout:2500}):setTimeout(y,1200)}document.readyState==='complete'?g():addEventListener('load',g)})();</script>`;

export function kabuk({ baslik, aciklama, yol = '', kanonik = yol, bas = '', govde, son = '', gizli = false, resim = SITE + 'assets/paylasim.jpg', tur = 'website', olcum = '' }) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(baslik)}</title>
<meta name="description" content="${esc(aciklama)}">
${gizli ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${SITE}${kanonik}">
<meta property="og:type" content="${tur}">
<meta property="og:site_name" content="VAELO">
<meta property="og:locale" content="tr_TR">
<meta property="og:title" content="${esc(baslik)}">
<meta property="og:description" content="${esc(aciklama)}">
<meta property="og:url" content="${SITE}${yol}">
<meta property="og:image" content="${esc(resim)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" type="image/png" href="/yonetim/ikon-192.png">
<link rel="preload" href="/assets/tema/jost-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
${CSS}
${bas}
${OLCUM(olcum)}
</head>
<body>
${UST}
${govde}
${ALT}
${son}
<script src="/assets/sepet.js?v=19" defer></script>
<script src="/assets/cerez.js" defer></script>
${UYE}
</body>
</html>
`;
}

export function tema(tum, slug, metinHtml) {
  const E = tum.filter((p) => p.grup === 'exclusive');
  const sirali = (L) => L.map((p, i) => [p, i]).sort((a, b) => !!studyo(b[0]) - !!studyo(a[0]) || a[1] - b[1]).map((x) => x[0]);
  const url = (p) => `/urun/${slug(p)}.html`;
  const grup = { kadin: E.filter((p) => p.exc === 'kadin'), erkek: E.filter((p) => p.exc === 'erkek'), ozel: E.filter((p) => p.exc === 'ozel'), cift: E.filter((p) => /çift/i.test(p.name)), tumu: E };
  const benzer = (p) => p.grup === 'exclusive' ? E.filter((x) => aile(x) === aile(p) && x.exc === p.exc) : [p];
  const im = (u, alt = '', hemen) => `<img class="g" src="${esc(u)}" alt="${esc(alt)}" width="760" height="760"${hemen ? '' : ' loading="lazy" decoding="async"'}>`;
  const kart = (p) => { const g = gorsel(p), s = sinif(p), n = benzer(p).length; return `<a class="k" href="${url(p)}" data-rn="${s.rn}" data-ks="${s.ks}" data-kd="${s.kd}" data-ad="${esc(aile(p))}" data-f="${Number(p.price)}"><div class="r">${im(g[0], ad(p) + ' saat')}${g[1] ? im(g[1]) : ''}</div><div class="a"><span>${esc(ad(p))}</span><span class="f">${p.eskiFiyat ? `<s>${tl(p.eskiFiyat)}</s>` : ''}${tl(p.price)}</span>${p.tukendi ? '<span class="rz">Tükendi</span>' : n > 1 ? `<small>${n} seçenek</small>` : ''}</div></a>`; };
  const enaz = (L) => tl(Math.min(...L.map((p) => Number(p.price))));
  const no = (i) => E.find((p) => String(p.id) === '72' + i);
  const st = (i) => { const p = no(i); return p ? gorsel(p)[0] : ''; };
  const yaz = (f, h) => fs.writeFileSync(f, h);
  const kir = (...L) => `<nav class="kr" aria-label="Sayfa yolu"><a href="/">Ana sayfa</a> / ${L.join(' / ')}</nav>`;

  // ---- ana sayfa ----
  const slayt = (g, R, b, a, d) => `<a class="sld" href="${B[g][0]}"><div class="u${R.length < 2 ? ' bir' : ''}">${R.map((i) => `<img src="${st(i)}" alt="${esc(ad(no(i)))}">`).join('')}</div><div class="y"><h2>${b}</h2><p>${a}</p><span class="btn dolu">${d}</span></div></a>`;
  const ONE = { kadin: ['012', '109', '122', '006'], erkek: ['022', '210', '197', '211'], ozel: ['041', '047', '049', '051'] };
  const MD = [['Regent', 'erkek', '022'], ['Cleo', 'kadin', '109'], ['Poseidon', 'erkek', '211'], ['Prisma', 'kadin', '012'], ['Forum', 'erkek', '026'], ['Sofia', 'kadin', '122'], ['Bosfor', 'erkek', '197'], ['Lara', 'kadin', '006'], ['Graffiti', 'ozel', '041'], ['Pera', 'erkek', '015']].filter((x) => no(x[2]));
  yaz('index.html', kabuk({ baslik: 'VAELO | Accessories & Apparel', aciklama: 'VAELO premium erkek ve kadın kol saatleri. 10 ATM su geçirmez, 2 yıl garanti, tüm siparişlerde ücretsiz kargo.',
    bas: `<meta name="google-site-verification" content="VWnnhGf0O5BwmTyml-eximGFDp-_V95lVQpnFCZOW7o">
<!-- SEO-URUNLER-BASLA -->
<!-- SEO-URUNLER-BITIR -->
${ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: SSS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}`,
    govde: `<main id="ana"><h1 style="position:absolute;clip-path:inset(50%);width:1px;height:1px">VAELO kol saatleri</h1>
<section class="sl0" aria-label="Koleksiyonlar"><div class="slr" id="slr" tabindex="0">
${slayt('erkek', ['210', '022', '197'], 'Erkek saatleri', `${grup.erkek.length} model, ${enaz(grup.erkek)}’den başlayan fiyatlarla.`, 'Modelleri gör')}
${slayt('kadin', ['006', '012', '122'], 'Kadın saatleri', `${grup.kadin.length} model, ${enaz(grup.kadin)}’den başlayan fiyatlarla.`, 'Modelleri gör')}
${slayt('cift', ['049'], 'Çift saatleri', 'Unity setleri: aynı kadran, iki ayrı boy.', 'Setleri gör')}
</div><button type="button" class="sok o" data-sl="-1" aria-label="Önceki"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button type="button" class="sok s" data-sl="1" aria-label="Sonraki">${OK}</button><div class="nok" id="nok">${[0, 1, 2].map((i) => `<button type="button" data-nk="${i}" aria-label="${i + 1}. görsel"><i></i></button>`).join('')}</div></section>
<a class="fbl" href="/bul.html"><svg viewBox="0 0 24 24"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg>Fotoğrafla saat bul</a>
<section class="bl0"><div class="kt4">${[['kadin', '109'], ['erkek', '211'], ['ozel', '041'], ['cift', '051']].map(([g, i]) => `<a href="${B[g][0]}">${im(st(i))}<span>${B[g][2]}${OK}</span></a>`).join('')}</div></section>
<section class="bl0"><div class="bas"><h2>Öne çıkan ürünler</h2><a href="${B.tumu[0]}">Tümünü gör</a></div><div class="sek" id="sek" role="group" aria-label="Bölüm">${Object.keys(ONE).map((g, i) => `<button type="button" data-sk="${g}" aria-pressed="${!i}">${B[g][2]}</button>`).join('')}</div>${Object.entries(ONE).map(([g, L], i) => `<div class="iz" data-one="${g}"${i ? ' hidden' : ''}>${[...new Set(L.map(no).filter(Boolean).map((p) => p.tukendi ? sirali(benzer(p)).find((x) => !x.tukendi) : p).filter(Boolean))].map(kart).join('')}</div>`).join('')}</section>
<section class="bl0"><div class="bas"><h2>Modeller</h2></div><div class="md" tabindex="0" aria-label="Modeller">${MD.map(([a, g, i]) => `<a href="${B[g][0]}?model=${a}">${im(st(i))}<span>${a}${OK}</span></a>`).join('')}</div></section>
<section class="bl0"><div class="yn"><div class="y"><h2>Cleo</h2><p>Kola iki tur dolanan bileklik, damla biçimli kasa ve taş işlemeli çerçeve.</p><a class="btn dolu" href="${B.kadin[0]}?model=Cleo">Cleo modelleri</a></div><img class="cnt" src="${st('109')}" alt="Cleo Beyaz saat" loading="lazy"></div>
<div class="yn ters"><img class="cnt" src="${st('041')}" alt="Graffiti Yeşil saat" loading="lazy"><div class="y"><h2>Graffiti</h2><p>Kadranı renkli çizimlerle kaplı, sekizgen kasalı saatler.</p><a class="btn dolu" href="${B.ozel[0]}?model=Graffiti">Graffiti modelleri</a></div></div></section>
<section class="hz" aria-label="Hizmetler"><div>${IK.kargo}<h3>Ücretsiz kargo</h3><p>4–7 iş günü içinde teslimat</p></div><div>${IK.iade}<h3>14 gün iade</h3><p>Teslimattan itibaren</p></div><div>${IK.garanti}<h3>2 yıl garanti</h3><p>Tüm saatlerde geçerli</p></div><div>${IK.kart}<h3>Güvenli ödeme</h3><p>PayTR, 256-bit SSL</p></div></section>
<section class="bul nl"><h2>E-bülten</h2><p>Yeni modellerden ve kampanyalardan haberdar olun.</p>@@BULTEN@@</section></main>`.replace('@@BULTEN@@', fs.readFileSync('.github/scripts/bulten.html', 'utf8').trim()) }));

  // ---- listeler ----
  const LS = [['kadin-saatleri.html', 'kadin', 'Kadın Saat Modelleri | VAELO', 'Oval, kare ve damla kasalı; bilezik ve metal kordonlu modeller.'], ['erkek-saatleri.html', 'erkek', 'Erkek Saat Modelleri | VAELO', 'Çelik, kronograf ve silikon kordonlu modeller.'], ['ozel-tasarim.html', 'ozel', 'Özel Tasarım Saatler | VAELO', 'Graffiti kadranlar, çift setleri ve çantaya takılan saatler.'], ['cift-saatleri.html', 'cift', 'Çift Saatleri | VAELO', 'Biri büyük biri küçük iki saatten oluşan Unity setleri.'], ['kol-saati.html', 'tumu', 'Kol Saati Modelleri – Erkek ve Kadın Saat | VAELO', 'VAĖLO Exclusive serisinin tamamı.'], ['exclusive.html', 'tumu', 'VAELO Exclusive | Kadın, Erkek ve Özel Tasarım Saatler', 'VAĖLO Exclusive serisinin tamamı.']];
  for (const [f, g, baslik, alt] of LS) {
    const L = sirali(grup[g]), ks = f === 'exclusive.html' ? 'kol-saati.html' : f, h = f === 'exclusive.html' ? 'Exclusive' : B[g][1];
    yaz(f, kabuk({ baslik, aciklama: `${alt} 10 ATM su geçirmez, 2 yıl garanti, ücretsiz kargo.`, yol: f, kanonik: ks,
      bas: ld({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: baslik, url: SITE + ks, mainEntity: { '@type': 'ItemList', itemListElement: L.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + url(p).slice(1), name: 'VAELO ' + ad(p) + ' Saat' })) } }) + '\n<style>.iz[data-liste]:not(.hz1) .k:nth-child(n+25){display:none}.js .iz[data-liste] .k:not(.yok){display:block}</style><script>document.documentElement.classList.add("js")</script>',
      govde: `<main class="sayfa">${kir(h)}<div class="lb"><h1>${h}</h1><p>${alt}</p></div>${g === 'cift' ? '' : `<div class="cp" role="group" aria-label="Renk">${Object.keys(RN).filter((k) => L.some((p) => sinif(p).rn === k)).map((k) => `<button type="button" data-r="${k}" aria-pressed="false">${RN[k][0]}</button>`).join('')}</div>`}
<div class="ub"><button type="button" data-ac="filtre"><svg viewBox="0 0 24 24"><path d="M3 7h11M18 7h3M3 17h3M10 17h11"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>Filtrele</button><span class="gri kucuk" id="say" aria-live="polite">${L.length} ürün</span><select id="sr" aria-label="Sıralama"><option value="">Önerilen</option><option value="az">Fiyat artan</option><option value="cok">Fiyat azalan</option></select></div><div class="sc" id="sc"></div>
<div class="iz" data-liste>${L.map(kart).join('\n')}</div>
<div class="bos" id="bos" hidden><p>Bu filtrelere uygun saat yok.</p><button type="button" class="btn" data-sil>Filtreleri temizle</button></div><div class="dh" id="daha"${L.length > 24 ? '' : ' hidden'}><p></p><button type="button" class="btn" data-daha>Daha fazla göster</button></div></main><script>window.VAELO_FILTRE=${JSON.stringify({ rn: RN, ks: KS, kd: KD })}</script>` }));
  }
  // Son kalanlar: menüde yok, linki bilen görür
  const sk = tum.filter((p) => p.category === 'Saat' && p.grup !== 'exclusive' && /son kalan/i.test(p.rozet || ''));
  yaz('son-kalanlar.html', kabuk({ baslik: 'Son Kalanlar | VAELO', aciklama: 'Stokta son adetler, ücretsiz kargo.', yol: 'son-kalanlar.html', gizli: true, govde: `<main class="sayfa">${kir('Son kalanlar')}<div class="lb"><h1>Son kalanlar</h1><p>Her modelden son adetler. Kargo ücretsiz.</p></div><div class="iz">${sk.map(kart).join('\n')}</div>${sk.length ? '' : '<div class="bos"><p>Son kalan ürün yok.</p></div>'}</main>` }));

  // ---- bilgi sayfaları ----
  const bilgi = (f, baslik, aciklama, ic) => yaz(f, kabuk({ baslik: baslik + ' | VAELO', aciklama, yol: f, govde: `<main class="sayfa"><div class="dar"><h1>${baslik}</h1>${ic}</div></main>` }));
  bilgi('hikaye.html', 'Hikâyemiz', 'VAELO’nun hikâyesi, misyonu ve vizyonu.', `<p>VAĖLO, sadelikten ve işçilikten doğdu. Her saat, uzun yıllar yanınızda kalacak şekilde seçilir ve tasarlanır.</p><h2>Misyonumuz</h2><p>Sade zarafeti, modern çizgileri ve özgün tasarımları kaliteli malzemeyle buluşturmak; müşterilerimize yalnızca bir saat değil, kendi tarzlarını özgürce ifade edebilecekleri güçlü bir kimlik sunmak. E-ticarette güvenilir, hızlı ve müşteri odaklı bir alışveriş deneyimi sağlamak.</p><h2>Vizyonumuz</h2><p>Özgün tasarım diliyle premium saat ve aksesuarda öncü bir marka olmak; hem yerel hem uluslararası pazarda ilk tercih edilen isimlerden biri haline gelmek.</p><h2>Rakamlarla</h2><p>Mağazamızdan 750’den fazla müşteriye 15.000’den fazla ürün teslim edildi. VAELO, TÜRKPATENT tescilli bir markadır.</p><p style="margin-top:26px"><a class="btn dolu" href="${B.tumu[0]}">Saatlere bak</a></p>`);
  bilgi('sss.html', 'Sık sorulan sorular', 'Kargo, iade, garanti ve ödeme hakkında sık sorulan sorular.', SSS.map(([a, b], i) => `<details${i ? '' : ' open'}><summary>${a}</summary><p>${b}</p></details>`).join('') + '<p style="margin-top:26px"><a class="btn" href="/iletisim.html">Bize ulaşın</a></p>');
  const sat = (a, b) => `<div class="sat" style="border-bottom:1px solid var(--cizgi);padding:14px 0"><span class="gri">${a}</span><span style="text-align:right">${b}</span></div>`;
  bilgi('iletisim.html', 'Bize ulaşın', 'VAELO iletişim: WhatsApp, e-posta ve adres.', sat('WhatsApp', `<a href="${WA}" target="_blank" rel="noopener">+90 551 370 83 20</a>`) + sat('E-posta', '<a href="mailto:info@vaelo.com.tr">info@vaelo.com.tr</a>') + sat('Instagram', '<a href="https://www.instagram.com/vaeloaccessories" target="_blank" rel="noopener">@vaeloaccessories</a>') + sat('Adres', 'İlkyerleşim Mah. Sularkent Sitesi 2/11, Yenimahalle / Ankara') + `<h2 id="siparis">Sipariş ve kargo takibi</h2><p>Üyeyseniz siparişlerinizi <a href="#hesap">hesabınızda</a> görebilirsiniz. Üye olmadan sipariş verdiyseniz sipariş numaranızla bize yazın, durumunu hemen iletelim.</p><p style="margin-top:18px"><a class="btn dolu" href="${WA}?text=${encodeURIComponent('Merhaba, siparişimin durumunu öğrenmek istiyorum. Sipariş no: ')}" target="_blank" rel="noopener">Siparişimi sor</a></p>`);

  fs.writeFileSync('urun/liste.json', JSON.stringify(sirali(E).map((p) => ({ a: ad(p), u: url(p), g: gorsel(p)[0], f: Number(p.price), t: low([ad(p), ...(p.ozellik || []), { kadin: 'kadın', erkek: 'erkek', ozel: 'özel tasarım' }[p.exc] || '', RN[sinif(p).rn][0], KS[sinif(p).ks][0]].join(' ')) }))));
  console.log(E.length + ' saatlik tema sayfaları yazıldı');

  // ---- ürün sayfası ----
  return function urunSayfasi(p, { baslik, meta, seo, yol, aciklama }) {
    const X = p.grup === 'exclusive', G = gorsel(p), n = ad(p), A = benzer(p), s = sinif(p), oz = p.ozellik || [], g = X && B[p.exc] ? p.exc : 'tumu';
    const BZ = E.filter((x) => !x.tukendi && aile(x) !== aile(p) && (!X || x.exc === p.exc)).map((x) => [x, (sinif(x).ks === s.ks) * 2 + !!studyo(x) * 3]).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
    const T = [['Kadran', oz[1]], ['Kasa', oz[0]], ['Kordon', oz[2]], ['Mekanizma', 'Pilli (quartz)'], ['Su geçirmezlik', X ? '10 ATM (100 metre)' : '5 ATM (50 metre)'], ['Garanti', '2 yıl'], ['Ürün kodu', p.id]].filter((x) => x[1]);
    const fiyat = (p.eskiFiyat ? `<s style="opacity:.5;font-weight:400;font-size:.8em;margin-right:8px">${tl(p.eskiFiyat)}</s>` : '') + (p.kargoEk ? `${tl(p.price - p.kargoEk)} <span class="gri kucuk">+ ${tl(p.kargoEk)} kargo</span>` : tl(p.price));
    return kabuk({ baslik, aciklama: meta, yol, tur: 'product', resim: (p.images || [])[0], bas: `<meta property="product:price:amount" content="${p.price}">\n<meta property="product:price:currency" content="TRY">\n` + seo.map(ld).join('\n'),
      olcum: `fbq('track', 'ViewContent', { content_ids: ['${esc(p.id)}'], content_type: 'product_group', value: ${Number(p.price)}, currency: 'TRY' });\n`,
      son: '<script type="module" src="/assets/yorum.js?v=2"></script>',
      govde: `<main class="sayfa" style="padding-bottom:20px">${kir(`<a href="${B[g][0]}">${B[g][1]}</a>`, esc(n))}<div class="ur"><div class="gal"><div class="kth">${G.map((u, i) => `<button type="button" data-gr="${i}" aria-label="${i + 1}. fotoğraf"${i ? '' : ' aria-current="true"'}>${im(u)}</button>`).join('')}</div><div class="byk" id="byk" tabindex="0" aria-label="Fotoğraflar">${G.map((u, i) => `<div>${im(u, `VAELO ${n} saat${i ? ' (' + (i + 1) + ')' : ''}`, !i)}</div>`).join('')}</div></div>
<div class="bi info"${p.tukendi ? ' data-tukendi="1"' : ''} data-id="${esc(p.id)}" data-name="VAELO ${esc(n)} Saat" data-price="${Number(p.price)}" data-img="${esc(SITE.slice(0, -1) + G[0])}"><div><h1>VAĖLO ${esc(n)}</h1><p class="fy">${fiyat}</p><p class="gri kucuk">KDV dahil</p>${p.rozet ? `<p style="color:#b00020">${esc(p.rozet)}</p>` : ''}</div>
${A.length > 1 ? `<div><span class="kucuk">Seçenek: <b style="font-weight:500">${esc(n)}</b></span><div class="vr">${A.map((x) => `<a href="${url(x)}"${x.id === p.id ? ' aria-current="true"' : ''} title="${esc(ad(x))}">${im(gorsel(x)[0], ad(x))}</a>`).join('')}</div></div>` : ''}
<div class="sizes"><span data-std>Standart</span></div>${p.tukendi ? '<p class="btn tam" style="opacity:.5">Tükendi</p>' : '<a class="buy" href="/kol-saati.html">Satın Al</a><button type="button" class="btn al tam" data-al>Hemen satın al</button>'}
<ul class="gv"><li>${IK.kargo}Ücretsiz kargo, 4–7 iş gününde teslimat</li><li>${IK.iade}14 gün iade hakkı</li><li>${IK.garanti}2 yıl garanti</li></ul>
<div><details open><summary>Ürün özellikleri</summary><div><table class="oz">${T.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${esc(b)}</td></tr>`).join('')}</table></div></details>${X ? '' : `<details><summary>Açıklama</summary><div>${aciklama}</div></details>`}<details><summary>Teslimat ve iade</summary><div>Tüm siparişlerde kargo ücretsizdir, teslimat süresi 4–7 iş günüdür. Teslimattan itibaren 14 gün içinde iade talebi oluşturabilirsiniz. İade kargo ücreti alıcıya aittir; hasarlı veya yanlış üründe VAĖLO öder. <a href="/iade-degisim.html">İade politikası</a></div></details><details><summary>Bakım ve kullanım</summary><div>Yumuşak, kuru bir bezle silin. Parfümden, kimyasallardan ve güçlü manyetik alanlardan uzak tutun. Sert darbeye ve aşırı sıcağa maruz bırakmayın.</div></details><details><summary>Ödeme</summary><div>Ödemeniz PayTR güvencesiyle, 256-bit SSL ile alınır. <a href="/mesafeli-satis-sozlesmesi.html">Mesafeli satış sözleşmesi</a></div></details></div>
<a class="kucuk" href="${WA}?text=${encodeURIComponent('Merhaba, VAELO ' + n + ' hakkında bilgi almak istiyorum.')}" target="_blank" rel="noopener">Bu ürün hakkında bize ulaşın</a></div></div></main>
${BZ.length ? `<section class="sayfa dg" style="margin-top:0"><h2>Benzer ürünler</h2><div class="iz">${BZ.map(kart).join('')}</div></section>` : ''}` });
  };
}
