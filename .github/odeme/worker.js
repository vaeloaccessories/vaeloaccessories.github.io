// VAELO ödeme kasası (Cloudflare Worker)
// Görevi: sitedeki sepetten gelen siparişin fiyatını kendisi hesaplar,
// PayTR'dan güvenli ödeme ekranı ister ve PayTR'ın "ödeme tamam" bildirimini doğrular.
// PayTR şifreleri burada yazmaz; Cloudflare'de "Secrets" olarak saklanır:
//   PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY, PAYTR_MERCHANT_SALT
// İsteğe bağlı ayar: PAYTR_TEST_MODE = "1" iken gerçek para çekilmez.

const SITE = 'https://www.vaelo.com.tr';
const FREE_SHIPPING_FROM = 0; // 0 = tüm siparişlerde kargo ücretsiz
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const HEDIYE_PAKETI = 100;
// İndirim kodları. oran = yüzde indirim (yalnızca ürünlere), kargo = kargo ücretsiz.
const KUPONLAR = {
  HOSGELDIN5: { oran: 5 },
  HOSGELDIN7: { oran: 7 },
  HOSGELDIN10: { oran: 10 },
  KARGOBEDAVA: { kargo: true },
  VAELOHERE: { oran: 10 },
  FOTO10: { oran: 10 },   // fotoğraf paylaşan müşteriye verilen teşekkür kodu
  BAYRAMT: { oran: 10 },  // influencer kodu (Ara 2026)
  TORUBEG20: { oran: 20 }, // TÖRÜ-BEG topluluk iş birliği (Ara 2026), satış başına %10 komisyon
  BERK20: { oran: 20, bit: '2026-11-18T23:59:59+03:00' },
  // Black Friday: yalnızca 22–28 Kasım 2026; tüm giyimde + 5.500 TL ve üstü saatlerde (saat geliş fiyatı 4.100 TL, ucuz saatler zarar etmesin)
  // 11.11: 8 Kasım 2026 21:00 – 11 Kasım 2026 23:59; tüm giyimde + 5.500 TL ve üstü saatlerde %11
  VAELO1111: { oran: 11, vaelo: true, bas: '2026-11-08T21:00:00+03:00', bit: '2026-11-11T23:59:59+03:00' },
  // kademe: sepetteki uygun ürün adedine göre 1 ürün %10, 2 ürün %20, 3+ ürün %30 (3'lü paket bu kodla birleşmez)
  BLACKFRIDAY: { oran: 30, kademe: true, vaelo: true, bas: '2026-11-22T00:00:00+03:00', bit: '2026-11-28T23:59:59+03:00' },
  // Yılbaşı (Ara 2026): tüm saatlerde %15, 31 Aralık 2026 23:59'a kadar
  YILBASI15: { oran: 15, bit: '2026-12-31T23:59:59+03:00' },
};
// Hoş geldin çarkı: ödülün ne çıkacağına kasa karar verir (olasılıklar toplamı 1).
// TL ödülleri kişiye özel, tek kullanımlık ve 30 gün geçerli kodla verilir; min = gereken en az sepet tutarı.
const CARK = [
  { id: 'y5', kod: 'HOSGELDIN5', p: 0.66927 },
  { id: 'y10', kod: 'HOSGELDIN10', p: 0.30 },
  { id: 't200', tutar: 200, min: 1000, p: 0.03 },
  { id: 't500', tutar: 500, min: 2000, p: 0.0007 },
  { id: 't1000', tutar: 1000, min: 3500, p: 0.00003 },
];
async function carkCevir(request, env) {
  if (await cokIstek(env, request, 'cark', 2, 86400)) return json({ ok: false }, 429);
  const r = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  let t = 0, d = CARK[0];
  for (const c of CARK) { t += c.p; if (r < t) { d = c; break; } }
  if (d.tutar && !env.SIPARISLER) d = CARK[0];
  if (!d.tutar) return json({ ok: true, id: d.id, kod: d.kod });
  const harf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rb = crypto.getRandomValues(new Uint8Array(6));
  const kod = 'CARK' + d.tutar + Array.from(rb, (b) => harf[b % harf.length]).join('');
  await env.SIPARISLER.put('cark:' + kod, JSON.stringify({ tutar: d.tutar, min: d.min, created: new Date().toISOString() }), { expirationTtl: 60 * 60 * 24 * 30 });
  console.log('Çark büyük ödül:', kod);
  return json({ ok: true, id: d.id, kod, tutar: d.tutar, min: d.min });
}

// Kodu tarih aralığına göre kontrol eder (tarihi geçmiş ya da başlamamış kod geçersiz sayılır).
async function kuponBul(kod, env) {
  if (kod && /^CARK\d+[A-Z0-9]{6}$/.test(kod)) {
    const raw = env && env.SIPARISLER ? await env.SIPARISLER.get('cark:' + kod) : null;
    const c = raw ? JSON.parse(raw) : null;
    return c && !c.kullanildi ? { tutar: c.tutar, min: c.min } : null;
  }
  const kp = kod ? KUPONLAR[kod] : null;
  if (!kp) return null;
  const t = Date.now();
  if (kp.bas && t < Date.parse(kp.bas)) return null;
  if (kp.bit && t > Date.parse(kp.bit)) return null;
  return kp;
}

const cors = {
  'Access-Control-Allow-Origin': SITE,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Vary': 'Origin',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors } });
}

async function hmacBase64(key, text) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

function b64utf8(text) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)));
}

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

function ayarlar(env) {
  const t = (v) => String(v ?? '').trim();
  return { id: t(env.PAYTR_MERCHANT_ID), key: t(env.PAYTR_MERCHANT_KEY), salt: t(env.PAYTR_MERCHANT_SALT), test: t(env.PAYTR_TEST_MODE) };
}

// Şifreleri göstermeden kontrol eder: uzunluk ve boşluk var mı.
function kontrol(env) {
  const bilgi = (v) => ({ uzunluk: String(v ?? '').length, bosluk: /\s/.test(String(v ?? '')), dolu: !!v });
  return json({ PAYTR_MERCHANT_ID: bilgi(env.PAYTR_MERCHANT_ID), PAYTR_MERCHANT_KEY: bilgi(env.PAYTR_MERCHANT_KEY), PAYTR_MERCHANT_SALT: bilgi(env.PAYTR_MERCHANT_SALT), PAYTR_TEST_MODE: String(env.PAYTR_TEST_MODE ?? ''), PRINTITURK_TOKEN: bilgi(env.PRINTITURK_TOKEN), RESEND_API_KEY: bilgi(env.RESEND_API_KEY), FIREBASE_SA: bilgi(env.FIREBASE_SA), SIPARISLER: !!env.SIPARISLER });
}

// Aynı IP'den kısa sürede çok istek gelirse durdurur (spam ve kötüye kullanım engeli).
async function cokIstek(env, request, tur, max, saniye) {
  if (!env.SIPARISLER) return false;
  const ip = request.headers.get('CF-Connecting-IP') || 'bilinmiyor';
  const anahtar = 'hiz:' + tur + ':' + ip;
  const n = Number(await env.SIPARISLER.get(anahtar)) || 0;
  if (n >= max) return true;
  await env.SIPARISLER.put(anahtar, String(n + 1), { expirationTtl: Math.max(60, saniye) });
  return false;
}

