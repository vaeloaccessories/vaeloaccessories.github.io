/* VAELO Yılbaşı / Noel teması (CANLI)
 * 2 Ocak 2027 00:00'a kadar herkese görünür, sonra kendiliğinden kapanır.
 * ?yilbasi=1 ile her zaman açılır, ?yilbasi=0 ile kapalı görülür.
 * Ana sayfa + tüm ürün sayfaları (urun/) bu dosyayı yükler.
 * Ana sayfadaki hero yazılarını yılbaşına çevirir, kar efekti + geri sayım ekler,
 * bütçeye göre "Hediye Rehberi" ve "Hediye Kutusu / Kurumsal" bölümlerini ekler.
 */
(function () {
  'use strict';
  var BITIS = new Date('2027-01-02T00:00:00+03:00').getTime();
  var acik = /[?&]yilbasi=1/.test(location.search) || (Date.now() < BITIS && !/[?&]yilbasi=0/.test(location.search));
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
    var ana = q('#yeniAna');
    if (!ana) { if (q('main .info[data-id]')) urun(); return; }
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
        '<div class="ya-grid"></div><p class="yb-not">' + (new Date() < new Date(2026, 11, 22) ? 'Yılbaşına yetişmesi için 21 Aralık\'a kadar sipariş verin. ' : '') + 'Tüm siparişlerde kargo bedava.</p></div>';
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
    noel(ana, hero);
    anaPaket(ana);
  }

  /* ---------- NOEL SÜSLERİ ---------- */
  var YESIL = '#1f4d3a', YESIL2 = '#2f6b4f', BORDO = '#6e1a26', GUMUS = '#c9ccd1';
  var ncss = '' +
    '.yb-isik{position:absolute;left:0;right:0;top:100%;height:34px;pointer-events:none;z-index:5}' +
    '.yb-isik svg{width:100%;height:34px;display:block}' +
    '.yb-isik circle{animation:ybyan 1.6s ease-in-out infinite}' +
    '@keyframes ybyan{0%,100%{opacity:1}50%{opacity:.25}}' +
    '#yeniAna .ya-hero2{padding-top:calc(var(--bar,0px) + 230px)!important}' +
    '#yeniAna .yb-dal{position:absolute;top:0;width:min(26vw,300px);pointer-events:none;z-index:2}' +
    '#yeniAna .yb-dal.l{left:0}#yeniAna .yb-dal.r{right:0;transform:scaleX(-1)}' +
    '#yeniAna .yb-top{position:absolute;top:0;pointer-events:none;z-index:2;transform-origin:50% 0;animation:ybsal 4s ease-in-out infinite}' +
    '@keyframes ybsal{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}' +
    '#yeniAna .yb-snow svg{position:absolute;top:-30px;animation:ybfall linear infinite}' +
        '#yeniAna .yb-kar-ust{position:absolute;left:0;right:0;top:0;height:22px;pointer-events:none;z-index:3}' +
    '#yeniAna .yb-kar-ust svg{width:100%;height:22px;display:block}' +
    '#yeniAna .yb-rehber,#yeniAna .yb-kutu,#yeniAna .yb-kurum{position:relative;overflow:hidden}' +
    '#yeniAna .yb-desen{position:absolute;inset:0;pointer-events:none;opacity:.07}' +
    '#yeniAna .yb-rehber .ya-wrap,#yeniAna .yb-kutu .ya-wrap,#yeniAna .yb-kurum .ya-wrap{position:relative;z-index:1}' +
    '#yeniAna .yb-rehber .ya-ph{position:relative}' +
    '#yeniAna .yb-fiyonk{position:absolute;top:-2px;right:-2px;width:70px;height:70px;pointer-events:none;z-index:2}' +
    '#yeniAna .yb-kutu-svg{width:190px;height:auto;flex:0 0 auto;pointer-events:none}' +
    '@media(max-width:900px){#yeniAna .ya-hero2{padding-top:calc(var(--bar,0px) + 150px)!important}}' +
    '@media(max-width:800px){#yeniAna .yb-dal{width:38vw}#yeniAna .yb-top{display:none}#yeniAna .yb-top.m{display:block}#yeniAna .yb-kutu-svg{display:none}}' +
    '@media(prefers-reduced-motion:reduce){.yb-isik circle,#yeniAna .yb-top,#yeniAna .yb-snow svg{animation:none}}';

  function dalSvg() {
    var g = '';
    function dal(x0, y0, uz, aci, kal) {
      var r = aci * Math.PI / 180, dx = Math.cos(r), dy = Math.sin(r);
      g += '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + (x0 + dx * uz).toFixed(1) + '" y2="' + (y0 + dy * uz).toFixed(1) + '" stroke="#4a3a2a" stroke-width="' + kal + '" stroke-linecap="round"/>';
      for (var t = 6; t < uz; t += 5) {
        var px = x0 + dx * t, py = y0 + dy * t, n = 26 * (1 - t / uz) + 8;
        [-1, 1].forEach(function (s, j) {
          var a = r + s * 0.95 + (t % 3 - 1) * 0.08, c = (t + j) % 3 ? YESIL : YESIL2;
          g += '<line x1="' + px.toFixed(1) + '" y1="' + py.toFixed(1) + '" x2="' + (px + Math.cos(a) * n).toFixed(1) + '" y2="' + (py + Math.sin(a) * n).toFixed(1) + '" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>';
        });
      }
    }
    dal(-10, -10, 300, 18, 3); dal(-10, -10, 210, 48, 2.6); dal(60, 10, 150, 5, 2); dal(10, 40, 120, 70, 2);
    var top = '';
    [[150, 70, BORDO], [228, 88, GUMUS], [92, 124, BORDO]].forEach(function (b) {
      top += '<line x1="' + b[0] + '" y1="' + (b[1] - 30) + '" x2="' + b[0] + '" y2="' + (b[1] - 12) + '" stroke="#9a948a" stroke-width="1"/><rect x="' + (b[0] - 4) + '" y="' + (b[1] - 14) + '" width="8" height="5" fill="#b9b4aa"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="11" fill="' + b[2] + '"/><circle cx="' + (b[0] - 4) + '" cy="' + (b[1] - 4) + '" r="3" fill="#fff" opacity=".55"/>';
    });
    var berry = '';
    [[40, 36], [47, 42], [38, 46], [178, 40], [185, 34]].forEach(function (b) { berry += '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="5" fill="#a3172a"/>'; });
    return '<svg viewBox="0 0 360 240" aria-hidden="true">' + g + top + berry + '</svg>';
  }
  function topSvg(renk, ip) {
    return '<svg width="54" height="' + (ip + 64) + '" viewBox="0 0 54 ' + (ip + 64) + '" aria-hidden="true"><line x1="27" y1="0" x2="27" y2="' + ip + '" stroke="#b5afa4" stroke-width="1"/>' +
      '<rect x="20" y="' + ip + '" width="14" height="9" rx="2" fill="#bdb8ae"/><circle cx="27" cy="' + (ip + 32) + '" r="24" fill="' + renk + '"/>' +
      '<path d="M5 ' + (ip + 28) + ' Q27 ' + (ip + 40) + ' 49 ' + (ip + 28) + '" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none"/>' +
      '<path d="M4 ' + (ip + 38) + ' Q27 ' + (ip + 50) + ' 50 ' + (ip + 38) + '" stroke="#fff" stroke-opacity=".2" stroke-width="2" fill="none"/>' +
      '<circle cx="18" cy="' + (ip + 22) + '" r="6" fill="#fff" opacity=".45"/></svg>';
  }
  function kristal(b, renk) {
    var k = '';
    for (var i = 0; i < 6; i++) {
      k += '<g transform="rotate(' + i * 60 + ' 12 12)"><line x1="12" y1="12" x2="12" y2="1" /><line x1="12" y1="5" x2="9" y2="2.5"/><line x1="12" y1="5" x2="15" y2="2.5"/></g>';
    }
    return '<svg width="' + b + '" height="' + b + '" viewBox="0 0 24 24" fill="none" stroke="' + renk + '" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">' + k + '</svg>';
  }
  function desen(renk) {
    var d = el('div', 'yb-desen'); d.setAttribute('aria-hidden', 'true');
    var s = kristal(36, renk).replace('<svg ', '<svg x="0" y="0" ');
    d.style.backgroundImage = 'url("data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140">' +
      s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('x="0" y="0"', 'x="20" y="20"') +
      kristal(22, renk).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" x="95" y="90" ') + '</svg>') + '")';
    return d;
  }

  function noel(ana, hero) {
    var st = el('style'); st.textContent = ncss; document.head.appendChild(st);

    /* yılbaşı ışıkları: menünün altında */
    var hd = q('header');
    if (hd) {
      if (getComputedStyle(hd).position === 'static') hd.style.position = 'relative';
      var isik = el('div', 'yb-isik'); isik.setAttribute('aria-hidden', 'true');
      var w = 1600, n = 40, svg = '<svg viewBox="0 0 ' + w + ' 34" preserveAspectRatio="none"><path d="';
      for (var i = 0; i <= n; i++) { var x = i * w / n; svg += (i ? ' Q' + (x - w / n / 2) + ' 22 ' : 'M') + x + ' 4'; }
      svg += '" stroke="#2b2b2b" stroke-width="1.5" fill="none"/>';
      var renk = ['#e6343f', '#f2c14e', '#3fbf6a', '#4aa3f0', '#ffffff'];
      for (var j = 0; j < n; j++) {
        var cx = j * w / n + w / n / 2;
        svg += '<rect x="' + (cx - 2.5) + '" y="11" width="5" height="5" fill="#333"/><circle cx="' + cx + '" cy="21" r="5.5" fill="' + renk[j % 5] + '" style="animation-delay:-' + (j % 5) * 0.32 + 's"/>';
      }
      isik.innerHTML = svg + '</svg>';
      hd.appendChild(isik);
    }

    if (hero) {
      /* çam dalları köşelerde */
      var l = el('div', 'yb-dal l', dalSvg()), r = el('div', 'yb-dal r', dalSvg());
      hero.appendChild(l); hero.appendChild(r);
      /* asılı Noel topları */
      var ust = 0;
      if (hd) ust = Math.max(0, Math.round(hd.getBoundingClientRect().bottom - hero.getBoundingClientRect().top));
      l.style.top = r.style.top = ust + 'px';
      var mob = window.innerWidth <= 800;
      (mob ? [[84, YESIL, 14]] : [[33, BORDO, 110], [50, YESIL, 18], [76, GUMUS, 20], [44, GUMUS, 60], [96, BORDO, 120]]).forEach(function (t, i) {
        var e = el('div', 'yb-top m', topSvg(t[1], t[2]));
        e.style.left = t[0] + '%'; e.style.top = ust + 'px'; e.style.animationDelay = '-' + i * 0.9 + 's';
        hero.appendChild(e);
      });
      /* daha belirgin kar taneleri */
      var kar = q('.yb-snow', hero);
      if (kar) for (var k = 0; k < 22; k++) {
        var wrap = el('span'); wrap.innerHTML = kristal(10 + (k % 4) * 5, k % 3 ? '#b8c6d3' : '#cfd8e0');
        var sv = wrap.firstChild;
        sv.style.left = ((k * 53 + 7) % 100) + '%'; sv.style.animationDuration = (12 + (k % 5) * 3) + 's';
        sv.style.animationDelay = '-' + ((k * 2.3) % 18).toFixed(1) + 's';
        kar.appendChild(sv);
      }
    }

    /* şeridin üstüne kar birikintisi */
    var tick = q('.yb-kurum', ana);
    if (tick) {
      var ku = el('div', 'yb-kar-ust'); ku.setAttribute('aria-hidden', 'true');
      var p = 'M0 0 L0 8';
      for (var x2 = 0; x2 <= 1600; x2 += 40) p += ' Q' + (x2 + 20) + ' ' + (x2 % 80 ? 22 : 16) + ' ' + (x2 + 40) + ' ' + (x2 % 120 ? 8 : 11);
      ku.innerHTML = '<svg viewBox="0 0 1600 22" preserveAspectRatio="none"><path d="' + p + ' L1600 0 Z" fill="#ffffff"/></svg>';
      tick.appendChild(ku);
    }

    /* rehber kartlarına fiyonk + kar deseni */
    var reh = q('#yb-rehber');
    if (reh) {
      reh.insertBefore(desen('%231f4d3a'.replace('%23', '#')), reh.firstChild);
      reh.querySelectorAll('.ya-ph').forEach(function (ph) {
        ph.insertAdjacentHTML('beforeend', '<svg class="yb-fiyonk" viewBox="0 0 70 70" aria-hidden="true"><path d="M20 0 L70 50 L70 64 L6 0 Z" fill="' + BORDO + '"/>' +
          '<path d="M44 20 q-16 -16 -6 -18 q8 0 6 18 z" fill="#8c2433"/><path d="M44 20 q16 -8 18 2 q-2 8 -18 -2 z" fill="#8c2433"/><circle cx="44" cy="20" r="4" fill="#5a121d"/></svg>');
      });
      var rz = reh.querySelectorAll('.ya-rozet'); rz.forEach(function (z) { z.textContent = 'Noel hediyesi'; z.style.background = YESIL; });
    }
    var kutu = q('.yb-kutu', ana);
    if (kutu) {
      kutu.insertBefore(desen(BORDO), kutu.firstChild);
      var kw = q('.yb-kurum .ya-wrap', ana), kb = kw && q('.ya-btn', kw);
      if (kb) kb.insertAdjacentHTML('beforebegin', '<svg class="yb-kutu-svg" viewBox="0 0 260 220" aria-hidden="true"><rect x="40" y="90" width="180" height="130" fill="#0a0a0a"/><rect x="30" y="70" width="200" height="32" fill="#161616"/>' +
        '<rect x="118" y="70" width="24" height="150" fill="' + BORDO + '"/><path d="M130 70 q-60 -70 -70 -20 q0 20 70 20z" fill="#8c2433"/><path d="M130 70 q60 -70 70 -20 q0 20 -70 20z" fill="#8c2433"/>' +
        '<circle cx="130" cy="68" r="9" fill="#5a121d"/><text x="130" y="170" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="22" letter-spacing="6" fill="#fff">VAĖLO</text></svg>');
    }
    var kurum = q('.yb-kurum', ana);
    if (kurum) kurum.insertBefore(desen('#ffffff'), kurum.firstChild);
  }

  /* ---------- ÜRÜN SAYFALARI ---------- */
  function urun() {
    var st = el('style'); st.textContent = '' +
      'body{position:relative}' +
      '.yb-isik2{position:relative;height:34px;margin-top:-6px;pointer-events:none;overflow:hidden}' +
      '.yb-isik2 svg{width:100%;height:34px;display:block}' +
      '.yb-isik2 circle{animation:ybyan 1.6s ease-in-out infinite}@keyframes ybyan{0%,100%{opacity:1}50%{opacity:.25}}' +
      '.yb-dal2{position:absolute;top:0;width:min(16vw,200px);pointer-events:none;z-index:3}.yb-dal2.l{left:0}.yb-dal2.r{right:0;transform:scaleX(-1)}' +
      '.yb-kar2{position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden}' +
      '.yb-kar2 svg{position:absolute;top:-30px;animation:ybfall2 linear infinite;opacity:.8}@keyframes ybfall2{to{transform:translateY(110vh) translateX(30px) rotate(90deg)}}' +
      'main .gallery{position:relative}' +
      '.yb-g-rozet{position:absolute;top:14px;left:14px;z-index:2;background:#1f4d3a;color:#fff;font-size:11px;letter-spacing:.16em;text-transform:uppercase;padding:7px 11px;pointer-events:none}' +
      '.yb-g-fiyonk{position:absolute;top:0;right:0;width:92px;height:92px;z-index:2;pointer-events:none}' +
      '.yb-hediye{display:flex;gap:14px;align-items:center;margin:16px 0;padding:14px 16px;background:#6e1a26;color:#fff;font-size:13px;line-height:1.55}' +
      '.yb-hediye svg{flex:0 0 auto}.yb-hediye b{display:block;font-weight:500;letter-spacing:.04em}' +
      '.more{position:relative}' +
      '@media(max-width:800px){.yb-dal2{width:24vw}.yb-g-fiyonk{width:70px;height:70px}}' +
      '@media(prefers-reduced-motion:reduce){.yb-isik2 circle,.yb-kar2 svg{animation:none}}';
    document.head.appendChild(st);

    var hd = q('header');
    if (hd) {
      var w = 1600, n = 40, svg = '<svg viewBox="0 0 ' + w + ' 34" preserveAspectRatio="none" aria-hidden="true"><path d="';
      for (var i = 0; i <= n; i++) { var x = i * w / n; svg += (i ? ' Q' + (x - w / n / 2) + ' 22 ' : 'M') + x + ' 4'; }
      svg += '" stroke="#2b2b2b" stroke-width="1.5" fill="none"/>';
      var renk = ['#e6343f', '#f2c14e', '#3fbf6a', '#4aa3f0', '#c9ccd1'];
      for (var j = 0; j < n; j++) { var cx = j * w / n + w / n / 2; svg += '<rect x="' + (cx - 2.5) + '" y="11" width="5" height="5" fill="#333"/><circle cx="' + cx + '" cy="21" r="5.5" fill="' + renk[j % 5] + '" style="animation-delay:-' + (j % 5) * 0.32 + 's"/>'; }
      var isik = el('div', 'yb-isik2', svg + '</svg>');
      hd.parentNode.insertBefore(isik, hd.nextSibling);
      var l = el('div', 'yb-dal2 l', dalSvg()), r = el('div', 'yb-dal2 r', dalSvg());
      var ut = Math.round(hd.getBoundingClientRect().bottom + window.scrollY) + 'px';
      l.style.top = r.style.top = ut;
      document.body.appendChild(l); document.body.appendChild(r);
    }

    var kar = el('div', 'yb-kar2'); kar.setAttribute('aria-hidden', 'true');
    if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      for (var k = 0; k < 26; k++) {
        var wr = el('span'); wr.innerHTML = kristal(9 + (k % 4) * 5, k % 3 ? '#b8c6d3' : '#cfd8e0');
        var sv = wr.firstChild;
        sv.style.left = ((k * 53 + 7) % 100) + '%'; sv.style.animationDuration = (12 + (k % 5) * 3) + 's'; sv.style.animationDelay = '-' + ((k * 2.3) % 18).toFixed(1) + 's';
        kar.appendChild(sv);
      }
    }
    document.body.appendChild(kar);

    var gal = q('main .gallery');
    if (gal) {
      gal.appendChild(el('span', 'yb-g-rozet', 'Noel hediyesi'));
      gal.insertAdjacentHTML('beforeend', '<svg class="yb-g-fiyonk" viewBox="0 0 70 70" aria-hidden="true"><path d="M20 0 L70 50 L70 64 L6 0 Z" fill="' + BORDO + '"/>' +
        '<path d="M44 20 q-16 -16 -6 -18 q8 0 6 18 z" fill="#8c2433"/><path d="M44 20 q16 -8 18 2 q-2 8 -18 -2 z" fill="#8c2433"/><circle cx="44" cy="20" r="4" fill="#5a121d"/></svg>');
    }
    var buy = q('main .info .buy');
    if (buy) {
      var h = el('div', 'yb-hediye', '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="16" width="28" height="20" fill="#0a0a0a"/><rect x="4" y="11" width="32" height="7" fill="#161616"/><rect x="18" y="11" width="4" height="25" fill="#fff"/><path d="M20 11 q-10 -12 -12 -4 q0 4 12 4z M20 11 q10 -12 12 -4 q0 4 -12 4z" fill="#fff"/></svg>' +
        '<div><b>Yılbaşına yetişsin</b>21 Aralık\'a kadar sipariş verin. Sepette hediye paketini seçin, notunuzla gönderelim.</div>');
      buy.parentNode.insertBefore(h, buy);
    }
    urunPaket();
  }

  /* ---------- NOEL 2'Lİ PAKETLER ---------- */
  var TRH = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'c', 'Ğ': 'g', 'Ö': 'o', 'Ş': 's', 'Ü': 'u', 'Ė': 'e', 'ė': 'e' };
  function slug(p) {
    return String(p.name).replace(/^vaelo\s+/i, '').trim().replace(/[^\x00-\x7F]/g, function (c) { return TRH[c] || ''; }).toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + p.id;
  }
  function tl(n) { return '₺' + Number(n).toLocaleString('tr-TR'); }
  function paketler(cb) {
    fetch('/products.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      cb((d.products || []).filter(function (p) { return p.grup === 'noel' && p.noel && !p.gizli; }));
    }).catch(function () {});
  }
  var pcss = '' +
    '.yb-pk{background:#0a0a0a;color:#fff;padding:80px 0;position:relative;overflow:hidden}' +
    '.yb-pk .ya-wrap{position:relative;z-index:1}' +
    '.yb-pk-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}' +
    '.yb-pk-k{display:flex;flex-direction:column;gap:12px;color:#fff;text-decoration:none}' +
    '.yb-pk-ph{position:relative;background:#fff;aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:18px 10px 40px;box-sizing:border-box;gap:4px}' +
    '.yb-pk-ph img{width:48%!important;height:100%!important;max-width:none!important;object-fit:contain!important;display:block}' +
    '.yb-pk-av{position:absolute;bottom:12px;left:12px;background:#6e1a26;color:#fff;font-size:11px;letter-spacing:.12em;padding:6px 10px;text-transform:uppercase}' +
    '.yb-pk-k h3{margin:4px 0 0;font-size:16px;font-weight:400;letter-spacing:.02em}' +
    '.yb-pk-s{margin:0;font-size:13px;color:#a9a59c}' +
    '.yb-pk-f{display:flex;gap:10px;align-items:baseline;font-size:16px}.yb-pk-f s{color:#8a8780;font-size:14px}' +
    '.yb-pk-b{display:block;margin-top:4px;text-align:center;border:1px solid #fff;padding:14px!important;line-height:1.2;font-size:12px;letter-spacing:.2em;text-transform:uppercase}' +
    '.yb-pk-k:hover .yb-pk-b{background:#fff;color:#0a0a0a}' +
    '.yb-pk-u{display:flex;gap:14px;align-items:center;margin:12px 0 16px;padding:14px 16px;border:1px solid #1f4d3a;color:inherit;text-decoration:none;font-size:13px;line-height:1.5}' +
    '.yb-pk-u img{width:54px;height:54px;object-fit:contain;background:#f4f3f0;flex:0 0 auto}.yb-pk-u b{display:block;font-weight:500;color:#1f4d3a}' +
    '@media(max-width:1000px){.yb-pk-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '@media(max-width:560px){.yb-pk-grid{grid-template-columns:1fr}.yb-pk{padding:56px 0}}';
  function pkStil() { if (q('#yb-pk-css')) return; var st = el('style'); st.id = 'yb-pk-css'; st.textContent = pcss; document.head.appendChild(st); }

  function anaPaket(ana) {
    paketler(function (list) {
      if (!list.length) return;
      pkStil();
      var sec = el('section', 'yb-pk'); sec.id = 'noel-paket';
      var kart = list.map(function (p) {
        var imgs = (p.images || []).slice(0, 2).map(function (u) { return '<img src="' + u + '" alt="" loading="lazy" referrerpolicy="no-referrer">'; }).join('');
        var n = p.noel, ad = (n.tema || '') + ' çift';
        return '<a class="yb-pk-k" href="/urun/' + slug(p) + '.html"><div class="yb-pk-ph">' + imgs + '<span class="yb-pk-av">' + tl(p.noel.normal - p.price).replace('₺', '') + ' TL avantaj</span></div>' +
          '<h3>' + ad + '</h3><p class="yb-pk-s">Erkek: ' + (n.erkek || '') + ' · Kadın: ' + (n.kadin || '') + '</p><div class="yb-pk-f"><span>' + tl(p.price) + '</span><s>' + tl(p.noel.normal) + '</s></div><span class="yb-pk-b">Paketi İncele</span></a>';
      }).join('');
      sec.innerHTML = '<div class="ya-wrap"><div class="ya-head"><div><p class="ya-eyebrow" style="color:#cfcac0">Noel\'e özel · erkek + kadın</p><h2 class="ya-serif" style="color:#fff">Çift saat paketleri.</h2></div>' +
        '<p style="margin:0;max-width:380px;font-size:14px;line-height:1.6;color:#cfcac0">Aynı renkte iki saat, tek kutu: biri sana, biri sevdiğine. Ayrı ayrı almaktan %25\'e varan oranda daha uygun.</p></div><div class="yb-pk-grid">' + kart + '</div></div>';
      sec.insertBefore(desen('#ffffff'), sec.firstChild);
      var reh = q('#yb-rehber', ana);
      if (reh) reh.parentNode.insertBefore(sec, reh); else return;
    });
  }

  function urunPaket() {
    var info = q('main .info[data-id]'); if (!info) return;
    var id = info.getAttribute('data-id');
    paketler(function (list) {
      var p = list.filter(function (x) { return x.noel.ids.indexOf(id) >= 0; })[0];
      if (!p) return;
      pkStil();
      var ad = (p.noel.tema || '') + ' çift: ' + p.noel.erkek + ' + ' + p.noel.kadin;
      var a = el('a', 'yb-pk-u', '<img src="' + (p.images[0] || '') + '" alt="" referrerpolicy="no-referrer"><div><b>Bu saat Noel çift paketinde</b>' + ad + ' · ' + tl(p.price) + ' (' + tl(p.noel.normal - p.price).replace('₺', '') + ' TL avantaj) →</div>');
      a.href = '/urun/' + slug(p) + '.html';
      var h = q('.yb-hediye'); (h || q('main .info .buy') || info.lastChild).parentNode.insertBefore(a, (h ? h.nextSibling : null));
    });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', kur) : kur();
})();

