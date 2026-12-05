/* VAELO Yılbaşı konsepti (DEMO)
 * Şimdilik yalnızca adresin sonuna ?yilbasi=1 eklenince görünür; müşteriler normal siteyi görür.
 * Canlıya almak için aşağıdaki DEMO satırını  var acik = true;  yap.
 * Ana sayfadaki hero yazılarını yılbaşına çevirir, kar efekti + geri sayım ekler,
 * bütçeye göre "Hediye Rehberi" ve "Hediye Kutusu / Kurumsal" bölümlerini ekler.
 */
(function () {
  'use strict';
  var acik = /[?&]yilbasi=1/.test(location.search); // DEMO
  if (!acik) return;
  var HEDEF = new Date('2027-01-01T00:00:00+03:00').getTime();

  var css = '' +
    '#yeniAna .yb-snow{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1}' +
    '#yeniAna .yb-snow i{position:absolute;top:-12px;border-radius:50%;background:#d9d4ca;animation:ybfall linear infinite}' +
    '@keyframes ybfall{to{transform:translateY(110vh) translateX(30px)}}' +
    '#yeniAna .ya-hero2 .ya-h2in{position:relative;z-index:2}' +
    '#yeniAna .yb-cd{display:flex;align-items:flex-end;gap:26px;margin-top:30px;padding-top:22px;border-top:1px solid var(--line)}' +
    '#yeniAna .yb-cd b{display:block;font-family:var(--serif,"Cormorant Garamond",serif);font-weight:400;font-size:42px;line-height:1;color:var(--ink)}' +
    '#yeniAna .yb-cd small{display:block;margin-top:6px;font-size:10px;letter-spacing:.22em;color:var(--mute)}' +
    '#yeniAna .yb-cd span{font-size:13px;color:var(--mute);padding-bottom:4px}' +
    '#yeniAna .ya-stage{position:relative}' +
    '#yeniAna .yb-kurdele{position:absolute;top:18px;right:18px;z-index:3;background:var(--bordo);color:#fff;font-size:11px;letter-spacing:.18em;padding:9px 14px;text-transform:uppercase}' +
    '#yeniAna .yb-rehber{padding:80px 0 30px;background:#fff}' +
    '#yeniAna .yb-tabs{display:flex;flex-wrap:wrap;gap:8px}' +
    '#yeniAna .yb-tabs button{min-height:44px;padding:0 18px;border:1px solid var(--ink);background:#fff;color:var(--ink);font:inherit;font-size:13px;letter-spacing:.04em;cursor:pointer}' +
    '#yeniAna .yb-tabs button.on{background:var(--ink);color:#fff}' +
    '#yeniAna .yb-rehber .ya-card.yb-gizli{display:none}' +
    '#yeniAna .yb-not{margin:18px 0 0;font-size:13px;color:var(--mute)}' +
    '#yeniAna .yb-kutu{background:var(--soft);padding:80px 0}' +
    '#yeniAna .yb-adim{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:34px}' +
    '#yeniAna .yb-adim div{background:#fff;padding:32px}' +
    '#yeniAna .yb-adim em{display:block;font-style:normal;font-family:var(--serif,"Cormorant Garamond",serif);font-size:44px;color:var(--bordo);line-height:1}' +
    '#yeniAna .yb-adim h4{margin:14px 0 8px;font-size:17px;font-weight:500}' +
    '#yeniAna .yb-adim p{margin:0;font-size:14px;line-height:1.6;color:#5a5852}' +
    '#yeniAna .yb-kurum{background:var(--bordo);color:#fff;padding:70px 0}' +
    '#yeniAna .yb-kurum .ya-wrap{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:28px}' +
    '#yeniAna .yb-kurum h2{font-size:clamp(32px,4vw,46px);margin:10px 0 12px;line-height:1.1}' +
    '#yeniAna .yb-kurum p{margin:0;color:#f1e4e6;font-size:15px;line-height:1.6}' +
    '@media(max-width:800px){#yeniAna .yb-adim{grid-template-columns:1fr}#yeniAna .yb-cd{gap:18px}#yeniAna .yb-cd b{font-size:34px}#yeniAna .yb-rehber,#yeniAna .yb-kutu{padding:56px 0 24px}}';

  function q(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function fiyat(card) { var p = q('.ya-pr', card); return p ? parseInt(p.textContent.replace(/[^0-9]/g, ''), 10) || 0 : 0; }

  function kur() {
    var ana = q('#yeniAna'); if (!ana) return;
    var st = el('style'); st.id = 'yilbasi-css'; st.textContent = css; document.head.appendChild(st);

    /* 1) Hero yazıları */
    var hero = q('.ya-hero2', ana);
    if (hero) {
      var eb = q('.ya-eyebrow', hero); if (eb) eb.textContent = 'Yılbaşı Koleksiyonu · 2027';
      var ht = q('.ya-ht', hero); if (ht) ht.textContent = 'Zamanı hediye et.';
      var tx = q('.ya-txt > p:not(.ya-eyebrow)', hero);
      if (tx) tx.textContent = 'Yeni yıla VAELO imzasıyla girin. Seçtiğiniz saat hediye paketinde, notunuzla kapınıza gelsin.';
      var bt = hero.querySelectorAll('.ya-btns a');
      if (bt[0]) { bt[0].textContent = 'Hediye Rehberi'; bt[0].setAttribute('href', '#yb-rehber'); }
      if (bt[1]) { bt[1].textContent = 'Saatleri Keşfet'; bt[1].setAttribute('href', '#saat'); }

      var cd = el('div', 'yb-cd', '<div><b id="yb-g">0</b><small>GÜN</small></div><div><b id="yb-s">00</b><small>SAAT</small></div><div><b id="yb-d">00</b><small>DAKİKA</small></div><span>yeni yıla kaldı</span>');
      var btns = q('.ya-btns', hero); if (btns) btns.parentNode.insertBefore(cd, btns.nextSibling);
      var say = function () {
        var f = Math.max(0, HEDEF - Date.now());
        var g = Math.floor(f / 864e5); f -= g * 864e5;
        var s = Math.floor(f / 36e5); f -= s * 36e5;
        var d = Math.floor(f / 6e4);
        q('#yb-g').textContent = g; q('#yb-s').textContent = ('0' + s).slice(-2); q('#yb-d').textContent = ('0' + d).slice(-2);
      };
      say(); setInterval(say, 30000);

      var stage = q('.ya-stage', hero);
      if (stage) stage.appendChild(el('span', 'yb-kurdele', 'Hediye paketiyle'));

      var kar = el('div', 'yb-snow'); kar.setAttribute('aria-hidden', 'true');
      var az = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!az) for (var i = 0; i < 40; i++) {
        var k = el('i'), b = 3 + (i % 4);
        k.style.cssText = 'left:' + ((i * 37) % 100) + '%;width:' + b + 'px;height:' + b + 'px;opacity:' + (0.45 + (i % 3) * 0.18) +
          ';animation-duration:' + (10 + (i % 7) * 2) + 's;animation-delay:-' + ((i * 1.7) % 16).toFixed(1) + 's';
        kar.appendChild(k);
      }
      hero.insertBefore(kar, hero.firstChild);
    }

    /* 2) Hediye Rehberi (sitedeki gerçek saat kartlarıyla) */
    var kartlar = ana.querySelectorAll('#ya-saat .ya-card');
    if (kartlar.length) {
      var sec = el('section', 'yb-rehber');
      sec.id = 'yb-rehber';
      sec.innerHTML = '<div class="ya-wrap"><div class="ya-head" style="flex-wrap:wrap;gap:18px"><div><p class="ya-eyebrow" style="color:var(--bordo)">Yılbaşı hediye rehberi</p><h2 class="ya-serif">Bütçene göre seç.</h2></div>' +
        '<div class="yb-tabs" role="group" aria-label="Bütçe"><button type="button" class="on" data-b="all">Tümü</button><button type="button" data-b="a">4.000 TL altı</button><button type="button" data-b="b">4.000 – 5.000 TL</button><button type="button" data-b="c">5.000 TL üstü</button></div></div>' +
        '<div class="ya-grid"></div><p class="yb-not">Yılbaşına yetişmesi için 21 Aralık\'a kadar sipariş verin. Tüm siparişlerde kargo bedava.</p></div>';
      var grid = q('.ya-grid', sec);
      Array.prototype.slice.call(kartlar).sort(function (a, b) { return fiyat(a) - fiyat(b); }).forEach(function (c) {
        var k = c.cloneNode(true); var r = q('.ya-rozet', k); if (r) r.remove();
        var ph = q('.ya-ph', k); if (ph) ph.insertBefore(el('span', 'ya-rozet', 'Hediye'), ph.firstChild);
        k.setAttribute('data-f', fiyat(c)); grid.appendChild(k);
      });
      sec.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-b]'); if (!b) return;
        sec.querySelectorAll('.yb-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        grid.querySelectorAll('.ya-card').forEach(function (k) {
          var f = +k.getAttribute('data-f'), m = b.getAttribute('data-b');
          var ok = m === 'all' || (m === 'a' && f < 4000) || (m === 'b' && f >= 4000 && f < 5000) || (m === 'c' && f >= 5000);
          k.classList.toggle('yb-gizli', !ok);
        });
      });
      var tick = q('.ya-ticker', ana);
      (tick || hero).parentNode.insertBefore(sec, (tick || hero).nextSibling);
    }

    /* 3) Hediye kutusu + kurumsal yılbaşı */
    var bayi = q('.ya-bayi', ana);
    if (bayi) {
      var kutu = el('section', 'yb-kutu', '<div class="ya-wrap"><p class="ya-eyebrow" style="color:var(--bordo)">VAELO hediye kutusu</p><h2 class="ya-serif">Üç adımda hazır.</h2><div class="yb-adim">' +
        '<div><em>1</em><h4>Saatini seç</h4><p>Hediye rehberinden bütçene uygun modeli bul.</p></div>' +
        '<div><em>2</em><h4>Hediye paketi ekle</h4><p>Sepette hediye paketini seç, saat şık kutusunda gelsin.</p></div>' +
        '<div><em>3</em><h4>Notunu yaz</h4><p>Sipariş notuna mesajını yaz, kartına yazılıp kutuya eklensin.</p></div></div></div>');
      var kurum = el('section', 'yb-kurum', '<div class="ya-wrap"><div style="flex:1 1 480px;min-width:0"><p class="ya-eyebrow" style="color:#f1e4e6">Kurumsal yılbaşı hediyesi</p><h2 class="ya-serif">Ekibinize yeni yılda VAELO.</h2>' +
        '<p>10–19 adette saat başı 500 TL, 20 adet ve üzerinde saat başı 1.000 TL indirim.</p></div><a class="ya-btn ya-w" href="#iletisim">Bize Ulaşın</a></div>');
      bayi.parentNode.insertBefore(kutu, bayi);
      bayi.parentNode.insertBefore(kurum, bayi);
    }
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', kur) : kur();
})();