async function startPayment(request, env) {
  if (await cokIstek(env, request, 'odeme', 15, 600)) return json({ ok: false, error: 'Çok fazla deneme yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.' }, 429);
  const A = ayarlar(env);
  if (!A.id || !A.key || !A.salt) {
    return json({ ok: false, error: 'Ödeme sistemi henüz ayarlanmadı.' }, 503);
  }
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'Geçersiz istek.' }, 400); }

  const name = clean(body.name, 60);
  const email = clean(body.email, 100);
  const phone = clean(body.phone, 20).replace(/[^\d+]/g, '');
  const address = clean(body.address, 400);
  const city = clean(body.city, 40);
  const district = clean(body.district, 40);
  if (name.length < 3 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || phone.replace(/\D/g, '').length < 10 || address.length < 10 || city.length < 2 || district.length < 2) {
    return json({ ok: false, error: 'Lütfen ad soyad, e-posta, telefon, il, ilçe ve adres bilgilerini eksiksiz yazın.' }, 400);
  }
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 20) {
    return json({ ok: false, error: 'Sepetiniz boş.' }, 400);
  }

  // Fiyatlar müşteriden değil, sitedeki güncel ürün listesinden alınır.
  const res = await fetch(SITE + '/products.json', { cf: { cacheTtl: 300 } });
  if (!res.ok) return json({ ok: false, error: 'Ürün listesi okunamadı, lütfen tekrar deneyin.' }, 502);
  const catalog = await res.json();
  const byId = new Map(catalog.products.map((p) => [String(p.id), p]));

  const basket = [];
  const urunler = [];
  const satirlar = [];
  for (const it of body.items) {
    const p = byId.get(String(it.id));
    const qty = Math.floor(Number(it.qty));
    const size = String(it.size || '');
    // Kadın koleksiyonu (Maxi Modena): yalnızca stokta olan bedenler satılır.
    const kadinBeden = p && p.category === 'Kadın' ? (p.bedenler || []).find((b) => b.beden === size) : null;
    if (!p || !(qty >= 1 && qty <= 10) || !(p.category === 'Saat' ? size === 'Standart' : p.category === 'Kadın' ? !!kadinBeden : SIZES.includes(size))) {
      return json({ ok: false, error: 'Sepetteki bir ürün artık mevcut değil. Lütfen sepetinizi yenileyin.' }, 400);
    }
    satirlar.push({ p, size, qty });
    urunler.push({ id: String(p.id), name: p.name, size, qty, color: renk(p.name), saat: p.category === 'Saat',
      ...(kadinBeden ? { maxi: true, barkod: kadinBeden.barkod } : {}) });
  }
  const kod = clean(body.kupon, 30).toUpperCase().replace(/\s+/g, '');
  const kupon = await kuponBul(kod, env);
  if (kod && !kupon) return json({ ok: false, error: 'İndirim kodu geçersiz.' }, 400);
  const kuponaUygun = (x) => !(kupon && kupon.vaelo) || x.p.category !== 'Saat' || Number(x.p.price) >= 5500;
  let oran = kupon && kupon.oran ? kupon.oran : 0;
  if (kupon && kupon.kademe) { const adet = satirlar.reduce((t, x) => t + (kuponaUygun(x) ? x.qty : 0), 0); oran = adet >= 3 ? 30 : adet === 2 ? 20 : 10; }

  // 3'lü paket: aynı paketteki ürünlerden her 3 tanesi paket fiyatından (en pahalılar pakete girer).
  // Sitedeki sepet (assets/sepet.js) aynı hesabı yapar.
  const birim = [];
  satirlar.forEach((x, i) => { for (let j = 0; j < x.qty; j++) birim.push({ i, id: String(x.p.id), price: Number(x.p.price), ok: false }); });
  const kullan = satirlar.map(() => 0);
  const paketSatir = [];
  let paketIndirim = 0;
  for (const pk of (kupon && kupon.kademe ? [] : catalog.paketler || [])) {
    const uy = birim.filter((u) => !u.ok && (pk.urunler || []).map(String).includes(u.id)).sort((a, b) => b.price - a.price);
    const n = Math.floor(uy.length / 3);
    if (!n) continue;
    let normal = 0;
    uy.slice(0, n * 3).forEach((u) => { u.ok = true; kullan[u.i]++; normal += u.price; });
    paketSatir.push([String(pk.ad), Number(pk.fiyat).toFixed(2), n]);
    paketIndirim += normal - Number(pk.fiyat) * n;
  }

  // TL indirim (çark): paket dışı ürünlere oranlı dağıtılır; sepet en az kupon.min olmalı.
  let tlOran = 0;
  if (kupon && kupon.tutar) {
    const uygun = satirlar.reduce((t, x, i) => t + Number(x.p.price) * (x.qty - kullan[i]), 0);
    if (uygun < kupon.min || uygun <= kupon.tutar) return json({ ok: false, error: `Bu kod ${kupon.min.toLocaleString('tr-TR')} TL ve üzeri alışverişte geçerlidir (3'lü paket hariç).` }, 400);
    tlOran = kupon.tutar / uygun;
  }
  let araToplam = 0;
  let total = 0;
  // vaelo: true olan kodlar 5.500 TL altındaki saatlere uygulanmaz.
  satirlar.forEach((x, i) => {
    araToplam += Number(x.p.price) * x.qty;
    const kalan = x.qty - kullan[i];
    if (!kalan) return;
    let fiyat = Number(x.p.price);
    let ad = `${x.p.name.replace(/^Vaelo\s+/i, 'VAELO ')} ${x.size === 'Standart' ? '' : ' (Beden: ' + x.size + ')'}`;
    // Yüzde indirim paket dışındaki ürünlerin birim fiyatına yansıtılır; PayTR sepeti ile tutar birebir tutar.
    if (oran && kuponaUygun(x)) { fiyat = Math.round(fiyat * (100 - oran)) / 100; ad += ` · ${kod} %${oran}`; }
    if (tlOran) { fiyat = Math.round(fiyat * (1 - tlOran) * 100) / 100; ad += ` · ${kod}`; }
    basket.push([ad, fiyat.toFixed(2), kalan]);
    total += fiyat * kalan;
  });
  for (const b of paketSatir) { basket.push(b); total += Number(b[1]) * b[2]; }
  total = Math.round(total * 100) / 100;
  paketIndirim = Math.round(paketIndirim * 100) / 100;
  const indirim = Math.round((araToplam - paketIndirim - total) * 100) / 100;
  const paket = paketSatir.map((b) => b[0] + (b[2] > 1 ? ' ×' + b[2] : ''));
  const shipping = (kupon && kupon.kargo) || paketSatir.length || araToplam >= FREE_SHIPPING_FROM ? 0 : Number(catalog.shipping || 120);
  if (shipping > 0) basket.push(['Kargo', shipping.toFixed(2), 1]);
  total += shipping;
  const gift = body.gift === true;
  if (gift) { basket.push(['Hediye Paketi', HEDIYE_PAKETI.toFixed(2), 1]); total += HEDIYE_PAKETI; }

  const merchant_id = A.id;
  const user_ip = request.headers.get('CF-Connecting-IP') || '127.0.0.1';
  const merchant_oid = 'VAELO' + Date.now() + Math.floor(Math.random() * 1000);
  const payment_amount = String(Math.round(total * 100));
  const user_basket = b64utf8(JSON.stringify(basket));
  const no_installment = '0';
  const max_installment = '0';
  const currency = 'TL';
  const test_mode = A.test === '1' ? '1' : '0';

  const hashStr = merchant_id + user_ip + merchant_oid + email + payment_amount + user_basket + no_installment + max_installment + currency + test_mode;
  const paytr_token = await hmacBase64(A.key, hashStr + A.salt);

  const form = new URLSearchParams({
    merchant_id, user_ip, merchant_oid, email, payment_amount, paytr_token, user_basket,
    debug_on: test_mode, no_installment, max_installment,
    user_name: name, user_address: `${address}, ${district} / ${city}`, user_phone: phone,
    merchant_ok_url: SITE + '/odeme-basarili.html',
    merchant_fail_url: SITE + '/odeme-hata.html',
    timeout_limit: '30', currency, test_mode, lang: 'tr',
  });
  const r = await fetch('https://www.paytr.com/odeme/api/get-token', { method: 'POST', body: form });
  const out = await r.json().catch(() => ({}));
  if (out.status !== 'success') {
    console.log('PayTR hata:', JSON.stringify(out));
    return json({ ok: false, error: 'Ödeme ekranı açılamadı. Lütfen birazdan tekrar deneyin veya bize ulaşın: +90 551 370 83 20.' }, 502);
  }
  // Sipariş bilgisi, ödeme onaylanınca Printitürk'e gönderilmek üzere saklanır (30 gün).
  if (env.SIPARISLER) {
    await env.SIPARISLER.put(merchant_oid, JSON.stringify({ name, email, phone, address, city, district, urunler, total, gift, kupon: kupon ? kod : '', indirim, paket, paketIndirim, created: new Date().toISOString() }), { expirationTtl: 60 * 60 * 24 * 30 });
  }
  return json({ ok: true, iframe: 'https://www.paytr.com/odeme/guvenli/' + out.token, total, shipping, indirim, paketIndirim, order: merchant_oid });
}

// Ürün adından Printitürk renk adını çıkarır (ör. "Signature Hoodie – Siyah" → "Siyah").
function renk(n) {
  if (/lacivert/i.test(n)) return 'Lacivert';
  if (/beyaz/i.test(n)) return 'Beyaz';
  return 'Siyah';
}

// Ödemesi onaylanan siparişi Printitürk'e üretim için gönderir. Aynı sipariş iki kez gönderilmez.
async function printiturkeGonder(env, oid) {
  if (!env.SIPARISLER || !env.PRINTITURK_TOKEN) { console.log('Printitürk ayarı eksik, sipariş elle girilmeli:', oid); return; }
  const raw = await env.SIPARISLER.get(oid);
  if (!raw) { console.log('Sipariş kaydı bulunamadı:', oid); return; }
  const o = JSON.parse(raw);
  if (o.printiturk) return;
  // Saatler ve Kadın koleksiyonu (Maxi Modena) Printitürk'te üretilmez; yalnızca VAELO baskılı giyim gönderilir.
  if (!o.urunler.some((u) => !u.saat && !u.maxi)) {
    o.printiturk = 'saat-elle'; o.odendi = new Date().toISOString();
    await env.SIPARISLER.put(oid, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 90 });
    console.log('Yalnızca saat siparişi, Printitürk atlandı:', oid);
    return;
  }
  const parts = o.name.split(' ');
  const last = parts.length > 1 ? parts.pop() : '-';
  const payload = {
    external_order_id: oid,
    customer: { first_name: parts.join(' '), last_name: last, email: o.email, phone: o.phone.replace(/\D/g, '').replace(/^90/, '').replace(/^0/, ''),
      address: o.address, city: o.city, district: o.district },
    items: o.urunler.filter((u) => !u.saat && !u.maxi).map((u) => ({ product_sku: 'VAELO-' + u.id, quantity: u.qty, size: u.size, color: u.color })),
    gift_package: !!o.gift,
    order_note: 'vaelo.com.tr sipariş no: ' + oid + (o.gift ? ' · HEDİYE PAKETİ' : ''),
  };
  const r = await fetch('https://printiturk.com/api/v1/orders.php', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + String(env.PRINTITURK_TOKEN).trim(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await r.text();
  console.log('Printitürk cevap:', oid, r.status, text.slice(0, 300));
  let d = {}; try { d = JSON.parse(text); } catch {}
  o.printiturk = d.success ? (d.order_numbers || true) : null;
  o.printiturkHata = d.success ? null : text.slice(0, 300);
  o.odendi = new Date().toISOString();
  await env.SIPARISLER.put(oid, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 90 });
}