/* VAELO Yılbaşı indirimi (YILBASI15): tüm saatlerde %15, 31 Aralık 2026 23:59'a kadar.
 * Şerit yalnızca kasa (Cloudflare Worker) kodu kabul ediyorsa görünür; kod kasada yoksa hiç çıkmaz.
 * Tıklanınca kod sepete kendiliğinden eklenir (sepet.js "vaelo:kupon" olayını dinler).
 */
(function () {
  'use strict';
  var KOD = 'YILBASI15';
  if (Date.now() > new Date('2026-12-31T23:59:59+03:00').getTime()) return;
  var ANAHTAR = 'vaelo-yb15-kapat';
  try { if (sessionStorage.getItem(ANAHTAR)) return; } catch (e) {}
  function kur() {
    // Kasaya oturum başına yalnızca 1 kez sorulur (kasada istek sınırı var).
    var hafiza = null; try { hafiza = sessionStorage.getItem('vaelo-yb15-ok'); } catch (e) {}
    (hafiza ? Promise.resolve({ ok: hafiza === '1' }) : fetch('https://vaelo-odeme.vaeloaccessories.workers.dev/kupon?kod=' + KOD).then(function (r) { return r.ok ? r.json() : { ok: false }; }).then(function (d) { try { sessionStorage.setItem('vaelo-yb15-ok', d && d.ok ? '1' : '0'); } catch (e) {} return d; })).then(function (d) {
      if (!d || !d.ok || document.getElementById('yb15')) return;
      var st = document.createElement('style');
      st.textContent = '#yb15{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;background:#5c1520;color:#F3F1EC;font:400 12px/1.5 Jost,Helvetica,Arial,sans-serif;letter-spacing:.08em;padding:9px 40px 9px 14px;text-align:center;position:relative;z-index:50}' +
        '#yb15 b{font-weight:500;letter-spacing:.16em}#yb15 button.u{background:#F3F1EC;color:#5c1520;border:0;font:500 11px Jost,Helvetica,Arial,sans-serif;letter-spacing:.16em;padding:6px 12px;cursor:pointer}' +
        '#yb15 button.x{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:0;color:#F3F1EC;font-size:20px;line-height:1;cursor:pointer;padding:4px}';
      document.head.appendChild(st);
      var bar = document.createElement('div');
      bar.id = 'yb15';
      bar.setAttribute('role', 'note');
      bar.innerHTML = '<span>Yılbaşı indirimi · Tüm saatlerde <b>%15</b> · Kod: <b>' + KOD + '</b> · 31 Aralık\'a kadar</span><button type="button" class="u">KODU UYGULA</button><button type="button" class="x" aria-label="Kapat">×</button>';
      bar.querySelector('.u').onclick = function () {
        try { localStorage.setItem('vaelo-kupon', KOD); } catch (e) {}
        document.dispatchEvent(new CustomEvent('vaelo:kupon', { detail: { kod: KOD } }));
        this.textContent = '✓ SEPETE UYGULANDI';
      };
      bar.querySelector('.x').onclick = function () { try { sessionStorage.setItem(ANAHTAR, '1'); } catch (e) {} bar.remove(); };
      document.body.insertBefore(bar, document.body.firstChild);
    }).catch(function () {});
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', kur) : kur();
})();