// ---- Sipariş mailleri (Resend) ----
// Ayarlar: RESEND_API_KEY (gizli), isteğe bağlı MAIL_FROM (varsayılan: VAELO <siparis@vaelo.com.tr>), MAIL_SAHIBI (varsayılan: vaeloaccessories@gmail.com)
const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tl = (n) => '₺' + Number(n).toLocaleString('tr-TR');

function mailSablon(baslik, icerik) {
  return `<!doctype html><html lang="tr"><body style="margin:0;background:#F3F1EC;font-family:Helvetica,Arial,sans-serif;color:#0A0A0A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F1EC;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">
<tr><td style="background:#0A0A0A;padding:28px;text-align:center;font-family:Georgia,serif;font-size:28px;letter-spacing:8px;color:#F3F1EC">VAĖLO</td></tr>
<tr><td style="padding:32px 28px 8px;font-family:Georgia,serif;font-size:24px">${baslik}</td></tr>
<tr><td style="padding:8px 28px 28px;font-size:14px;line-height:1.7;color:#3a3833">${icerik}</td></tr>
<tr><td style="border-top:1px solid #DFDBD2;padding:20px 28px;font-size:12px;color:#6B6861;text-align:center">VAELO · <a href="https://www.vaelo.com.tr" style="color:#6B6861">vaelo.com.tr</a> · WhatsApp +90 551 370 83 20</td></tr>
</table></td></tr></table></body></html>`;
}

function urunTablosu(o) {
  const satir = (a, b) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${a}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${b}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px">` +
    o.urunler.map((u) => satir(`${e(u.name.replace(/^Vaelo\s+/i, 'VAELO '))}<br><span style="color:#6B6861;font-size:12px">${u.size === 'Standart' ? '' : 'Beden: ' + e(u.size) + ' · '}${u.qty} adet</span>`, '')).join('') +
    (o.gift ? satir('Hediye paketi', tl(HEDIYE_PAKETI)) : '') +
    (o.paket && o.paket.length ? satir(e(o.paket.join(', ')), '−' + tl(o.paketIndirim || 0)) : '') +
    (o.kupon ? satir(`İndirim kodu (${e(o.kupon)})`, o.indirim ? '−' + tl(o.indirim) : 'Kargo ücretsiz') : '') +
    satir('<strong>Toplam</strong>', `<strong>${tl(o.total)}</strong>`) + `</table>`;
}

async function mailAt(env, to, subject, html, replyTo, from) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + String(env.RESEND_API_KEY).trim(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: from || env.MAIL_FROM || 'VAELO <siparis@vaelo.com.tr>', to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

// Ön bilgilendirme formu ve mesafeli satış sözleşmesinin güncel metni (sitedeki sayfalardan) müşteri mailine eklenir:
// böylece müşteri sözleşmenin kalıcı bir kopyasını e-postasında saklar.
async function sozlesmeMetni(sayfa) {
  try {
    const r = await fetch(SITE + '/' + sayfa, { cf: { cacheTtl: 3600 } });
    if (!r.ok) return '';
    const h = await r.text();
    const m = h.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    if (!m) return '';
    return m[1]
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
      .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '<p style="font-family:Georgia,serif;font-size:18px;margin:18px 0 6px">$1</p>')
      .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '<p style="font-weight:bold;margin:14px 0 4px">$1</p>')
      .replace(/<(?!\/?(p|br|strong|ul|li|a)\b)[^>]+>/gi, '')
      .replace(/href="(?!https?:|mailto:)\/?/g, 'href="' + SITE + '/');
  } catch (err) { console.log('Sözleşme metni alınamadı:', sayfa, err.message); return ''; }
}

async function siparisMailleri(env, oid, deneme) {
  if (!env.SIPARISLER || !env.RESEND_API_KEY) return;
  const raw = await env.SIPARISLER.get(oid);
  if (!raw) return;
  const o = JSON.parse(raw);
  if (o.mail) return;
  const sahip = env.MAIL_SAHIBI || 'vaeloaccessories@gmail.com';
  const sonuc = [];
  if (!deneme) {
    const [obf, mss] = await Promise.all([sozlesmeMetni('on-bilgilendirme-formu.html'), sozlesmeMetni('mesafeli-satis-sozlesmesi.html')]);
    const ek = (obf || mss) ? `<div style="border-top:1px solid #DFDBD2;margin-top:28px;padding-top:12px;font-size:12px;line-height:1.6;color:#6B6861">` +
      `<p><strong>Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi</strong><br>Siparişinize ait sözleşme metinleri aşağıdadır; bu e-postayı saklamanızı öneririz. Alıcı: ${e(o.name)} · Sipariş no: ${e(oid)} · Toplam: ${tl(o.total)} (KDV dahil)</p>` +
      obf + mss + `</div>` : '';
    try {
      await mailAt(env, o.email, 'Siparişiniz alındı · VAELO', mailSablon('Teşekkürler, siparişiniz alındı.',
        `Merhaba ${e(o.name.split(' ')[0])},<br><br>Siparişiniz bize ulaştı. ${o.urunler.every((u) => u.maxi) ? 'Ürününüz hazırlanıp <strong>4–7 iş günü</strong> içinde' : 'Ürününüz sizin için özel olarak üretilecek ve <strong>4–7 iş günü</strong> içinde'} kargoya verilecek. Kargoya verildiğinde takip bilgisi ayrıca iletilecektir.` +
        urunTablosu(o) +
        `<strong>Teslimat adresi</strong><br>${e(o.address)}<br>${e(o.district)} / ${e(o.city)}<br><br><span style="color:#6B6861;font-size:12px">Sipariş no: ${e(oid)}</span><br><br>Sorunuz olursa bu maile yanıt verebilir ya da bize ulaşabilirsiniz.` + ek), sahip);
      sonuc.push('musteri');
    } catch (err) { console.log('Müşteri maili gitmedi:', oid, err.message); }
  }
  try {
    await mailAt(env, sahip, `${deneme ? '[DENEME] ' : ''}Yeni sipariş · ${tl(o.total)} · ${o.name}`, mailSablon('Yeni sipariş geldi',
      `<strong>${e(o.name)}</strong><br>${e(o.phone)} · ${e(o.email)}<br>${e(o.address)}<br>${e(o.district)} / ${e(o.city)}` +
      urunTablosu(o) +
      (o.urunler.some((u) => u.maxi) ? `<div style="border:2px solid #0A0A0A;padding:12px 14px;margin:0 0 14px"><strong>Maxi Modena siparişi ver</strong> (bayi paneli → ürün → beden, müşteri adresine gönderim):<br>` +
        o.urunler.filter((u) => u.maxi).map((u) => `${e(u.name)} · Beden: ${e(u.size)} · Adet: ${u.qty} · Barkod: ${e(u.barkod || '-')}`).join('<br>') + `</div>` : '') +
      `Printitürk: ${o.printiturk ? 'gönderildi (' + e([].concat(o.printiturk).join(', ')) + ') — Ödeme Bekliyor sekmesinden ödemeyi unutma.' : '<strong style="color:#9b2c2c">gönderilemedi, elle gir.</strong> ' + e(o.printiturkHata || '')}` +
      `<br><span style="color:#6B6861;font-size:12px">Sipariş no: ${e(oid)}</span>`), o.email);
    sonuc.push('sahip');
  } catch (err) { console.log('Sahip maili gitmedi:', oid, err.message); }
  o.mail = sonuc;
  o.odeme = new Date().toISOString();
  await env.SIPARISLER.put(oid, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 90 });
}

// ---- Üyelik mailleri: şifre yenileme, e-posta doğrulama, hoş geldin (Firebase + Resend) ----
// Ayar: FIREBASE_SA (gizli) = Firebase "Hizmet hesabı" anahtar dosyasının (JSON) tamamı.
// Bu ayar yoksa site, Firebase'in kendi (tasarımsız) maillerine geri döner.
const FB_KEY = 'AIzaSyAX_6qzkUytZDPAvvAbPmWQJ2utij_E25k';
const FB_PROJE = 'vaelo-8c726';
let gToken = null;
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlStr = (t) => b64url(new TextEncoder().encode(t));

async function googleToken(env) {
  if (gToken && gToken.exp > Date.now() + 60000) return gToken.v;
  const sa = JSON.parse(env.FIREBASE_SA);
  const now = Math.floor(Date.now() / 1000);
  const govde = b64urlStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64urlStr(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const imza = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(govde)));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + govde + '.' + b64url(imza),
  });
  const d = await r.json();
  if (!d.access_token) throw new Error('Google anahtarı alınamadı: ' + JSON.stringify(d).slice(0, 200));
  gToken = { v: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000 };
  return gToken.v;
}

// Firebase'den tek kullanımlık kod alır (mail Firebase tarafından GÖNDERİLMEZ, biz göndeririz).
async function oobKod(env, requestType, email) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${FB_PROJE}/accounts:sendOobCode`, {
    method: 'POST', headers: { 'Authorization': 'Bearer ' + await googleToken(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ requestType, email, returnOobLink: true }),
  });
  const d = await r.json();
  if (!r.ok || !d.oobLink) throw new Error((d.error && d.error.message) || 'kod alınamadı');
  return new URL(d.oobLink).searchParams.get('oobCode');
}

async function kimlik(idToken) {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_KEY, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: String(idToken || '') }),
  });
  const d = await r.json().catch(() => ({}));
  return d.users && d.users[0];
}

function dugme(link, yazi) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 22px"><tr><td style="background:#0A0A0A"><a href="${link}" style="display:inline-block;padding:16px 34px;color:#F3F1EC;text-decoration:none;font-size:13px;letter-spacing:3px;text-transform:uppercase">${yazi}</a></td></tr></table>`;
}
const altNot = (link) => `<span style="color:#6B6861;font-size:12px">Düğme çalışmazsa bu bağlantıyı tarayıcınıza yapıştırın:<br><a href="${link}" style="color:#6B6861;word-break:break-all">${link}</a></span>`;
const UYE_FROM = (env) => env.MAIL_FROM_UYE || 'VAELO <uyelik@vaelo.com.tr>';

async function bekle(env, anahtar, saniye) {
  if (!env.SIPARISLER) return false;
  if (await env.SIPARISLER.get(anahtar)) return true;
  await env.SIPARISLER.put(anahtar, '1', { expirationTtl: Math.max(60, saniye) });
  return false;
}

async function uyeMail(request, env) {
  if (!env.FIREBASE_SA || !env.RESEND_API_KEY) return json({ ok: false, yedek: true });
  let b = {};
  try { b = await request.json(); } catch { return json({ ok: false, error: 'Geçersiz istek.' }, 400); }
  const tur = String(b.tur || '');
  try {
    if (tur === 'sifre') {
      const email = String(b.email || '').trim().toLowerCase().slice(0, 160);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'E-posta adresi geçerli görünmüyor.' }, 400);
      if (await bekle(env, 'mail:sifre:' + email, 60)) return json({ ok: true });
      let kod;
      try { kod = await oobKod(env, 'PASSWORD_RESET', email); }
      catch (err) { if (/EMAIL_NOT_FOUND|USER_NOT_FOUND/.test(err.message)) return json({ ok: true }); throw err; }
      const link = `${SITE}/hesap-islem.html?mode=resetPassword&oobCode=${encodeURIComponent(kod)}`;
      await mailAt(env, email, 'Şifrenizi yenileyin · VAELO', mailSablon('Şifrenizi yenileyin',
        `Merhaba,<br><br>VAELO hesabınız için bir şifre yenileme talebi aldık. Yeni şifrenizi belirlemek için aşağıdaki düğmeye dokunun.` +
        dugme(link, 'Şifremi Yenile') +
        `Bu bağlantı güvenliğiniz için <strong>1 saat</strong> geçerlidir. Talep size ait değilse bu maili görmezden gelebilirsiniz; şifreniz değişmez.<br><br>` + altNot(link)), 'info@vaelo.com.tr', UYE_FROM(env));
      return json({ ok: true });
    }
    const u = await kimlik(b.idToken);
    if (!u || !u.email) return json({ ok: false, error: 'Oturum doğrulanamadı.' }, 401);
    const ad = e(String(u.displayName || '').split(' ')[0]);
    if (tur === 'dogrula') {
      if (u.emailVerified) return json({ ok: true, zaten: true });
      if (await bekle(env, 'mail:dogrula:' + u.localId, 60)) return json({ ok: true });
      const kod = await oobKod(env, 'VERIFY_EMAIL', u.email);
      const link = `${SITE}/hesap-islem.html?mode=verifyEmail&oobCode=${encodeURIComponent(kod)}`;
      await mailAt(env, u.email, 'E-posta adresinizi doğrulayın · VAELO', mailSablon('E-posta adresinizi doğrulayın',
        `Merhaba${ad ? ' ' + ad : ''},<br><br>Hesabınızı güvence altına almak için bu e-posta adresinin size ait olduğunu doğrulamamız gerekiyor.` +
        dugme(link, 'E-postamı Doğrula') +
        `Bu işlemi siz başlatmadıysanız bu maili görmezden gelebilirsiniz.<br><br>` + altNot(link)), 'info@vaelo.com.tr', UYE_FROM(env));
      return json({ ok: true });
    }
    if (tur === 'hosgeldin') {
      if (Date.now() - Number(u.createdAt || 0) > 30 * 60 * 1000) return json({ ok: true });
      if (await bekle(env, 'mail:hosgeldin:' + u.localId, 60 * 60 * 24 * 30)) return json({ ok: true });
      await mailAt(env, u.email, 'VAELO ailesine hoş geldiniz', mailSablon(`Hoş geldiniz${ad ? ', ' + ad : ''}.`,
        `VAELO ailesinin bir parçası olduğunuz için teşekkür ederiz.<br><br>Her parçamız sizin için özel olarak, yüksek gramajlı premium kumaşla üretilir. Üyeliğinizle siparişlerinizi <strong>Hesabım</strong> bölümünden takip edebilir, ödeme bilgilerinizin otomatik dolmasıyla daha hızlı alışveriş yapabilirsiniz.` +
        dugme(SITE + '/#signature', 'Koleksiyonu Keşfet') +
        `Bir sorunuz olursa bu maile yanıt vermeniz yeterli; bize her zaman ulaşabilirsiniz.`), 'info@vaelo.com.tr', UYE_FROM(env));
      return json({ ok: true });
    }
    return json({ ok: false, error: 'Bilinmeyen istek.' }, 400);
  } catch (err) {
    console.log('Üyelik maili hata:', tur, err.message);
    return json({ ok: false, yedek: true });
  }
}

// PayTR, ödeme sonucunu buraya bildirir (PayTR panelinde "Bildirim URL" olarak bu adresin sonuna /paytr-bildirim eklenir).
async function paytrCallback(request, env) {
  const A = ayarlar(env);
  const f = await request.formData();
  const merchant_oid = f.get('merchant_oid') || '';
  const status = f.get('status') || '';
  const total_amount = f.get('total_amount') || '';
  const expected = await hmacBase64(A.key, merchant_oid + A.salt + status + total_amount);
  if (expected !== f.get('hash')) return new Response('PAYTR notification failed: bad hash', { status: 400 });
  console.log('Sipariş', merchant_oid, status, total_amount);
  if (status === 'success' && A.test === '1') console.log('Deneme modu: sipariş Printitürk\'e gönderilmedi', merchant_oid);
  if (status === 'success' && A.test !== '1') {
    try { await printiturkeGonder(env, merchant_oid); } catch (e) { console.log('Printitürk hata:', merchant_oid, e.message); }
  }
  if (status === 'success' && env.SIPARISLER) {
    // Çark TL kodu tek kullanımlık: ödeme tamamlanınca kapatılır.
    try {
      const o = JSON.parse((await env.SIPARISLER.get(merchant_oid)) || '{}');
      if (/^CARK/.test(o.kupon || '')) {
        const raw = await env.SIPARISLER.get('cark:' + o.kupon);
        if (raw) await env.SIPARISLER.put('cark:' + o.kupon, JSON.stringify({ ...JSON.parse(raw), kullanildi: merchant_oid }), { expirationTtl: 60 * 60 * 24 * 90 });
      }
    } catch (e3) { console.log('Çark kodu kapatılamadı:', merchant_oid, e3.message); }
  }
  if (status === 'success') {
    try { await siparisMailleri(env, merchant_oid, A.test === '1'); } catch (e2) { console.log('Mail hata:', merchant_oid, e2.message); }
    try { await siparisOdendi(env, merchant_oid); } catch (e4) { console.log('Firestore hata:', merchant_oid, e4.message); }
    try {
      const o = JSON.parse((await env.SIPARISLER.get(merchant_oid)) || '{}');
      const adet = (o.urunler || []).reduce((t, u) => t + (u.qty || 1), 0);
      await bildirimGonder(env, { baslik: `${A.test === '1' ? '[DENEME] ' : ''}Yeni sipariş · ${tl(o.total || Number(total_amount) / 100)}`,
        metin: `${o.name || 'Müşteri'} · ${adet} ürün${o.city ? ' · ' + o.city : ''}`, url: '/yonetim/' });
    } catch (e5) { console.log('Bildirim hata:', merchant_oid, e5.message); }
  }
  // PayTR her durumda OK bekler; aksi halde bildirimi tekrar tekrar gönderir.
  return new Response('OK');
}

// ---- Teslimattan sonra "fotoğrafını paylaş, %10 kazan" maili ----
// Cloudflare'de günde bir kez çalışır (Settings > Triggers > Cron Triggers).
// Ödemeden 10 gün sonra (ürün eline geçmiş olsun diye) bir kez gider.
// İndirim teklifi içerdiği için (ticari ileti) YALNIZCA üyelikte kampanya iznini (bulten) veren müşteriye gider,
// mailde "artık almak istemiyorum" bağlantısı bulunur.
// İzni olmayan müşteriye ise indirimsiz, sadece "ürünü değerlendir" maili gider (29 Kas 2026).
const YORUM_GUN = 10;
async function izinliUye(env, H, email) {
  const r = await fetch(FS + ':runQuery', { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'uyeler' }], where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } }, limit: 1 } }) });
  if (!r.ok) return null;
  const s = (await r.json()).find((x) => x.document);
  if (!s) return null;
  return fsNesne(s.document.fields).bulten === true ? s.document.name.split('/').pop() : null;
}
async function yorumMailleri(env) {
  if (!env.SIPARISLER || !env.RESEND_API_KEY || !env.FIREBASE_SA) return { gonderilen: 0 };
  const H = { 'Authorization': 'Bearer ' + await googleToken(env), 'Content-Type': 'application/json' };
  const simdi = Date.now(), gun = 86400000;
  let cursor, gonderilen = 0;
  do {
    const liste = await env.SIPARISLER.list({ prefix: 'VAELO', cursor });
    for (const k of liste.keys) {
      const raw = await env.SIPARISLER.get(k.name);
      if (!raw) continue;
      let o; try { o = JSON.parse(raw); } catch { continue; }
      if (o.yorumMail || !Array.isArray(o.mail) || !o.mail.includes('musteri')) continue;   // ödenmemiş, denemeler ve zaten gidenler atlanır
      const t = Date.parse(o.odeme || o.odendi || o.created);
      if (!t || simdi - t < YORUM_GUN * gun || simdi - t > (YORUM_GUN + 14) * gun) continue;
      const uid = await izinliUye(env, H, String(o.email || '').trim());
      if (!uid) { o.yorumMail = 'degerlendirme'; try { const u0 = o.urunler && o.urunler[0]; const link = 'https://www.vaelo.com.tr/' + (u0 && u0.id ? 'yorum.html?id=' + encodeURIComponent(u0.id) : ''); const ad0 = e(String(o.name || '').split(' ')[0]); const urun0 = u0 ? e(String(u0.name).replace(/^Vaelo\s+/i, 'VAELO ')) : 'VAELO ürününüz'; await mailAt(env, o.email, 'Ürününüz nasıl? Değerlendirmeniz bizim için değerli · VAELO', mailSablon(`${ad0 ? ad0 + ', ' : ''}ürününüz nasıl?`, `${urun0} birkaç gündür sizinle. Umarız beklediğiniz gibi çıkmıştır.<br><br>Deneyiminizi birkaç cümleyle ve yıldızla paylaşırsanız hem bize hem de yeni müşterilerimize çok yardımcı olursunuz.<br><br><a href="${link}" style="display:inline-block;background:#0A0A0A;color:#F3F1EC;text-decoration:none;padding:14px 26px;font-size:13px;letter-spacing:2px">ÜRÜNÜ DEĞERLENDİR</a><br><br><span style="color:#6B6861;font-size:12px">Bir sorun yaşadıysanız bu maile yanıt vermeniz yeterli; hemen ilgilenelim. Sipariş no: ${e(k.name)}</span>`), 'info@vaelo.com.tr'); o.yorumMail = 'degerlendirme:' + new Date().toISOString(); } catch (err) { console.log('Değerlendirme maili gitmedi:', k.name, err.message); } await env.SIPARISLER.put(k.name, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 60 }); continue; }
      const iptal = `https://vaelo-odeme.vaeloaccessories.workers.dev/abonelik-iptal?u=${encodeURIComponent(uid)}&k=${await iptalImza(env, uid)}`;
      const ad = e(String(o.name || '').split(' ')[0]);
      const urun = o.urunler && o.urunler[0] ? e(String(o.urunler[0].name).replace(/^Vaelo\s+/i, 'VAELO ')) : 'VAELO parçan';
      const wa = 'https://wa.me/905513708320?text=' + encodeURIComponent(`Merhaba, VAELO siparişimin (${k.name}) fotoğrafını gönderiyorum.`);
      try {
        await mailAt(env, o.email, 'Seni VAELO ile görmek isteriz · %10 hediye', mailSablon(`${ad ? ad + ', ' : ''}nasıl yakıştı?`,
          `${urun} birkaç gündür seninle. Umarız ilk günkü kadar seviyorsun.<br><br>` +
          `Üzerindeyken bir fotoğrafını bizimle paylaş, <strong>bir sonraki alışverişinde geçerli %10 indirim kodunu</strong> hemen gönderelim.<br><br>` +
          `<strong>Nasıl paylaşırım?</strong><br>• Bu maile fotoğrafınla yanıt ver, ya da<br>• WhatsApp'tan gönder, ya da<br>• Instagram'da <strong>@vaeloaccessories</strong> hesabını etiketle.<br><br>` +
          `<a href="${wa}" style="display:inline-block;background:#0A0A0A;color:#F3F1EC;text-decoration:none;padding:14px 26px;font-size:13px;letter-spacing:2px">FOTOĞRAFIMI GÖNDER</a><br><br>` +
          `<span style="color:#6B6861;font-size:12px">İstersen birkaç cümlelik yorumunu da ekle; izninle sitemizde paylaşırız. Sipariş no: ${e(k.name)}</span><br><br>` +
          `<span style="color:#6B6861;font-size:11px">Bu maili, üyeliğinizde kampanyalardan haberdar olmayı seçtiğiniz için aldınız. <a href="${iptal}" style="color:#6B6861">Artık almak istemiyorum</a></span>`), 'info@vaelo.com.tr');
        o.yorumMail = new Date().toISOString();
        await env.SIPARISLER.put(k.name, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 60 });
        gonderilen++;
      } catch (err) { console.log('Yorum maili gitmedi:', k.name, err.message); }
    }
    cursor = liste.list_complete ? null : liste.cursor;
  } while (cursor);
  console.log('Yorum maili gönderilen:', gonderilen);
  return { gonderilen };
}

// ---- Sepette ürün bırakan üyeye hatırlatma maili ----
// Saatte bir çalışır (Cloudflare > Settings > Triggers > Cron: "0 * * * *").
// Kime gider: sepetine ürün ekleyip 2 saattir dokunmayan, ödeme yapmamış ve üyelikte
// "kampanyalardan haberdar olmak istiyorum" kutusunu işaretlemiş üyeye. Kişi başı 7 günde en fazla 1 mail.
const SEPET_SAAT = 2, SEPET_EN_GEC_SAAT = 48;
const FS = `https://firestore.googleapis.com/v1/projects/${FB_PROJE}/databases/(default)/documents`;
function fsDeger(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsDeger);
  if ('mapValue' in v) return fsNesne(v.mapValue.fields);
  return null;
}
const fsNesne = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fsDeger(v)]));
const iptalImza = async (env, uid) => (await hmacBase64(String(env.PAYTR_MERCHANT_SALT || 'vaelo'), 'iptal:' + uid)).replace(/[^A-Za-z0-9]/g, '').slice(0, 24);

async function sepetMailleri(env) {
  if (!env.SIPARISLER || !env.RESEND_API_KEY || !env.FIREBASE_SA) return { gonderilen: 0 };
  const tok = await googleToken(env), H = { 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' };
  const simdi = Date.now(), saat = 3600000;
  const r = await fetch(FS + ':runQuery', { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'sepetler' }],
    where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: 'guncel' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: new Date(simdi - SEPET_EN_GEC_SAAT * saat).toISOString() } } },
      { fieldFilter: { field: { fieldPath: 'guncel' }, op: 'LESS_THAN_OR_EQUAL', value: { timestampValue: new Date(simdi - SEPET_SAAT * saat).toISOString() } } },
    ] } },
    limit: 200,
  } }) });
  const satirlar = await r.json();
  if (!r.ok) { console.log('Sepetler okunamadı:', JSON.stringify(satirlar).slice(0, 200)); return { gonderilen: 0 }; }
  // Son günlerde ödeme yapmış e-postalar (yanlışlıkla hatırlatma gitmesin)
  const odeyen = new Set();
  let cursor;
  do {
    const liste = await env.SIPARISLER.list({ prefix: 'VAELO', cursor });
    for (const k of liste.keys) {
      const raw = await env.SIPARISLER.get(k.name); if (!raw) continue;
      try { const o = JSON.parse(raw); if (o.email && Array.isArray(o.mail) && simdi - Date.parse(o.odeme || o.created) < 7 * 24 * saat) odeyen.add(String(o.email).toLowerCase()); } catch {}
    }
    cursor = liste.list_complete ? null : liste.cursor;
  } while (cursor);

  let gonderilen = 0;
  for (const s of satirlar) {
    if (!s.document) continue;
    const d = fsNesne(s.document.fields);
    const email = String(d.email || '').toLowerCase();
    if (!d.uye || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !Array.isArray(d.urunler) || !d.urunler.length) continue;
    if (odeyen.has(email) || await env.SIPARISLER.get('sepetmail:' + email)) continue;
    const ur = await fetch(FS + '/uyeler/' + encodeURIComponent(d.uye), { headers: H });
    if (!ur.ok) continue;
    const uyeBilgi = fsNesne((await ur.json()).fields);
    if (uyeBilgi.bulten !== true) continue;   // izin vermeyen üyeye gönderilmez
    const ad = e(String(d.ad || uyeBilgi.ad || '').split(' ')[0]);
    const iptal = `https://vaelo-odeme.vaeloaccessories.workers.dev/abonelik-iptal?u=${encodeURIComponent(d.uye)}&k=${await iptalImza(env, d.uye)}`;
    const urunler = d.urunler.slice(0, 4).map((u) =>
      `<tr><td style="padding:10px 0;border-bottom:1px solid #eee;width:74px">${u.img ? `<img src="${e(u.img)}" width="60" height="75" alt="" style="display:block;object-fit:cover;background:#DFDBD2">` : ''}</td>` +
      `<td style="padding:10px 0 10px 12px;border-bottom:1px solid #eee">${e(String(u.ad || '').replace(/^Vaelo\s+/i, 'VAELO '))}<br><span style="color:#6B6861;font-size:12px">${u.beden && u.beden !== 'Standart' ? 'Beden: ' + e(u.beden) + ' · ' : ''}${tl(u.fiyat || 0)}</span></td></tr>`).join('');
    try {
      await mailAt(env, email, 'Sepetindeki parçalar seni bekliyor · VAELO', mailSablon(`${ad ? ad + ', ' : ''}seçtiklerin hâlâ burada.`,
        `Sepetine eklediğin parçaları senin için ayırdık. Özel üretim olduğu için siparişin bugün verilirse daha erken yola çıkar.` +
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px">${urunler}</table>` +
        `Kargo ücretsiz · 14 gün içinde iade ve beden değişimi.` +
        dugme(SITE + '/#sepet', 'Siparişi Tamamla') +
        `<span style="color:#6B6861;font-size:12px">Bu maili, üyelikte kampanya e-postalarına izin verdiğin için aldın. <a href="${iptal}" style="color:#6B6861">Bu e-postaları artık almak istemiyorum</a>.</span>`),
        'info@vaelo.com.tr');
      await env.SIPARISLER.put('sepetmail:' + email, new Date().toISOString(), { expirationTtl: 7 * 24 * 3600 });
      gonderilen++;
    } catch (err) { console.log('Sepet maili gitmedi:', email, err.message); }
  }
  console.log('Sepet maili gönderilen:', gonderilen);
  return { gonderilen };
}

// ---- Ödemesi yarım kalan siparişe bilgi maili (11 Kasım 2026) ----
// // Saatte bir (sepet maili ile aynı Cron). Ödeme ekranına geçip 1–48 saattir ödemesi tamamlanmamış siparişe bir kez gider.
// Üye olmayana da gider; indirim/kampanya içermez, yalnızca siparişin durumunu bildirir.
const YARIM_BAS = '2026-11-11T18:30:00+03:00';
async function yarimOdemeMailleri(env) {
  if (!env.SIPARISLER || !env.RESEND_API_KEY) return { gonderilen: 0 };
    const simdi = Date.now(), saat = 3600000, liste = [];
      let cursor;
        do {
            const l = await env.SIPARISLER.list({ prefix: 'VAELO', cursor });
                for (const k of l.keys) {
                      const raw = await env.SIPARISLER.get(k.name); if (!raw) continue;
                            try { liste.push({ oid: k.name, o: JSON.parse(raw) }); } catch {}
                                }
                                    cursor = l.list_complete ? null : l.cursor;
                                      } while (cursor);
                                        const odeyen = new Set(liste.filter((x) => Array.isArray(x.o.mail) && x.o.email).map((x) => String(x.o.email).toLowerCase()));
                                          let gonderilen = 0;
                                            for (const { oid, o } of liste) {
                                                const email = String(o.email || '').toLowerCase(), t = Date.parse(o.created);
                                                    if (o.mail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !Array.isArray(o.urunler) || !o.urunler.length) continue;
                                                        if (!(t >= Date.parse(YARIM_BAS)) || simdi - t < saat || simdi - t > 48 * saat) continue;
                                                            if (odeyen.has(email) || await env.SIPARISLER.get('yarimmail:' + email) || await env.SIPARISLER.get('sepetmail:' + email)) continue;
                                                                const ad = e(String(o.name || '').split(' ')[0]);
                                                                    const satirlar = o.urunler.slice(0, 6).map((u) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${e(String(u.name || '').replace(/^Vaelo\s+/i, 'VAELO '))}<br><span style="color:#6B6861;font-size:12px">${u.size && u.size !== 'Standart' ? 'Beden: ' + e(u.size) + ' · ' : ''}${u.qty || 1} adet</span></td></tr>`).join('');
                                                                        try {
                                                                              await mailAt(env, email, 'Ödemen tamamlanmadı · VAELO', mailSablon(`${ad ? ad + ', ' : ''}siparişin seni bekliyor.`,
                                                                                      `Siparişini oluşturdun ama ödeme adımı tamamlanmadı, bu yüzden siparişin henüz üretime geçmedi.` +
                                                                                              `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px">${satirlar}</table>` +
                                                                                                      `Ödeme sırasında bir sorun yaşadıysan bu maile yanıt verebilir ya da bize ulaşabilirsin.` +
                                                                                                              dugme(SITE + '/#sepet', 'Ödemeyi Tamamla') +
                                                                                                                      `<span style="color:#6B6861;font-size:12px">Sipariş no: ${e(oid)}</span>`),
                                                                                                                              'info@vaelo.com.tr');
                                                                                                                                    await env.SIPARISLER.put('yarimmail:' + email, new Date().toISOString(), { expirationTtl: 7 * 24 * 3600 });
                                                                                                                                          gonderilen++;
                                                                                                                                              } catch (err) { console.log('Yarım ödeme maili gitmedi:', email, err.message); }
                                                                                                                                                }
                                                                                                                                                  console.log('Yarım ödeme maili gönderilen:', gonderilen);
                                                                                                                                                    return { gonderilen };
                                                                                                                                                    }
                                                                                                                                                    // Maildeki "artık almak istemiyorum" bağlantısı: üyenin izni kapatılır.
async function abonelikIptal(url, env) {
  const uid = url.searchParams.get('u') || '', k = url.searchParams.get('k') || '';
  const sayfa = (m) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VAELO</title><body style="margin:0;background:#F3F1EC;font-family:Helvetica,Arial,sans-serif;color:#0A0A0A;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px"><div><div style="font-family:Georgia,serif;font-size:28px;letter-spacing:8px">VAĖLO</div><p style="margin-top:24px">${m}</p><a href="${SITE}" style="color:#0A0A0A">vaelo.com.tr</a></div>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  if (!uid || !env.FIREBASE_SA || k !== await iptalImza(env, uid)) return sayfa('Bağlantı geçersiz. Bize info@vaelo.com.tr adresinden ulaşabilirsiniz.');
  const r = await fetch(FS + '/uyeler/' + encodeURIComponent(uid) + '?updateMask.fieldPaths=bulten&currentDocument.exists=true', {
    method: 'PATCH', headers: { 'Authorization': 'Bearer ' + await googleToken(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { bulten: { booleanValue: false } } }),
  });
  return sayfa(r.ok ? 'Tamam, artık kampanya e-postası almayacaksınız.' : 'Şu an işlem yapılamadı. Bize info@vaelo.com.tr adresinden ulaşabilirsiniz.');
}

// ---- Bayilik başvurusu (bayi.html formu) → sahibine mail (Resend) ----
async function bayiBasvuru(request, env) {
  if (await cokIstek(env, request, 'bayi', 3, 3600)) return json({ ok: false, error: 'Kısa sürede çok fazla başvuru gönderildi. Lütfen daha sonra tekrar deneyin.' }, 429);
  if (!env.RESEND_API_KEY) return json({ ok: false, error: 'Şu an gönderilemedi. Lütfen bize ulaşın: +90 551 370 83 20.' }, 503);
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'Geçersiz istek.' }, 400); }
  if (b.web) return json({ ok: true }); // bot tuzağı
  const d = { ad: clean(b.ad, 40), soyad: clean(b.soyad, 40), firma: clean(b.firma, 80), il: clean(b.il, 40), ilce: clean(b.ilce, 40), tel: clean(b.tel, 20), email: clean(b.email, 100), mesaj: clean(b.mesaj, 1000) };
  if (d.ad.length < 2 || d.soyad.length < 2 || d.il.length < 2 || d.ilce.length < 2 || d.tel.replace(/\D/g, '').length < 10 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) {
    return json({ ok: false, error: 'Lütfen tüm zorunlu alanları doğru doldurun.' }, 400);
  }
  const sahip = env.MAIL_SAHIBI || 'vaeloaccessories@gmail.com';
  const tel = d.tel.replace(/[^\d+]/g, '');
  const wa = '90' + tel.replace(/\D/g, '').replace(/^(90)?0?/, '');
  const satir = (k, v) => v ? `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#6B6861;width:120px">${k}</td><td style="padding:8px 0;border-bottom:1px solid #eee">${v}</td></tr>` : '';
  try {
    await mailAt(env, sahip, `Yeni bayilik başvurusu · ${d.ad} ${d.soyad} · ${d.il}`, mailSablon('Yeni bayilik başvurusu',
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">` +
      satir('Ad Soyad', e(d.ad + ' ' + d.soyad)) + satir('Firma', e(d.firma)) + satir('İl / İlçe', e(d.il + ' / ' + d.ilce)) +
      satir('Telefon', `<a href="tel:${e(tel)}">${e(d.tel)}</a> · <a href="https://wa.me/${e(wa)}">WhatsApp</a>`) +
      satir('E-posta', `<a href="mailto:${e(d.email)}">${e(d.email)}</a>`) + satir('Mesaj', e(d.mesaj)) +
      `</table><br>Bu maile "Yanıtla" dersen cevabın doğrudan başvuran kişiye gider.`), d.email, 'VAELO Bayilik <info@vaelo.com.tr>');
  } catch (err) {
    console.log('Bayi maili gitmedi:', err.message);
    return json({ ok: false, error: 'Şu an gönderilemedi. Lütfen bize ulaşın: +90 551 370 83 20.' }, 502);
  }
  try {
    await mailAt(env, d.email, 'Bayilik başvurunuz alındı · VAELO', mailSablon('Başvurunuz alındı.',
      `Merhaba ${e(d.ad)},<br><br>VAELO bayilik başvurunuz bize ulaştı. Bilgilerinizi inceleyip en kısa sürede sizinle iletişime geçeceğiz.<br><br>Sorunuz olursa bu maile yanıt verebilirsiniz.`), sahip, 'VAELO <info@vaelo.com.tr>');
  } catch (err) { console.log('Başvurana onay maili gitmedi:', err.message); }
  return json({ ok: true });
}

// ---- VAELO Yönetim uygulaması (telefondaki ana ekran uygulaması: vaelo.com.tr/yonetim) ----
// Ödeme onaylanınca telefona bildirim gönderir (Web Push). Ekstra ayar gerekmez:
// bildirim anahtarı ilk kullanımda kendiliğinden üretilip SIPARISLER deposunda saklanır.
const ADMIN_MAIL = 'vaeloaccessories@gmail.com';
const b64uBytes = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)), (c) => c.charCodeAt(0));
const birlestir = (...a) => { const r = new Uint8Array(a.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

async function vapidAnahtar(env) {
  const kayit = await env.SIPARISLER.get('vapid');
  if (kayit) return JSON.parse(kayit);
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const v = { ozel: await crypto.subtle.exportKey('jwk', kp.privateKey), acik: b64url(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))) };
  await env.SIPARISLER.put('vapid', JSON.stringify(v));
  return v;
}

async function yoneticiMi(idToken) {
  const u = await kimlik(idToken).catch(() => null);
  return !!(u && u.email === ADMIN_MAIL && u.emailVerified);
}

// Tek bir telefona şifreli bildirim gönderir (RFC 8291 / 8292).
async function pushAt(env, abone, mesaj) {
  const v = await vapidAnahtar(env);
  const uaAcik = b64uBytes(abone.keys.p256dh), auth = b64uBytes(abone.keys.auth);
  const gecici = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asAcik = new Uint8Array(await crypto.subtle.exportKey('raw', gecici.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaAcik, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ortak = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, gecici.privateKey, 256));
  const enc = new TextEncoder();
  const ikm = await hmac(await hmac(auth, ortak), birlestir(enc.encode('WebPush: info\0'), uaAcik, asAcik, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, birlestir(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, birlestir(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const sifreli = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, birlestir(enc.encode(JSON.stringify(mesaj)), new Uint8Array([2]))));
  const govde = birlestir(salt, new Uint8Array([0, 0, 16, 0, 65]), asAcik, sifreli);
  const ozel = await crypto.subtle.importKey('jwk', v.ozel, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const jwt = b64urlStr(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64urlStr(JSON.stringify({ aud: new URL(abone.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:info@vaelo.com.tr' }));
  const imza = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, ozel, enc.encode(jwt)));
  return fetch(abone.endpoint, { method: 'POST', body: govde, headers: {
    'Authorization': `vapid t=${jwt}.${b64url(imza)}, k=${v.acik}`, 'Content-Encoding': 'aes128gcm',
    'Content-Type': 'application/octet-stream', 'TTL': '86400', 'Urgency': 'high' } });
}

// Kayıtlı bütün telefonlara bildirim; artık geçersiz olan abonelikleri siler.
async function bildirimGonder(env, mesaj) {
  if (!env.SIPARISLER) return 0;
  const liste = await env.SIPARISLER.list({ prefix: 'push:' });
  let n = 0;
  for (const k of liste.keys) {
    try {
      const r = await pushAt(env, JSON.parse(await env.SIPARISLER.get(k.name)), mesaj);
      if (r.status === 404 || r.status === 410) await env.SIPARISLER.delete(k.name);
      else if (r.ok) n++;
      else console.log('Bildirim gitmedi:', r.status, (await r.text()).slice(0, 200));
    } catch (err) { console.log('Bildirim hata:', err.message); }
  }
  return n;
}

// Ödenen siparişi yönetim uygulaması/admin paneli için Firestore'da "Ödendi" yapar
// (çerezi reddeden müşterinin kaydı yoksa kasadaki bilgilerle oluşturur).
async function siparisOdendi(env, oid) {
  if (!env.FIREBASE_SA || !env.SIPARISLER) return;
  const H = { 'Authorization': 'Bearer ' + await googleToken(env), 'Content-Type': 'application/json' };
  const adres = `${FS}/siparisler/${encodeURIComponent(oid)}`;
  let r = await fetch(adres + '?updateMask.fieldPaths=durum&currentDocument.exists=true', { method: 'PATCH', headers: H, body: JSON.stringify({ fields: { durum: { stringValue: 'odendi' } } }) });
  if (r.ok) return;
  const o = JSON.parse((await env.SIPARISLER.get(oid)) || 'null');
  if (!o) return;
  const s = (x) => ({ stringValue: String(x || '') });
  r = await fetch(adres + '?currentDocument.exists=false', { method: 'PATCH', headers: H, body: JSON.stringify({ fields: {
    t: { timestampValue: o.created || new Date().toISOString() }, durum: s('odendi'), toplam: { doubleValue: Number(o.total) || 0 },
    ad: s(o.name), email: s(o.email), tel: s(o.phone), il: s(o.city), ilce: s(o.district), adres: s(o.address), hediye: { booleanValue: !!o.gift }, uid: { nullValue: null },
    urunler: { arrayValue: { values: (o.urunler || []).map((u) => ({ mapValue: { fields: { id: s(u.id), ad: s(u.name), beden: s(u.size), adet: { integerValue: String(u.qty || 1) }, fiyat: { doubleValue: 0 } } } })) } },
  } }) });
  if (!r.ok) console.log('Firestore sipariş kaydı:', r.status, (await r.text()).slice(0, 200));
}

async function yonetim(request, env, yol) {
  if (!env.SIPARISLER) return json({ ok: false, error: 'SIPARISLER yok' }, 503);
  const d = await request.json().catch(() => ({}));
  if (yol === 'anahtar') return json({ ok: true, anahtar: (await vapidAnahtar(env)).acik });
  if (!await yoneticiMi(d.idToken)) return json({ ok: false, error: 'Yetki yok' }, 403);
  if (yol === 'abone') {
    const a = d.abone || {};
    if (!/^https:\/\//.test(a.endpoint || '') || !a.keys || !a.keys.p256dh || !a.keys.auth) return json({ ok: false, error: 'Abonelik hatalı' }, 400);
    const id = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a.endpoint)))).slice(0, 32);
    await env.SIPARISLER.put('push:' + id, JSON.stringify({ endpoint: a.endpoint, keys: { p256dh: a.keys.p256dh, auth: a.keys.auth } }));
    return json({ ok: true });
  }
  if (yol === 'deneme') return json({ ok: true, giden: await bildirimGonder(env, { baslik: 'VAELO Yönetim', metin: 'Bildirimler çalışıyor ✓', url: '/yonetim/' }) });
  if (yol === 'kargo') return kargoMaili(env, d);
  if (yol === 'widget') {
    // Kilit ekranı widget'ının gizli anahtarı (yeni=true ile değişir, eski anahtar çalışmaz olur).
    let k = await env.SIPARISLER.get('widget-anahtar');
    if (!k || d.yeni) { k = b64url(crypto.getRandomValues(new Uint8Array(24))); await env.SIPARISLER.put('widget-anahtar', k); }
    return json({ ok: true, anahtar: k });
  }
  return json({ ok: false }, 404);
}

// ---- Kilit ekranı widget'ı (28 Kasım 2026) ----
// Telefondaki Scriptable widget'ı GET /widget?k=<gizli anahtar> ile bu haftanın (Pazartesi 00:00'dan beri, İstanbul saati)
// ödenen satış toplamını alır. Site + Trendyol, durum: ödendi / kargoda / teslim. Anahtar yönetim uygulamasından alınır.
async function widgetVerisi(url, env) {
  const k = String(url.searchParams.get('k') || '');
  const dogru = env.SIPARISLER && await env.SIPARISLER.get('widget-anahtar');
  if (!dogru || k.length !== dogru.length || k !== dogru) return json({ ok: false, error: 'Yetki yok' }, 403);
  const onbes = await env.SIPARISLER.get('widget-onbellek');
  if (onbes) { const o = JSON.parse(onbes); if (Date.now() - o.zaman < 5 * 60000) return json(o); }
  const TR = 3 * 3600000, simdi = new Date(Date.now() + TR);
  const gun = new Date(Date.UTC(simdi.getUTCFullYear(), simdi.getUTCMonth(), simdi.getUTCDate()) - TR);
  const pazartesi = new Date(gun.getTime() - ((simdi.getUTCDay() + 6) % 7) * 86400000);
  const r = await fetch(`${FS}:runQuery`, { method: 'POST', headers: { 'Authorization': 'Bearer ' + await googleToken(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'siparisler' }], select: { fields: [{ fieldPath: 't' }, { fieldPath: 'durum' }, { fieldPath: 'toplam' }] },
      where: { fieldFilter: { field: { fieldPath: 't' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: pazartesi.toISOString() } } } } }) });
  if (!r.ok) return json({ ok: false, error: 'Firestore ' + r.status }, 502);
  let hafta = 0, adet = 0, bugun = 0;
  for (const s of await r.json()) {
    const f = (s.document || {}).fields; if (!f) continue;
    if (!['odendi', 'kargoda', 'teslim'].includes((f.durum || {}).stringValue)) continue;
    const tutar = Number((f.toplam || {}).doubleValue ?? (f.toplam || {}).integerValue ?? 0) || 0;
    hafta += tutar; adet++;
    if (new Date((f.t || {}).timestampValue || 0) >= gun) bugun += tutar;
  }
  const o = { ok: true, hafta: Math.round(hafta), adet, bugun: Math.round(bugun), zaman: Date.now() };
  await env.SIPARISLER.put('widget-onbellek', JSON.stringify(o), { expirationTtl: 600 });
  return json(o);
}

// ---- Kargoya verildi maili (27 Kasım 2026) ----
// Yönetim uygulamasında site siparişi "Kargoda" yapılınca müşteriye mail gider. Her siparişe 1 kez (tekrar=true ile yeniden).
const KARGO_TAKIP = { aras: (n) => 'https://kargotakip.araskargo.com.tr/mainpage.aspx?code=' + encodeURIComponent(n) };
async function kargoMaili(env, d) {
  if (!env.RESEND_API_KEY) return json({ ok: false, error: 'RESEND_API_KEY yok' }, 503);
  const oid = String(d.no || '');
  const raw = oid ? await env.SIPARISLER.get(oid) : null;
  const o = raw ? JSON.parse(raw) : null;
  const y = d.yedek || {};
  const ad = (o && o.name) || y.ad || '';
  const email = (o && o.email) || y.email;
  if (!email) return json({ ok: false, error: 'Müşteri maili bulunamadı' }, 404);
  if (o && o.kargoMail && !d.tekrar) return json({ ok: true, zaten: true });
  const urunler = o ? o.urunler : (y.urunler || []).map((u) => ({ name: u.ad || '', size: u.beden || 'Standart', qty: u.adet || 1 }));
  const takip = String(d.takip || '').trim();
  const link = takip ? KARGO_TAKIP.aras(takip) : '';
  const satir = urunler.map((u) => `${e(String(u.name).replace(/^Vaelo\s+/i, 'VAELO '))}${u.size && u.size !== 'Standart' ? ' · Beden: ' + e(u.size) : ''} · ${u.qty} adet`).join('<br>');
  await mailAt(env, email, 'Siparişiniz kargoya verildi · VAELO', mailSablon('Siparişiniz yola çıktı.',
    `Merhaba ${e(String(ad).split(' ')[0])},<br><br>Siparişiniz kargoya verildi. Ortalama <strong>1–3 iş günü</strong> içinde adresinize ulaşacaktır.<br><br>` +
    `<div style="background:#F3F1EC;padding:14px 16px;margin:0 0 16px">${satir}</div>` +
    (takip ? `<strong>Kargo takip no:</strong> ${e(takip)}<br><br><a href="${link}" style="display:inline-block;background:#0A0A0A;color:#F3F1EC;text-decoration:none;padding:12px 22px;letter-spacing:1px">KARGOMU TAKİP ET</a><br><br>`
      : `Kargo takip numaranız oluştuğunda ayrıca iletilecektir.<br><br>`) +
    (o ? `<strong>Teslimat adresi</strong><br>${e(o.address)}<br>${e(o.district)} / ${e(o.city)}<br><br>` : '') +
    `<span style="color:#6B6861;font-size:12px">Sipariş no: ${e(oid)}</span><br><br>Teslim alırken paketi kontrol etmenizi öneririz. Sorunuz olursa bu maile yanıt verebilir ya da bize ulaşabilirsiniz.`),
    env.MAIL_SAHIBI || 'vaeloaccessories@gmail.com');
  if (o) { o.kargoMail = new Date().toISOString(); if (takip) o.takip = takip; await env.SIPARISLER.put(oid, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 90 }); }
  return json({ ok: true });
}

// ---- Trendyol siparişleri → yönetim uygulaması (26 Kasım 2026) ----
// 5 dakikada bir (Cron "*/5 * * * *") son 2 günün Trendyol siparişlerine bakar; yeni sipariş gelince bildirim atar
// ve Firestore'a "TY<sipariş no>" olarak yazar. Ayarlar (gizli): TRENDYOL_SATICI_ID, TRENDYOL_API_KEY, TRENDYOL_API_SECRET.
const TY_DURUM = { Created: 'odendi', Picking: 'odendi', Invoiced: 'odendi', Shipped: 'kargoda', AtCollectionPoint: 'kargoda', Delivered: 'teslim', Cancelled: 'iptal', UnSupplied: 'iptal', UnDelivered: 'iptal', Returned: 'iptal' };
async function trendyolKontrol(env) {
  const id = String(env.TRENDYOL_SATICI_ID || '').trim();
  if (!id || !env.TRENDYOL_API_KEY || !env.TRENDYOL_API_SECRET || !env.SIPARISLER || !env.FIREBASE_SA) return;
  const r = await fetch(`https://apigw.trendyol.com/integration/order/sellers/${id}/orders?startDate=${Date.now() - 2 * 86400000}&endDate=${Date.now()}&orderByField=PackageLastModifiedDate&orderByDirection=DESC&size=100`, {
    headers: { 'Authorization': 'Basic ' + btoa(String(env.TRENDYOL_API_KEY).trim() + ':' + String(env.TRENDYOL_API_SECRET).trim()), 'User-Agent': id + ' - SelfIntegration' } });
  if (!r.ok) { console.log('Trendyol hata:', r.status, (await r.text()).slice(0, 200)); return; }
  const H = { 'Authorization': 'Bearer ' + await googleToken(env), 'Content-Type': 'application/json' };
  const s = (x) => ({ stringValue: String(x ?? '') });
  for (const p of (await r.json()).content || []) {
    const no = 'TY' + p.orderNumber, durum = TY_DURUM[p.status] || 'odendi';
    const once = await env.SIPARISLER.get('ty:' + no);
    if (once === p.status) continue;
    const adres = `${FS}/siparisler/${no}`;
    if (!once) {
      const a = p.shipmentAddress || {};
      const w = await fetch(adres, { method: 'PATCH', headers: H, body: JSON.stringify({ fields: {
        t: { timestampValue: new Date(p.orderDate || Date.now()).toISOString() }, durum: s(durum), kaynak: s('trendyol'),
        toplam: { doubleValue: Number(p.totalPrice) || 0 }, ad: s(`${p.customerFirstName || ''} ${p.customerLastName || ''}`.trim()),
        email: s(''), tel: s(''), il: s(a.city), ilce: s(a.district), adres: s(a.fullAddress || a.address1), hediye: { booleanValue: false }, uid: { nullValue: null },
        urunler: { arrayValue: { values: (p.lines || []).map((l) => ({ mapValue: { fields: { id: s(l.merchantSku || l.barcode), ad: s(l.productName), beden: s(l.productSize), adet: { integerValue: String(l.quantity || 1) }, fiyat: { doubleValue: Number(l.price) || 0 } } } })) } },
      } }) });
      if (!w.ok) { console.log('Trendyol Firestore:', no, w.status); continue; }
      if (['odendi'].includes(durum)) await bildirimGonder(env, { baslik: `Trendyol siparişi · ${tl(p.totalPrice)}`, metin: `${p.customerFirstName || 'Müşteri'} · ${(p.lines || []).reduce((t, l) => t + (l.quantity || 1), 0)} ürün${(p.shipmentAddress || {}).city ? ' · ' + p.shipmentAddress.city : ''}`, url: '/yonetim/' });
    } else {
      await fetch(adres + '?updateMask.fieldPaths=durum', { method: 'PATCH', headers: H, body: JSON.stringify({ fields: { durum: s(durum) } }) });
    }
    await env.SIPARISLER.put('ty:' + no, p.status, { expirationTtl: 60 * 60 * 24 * 30 });
  }
}

export default {
  async scheduled(event, env, ctx) {
    if (event.cron === '*/5 * * * *') { ctx.waitUntil(trendyolKontrol(env).catch((err) => console.log('Trendyol:', err.message))); return; }
    ctx.waitUntil(Promise.all([yorumMailleri(env), sepetMailleri(env).catch((err) => console.log('Sepet mailleri:', err.message)), yarimOdemeMailleri(env).catch((err) => console.log('Yarım ödeme mailleri:', err.message))])); },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method === 'POST' && url.pathname === '/odeme') return startPayment(request, env);
    if (request.method === 'POST' && url.pathname === '/paytr-bildirim') return paytrCallback(request, env);
    if (request.method === 'POST' && url.pathname === '/uye-mail') return uyeMail(request, env);
    if (request.method === 'POST' && url.pathname === '/bayi') return bayiBasvuru(request, env);
    if (request.method === 'POST' && url.pathname === '/cark') return carkCevir(request, env);
    if (request.method === 'POST' && url.pathname.startsWith('/yonetim/')) return yonetim(request, env, url.pathname.slice(9));
    if (request.method === 'GET' && url.pathname === '/widget') return widgetVerisi(url, env);
    if (request.method === 'GET' && url.pathname === '/abonelik-iptal') return abonelikIptal(url, env);
    if (request.method === 'GET' && url.pathname === '/surum') return json({ surum: 11, widget: true, kargoMail: true, yonetim: true, trendyol: !!env.TRENDYOL_API_KEY, hediye: HEDIYE_PAKETI, kuponlar: true, paket: true, cark: true });
    if (request.method === 'GET' && url.pathname === '/kupon') {
      // Kod listesi dışarı verilmez; yalnızca girilen tek kodun geçerli olup olmadığı söylenir.
      if (await cokIstek(env, request, 'kupon', 20, 600)) return json({ ok: false }, 429);
      const k = String(url.searchParams.get('kod') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30);
      const kp = await kuponBul(k, env);
      return kp ? json({ ok: true, oran: kp.oran || 0, kargo: !!kp.kargo, vaelo: !!kp.vaelo, kademe: !!kp.kademe, tutar: kp.tutar || 0, min: kp.min || 0 }) : json({ ok: false }, 404);
    }
    return new Response('VAELO ödeme servisi çalışıyor.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  },
};