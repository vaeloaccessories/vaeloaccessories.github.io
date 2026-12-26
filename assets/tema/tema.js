/* VAELO teması: menü, arama, filtre, galeri, asistan. Sepet: sepet.js, üyelik: uye.js */
(function () {
  'use strict';
  var $ = function (s, e) { return (e || document).querySelector(s); }, $$ = function (s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var tl = function (n) { return Number(n).toLocaleString('tr-TR') + ' TL'; };
  var kucult = function (s) { return String(s).toLocaleLowerCase('tr-TR'); };

  // Eski ana sayfa bağlantıları (reklamlar, etiketler) yeni sayfalara gider.
  if (location.pathname === '/' || location.pathname === '/index.html') {
    var eski = { saat: '/kol-saati.html', signature: '/kol-saati.html', street: '/kol-saati.html', kadin: '/kadin-saatleri.html', hikaye: '/hikaye.html', iletisim: '/iletisim.html', 'son-kalanlar': '/son-kalanlar.html' };
    var git = function () { var h = location.hash.slice(1); if (eski[h]) location.replace(eski[h]); };
    git(); addEventListener('hashchange', git);
  }
  $$('#anm>div>a').forEach(function (a) { if (a.getAttribute('href') === location.pathname) a.setAttribute('aria-current', 'page'); });
  if (innerWidth < 901) $$('footer details').forEach(function (d) { d.open = false; });

  // sepet sayacı
  function say(s) { try { s = s || JSON.parse(localStorage.getItem('vaelo-sepet') || '[]'); } catch (e) { s = []; } var n = s.reduce(function (t, x) { return t + (x.qty || 0); }, 0), b = $('#sn'); if (b) { b.textContent = n; b.hidden = !n; } }
  say(); document.addEventListener('vaelo:sepet', function (e) { say(e.detail); });

  // pencereler
  var kap = $('#pk'), odak, X = '<button class="ik" data-kapat aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg></button>';
  function kapat() { if (!kap.innerHTML) return; kap.innerHTML = ''; document.body.style.overflow = ''; if (odak && odak.focus) odak.focus({ preventScroll: true }); }
  function panel(b, ic, alt, sol) {
    if (!kap.innerHTML) odak = document.activeElement;
    kap.innerHTML = '<div class="pr" data-kapat></div><aside class="pn ' + (sol ? 'sl' : '') + '" role="dialog" aria-modal="true" aria-label="' + b + '"><div class="bs"><h2>' + b + '</h2>' + X + '</div><div class="ov">' + ic + '</div>' + (alt ? '<div class="al2">' + alt + '</div>' : '') + '</aside>';
    document.body.style.overflow = 'hidden'; $('.pn .ik').focus();
  }
  var URUN = null;
  function bul(q) {
    if (!URUN || !$('#qs')) return;
    var k = kucult(q).trim().split(/\s+/), L = q.trim() ? URUN.filter(function (u) { return k.every(function (x) { return u.t.indexOf(x) >= 0; }); }) : URUN.slice(0, 4);
    $('#qs').innerHTML = '<p class="gri kucuk" style="padding:14px 0 6px">' + (q.trim() ? L.length + ' sonuç' : 'Bunlara bakabilirsiniz') + '</p>' + (L.slice(0, 30).map(function (u) { return '<a class="sr" href="' + esc(u.u) + '"><img class="g" src="' + esc(u.g) + '" alt=""><span>' + esc(u.a) + '</span><span>' + tl(u.f) + '</span></a>'; }).join('') || '<p>Sonuç çıkmadı. Bir renk ya da kasa biçimi yazmayı deneyin.</p>');
  }
  var SSS = window.VAELO_SSS || [];
  var P = {
    menu: function () { panel('Menü', $('#menu-ic').innerHTML, '', 1); },
    ara: function () {
      panel('Ara', '<input id="q" type="search" placeholder="Model veya renk: Regent, yeşil, oval" aria-label="Ara" style="margin-top:12px"><div id="qs" aria-live="polite"></div>'); $('#q').focus();
      if (URUN) return bul('');
      fetch('/urun/liste.json').then(function (r) { return r.json(); }).then(function (d) { URUN = d; bul($('#q') ? $('#q').value : ''); }).catch(function () { if ($('#qs')) $('#qs').textContent = 'Arama şu an açılamadı. Sayfayı yenileyip tekrar deneyin.'; });
    },
    asistan: function (i) {
      panel('VAĖLO Asistan', (i == null ? '<p style="margin-top:14px">Merhaba, ne öğrenmek istersiniz?</p>' : '<p style="margin-top:14px"><strong>' + SSS[i][0] + '</strong></p><p class="cv">' + SSS[i][1] + '</p>') +
        '<div class="so">' + SSS.map(function (x, n) { return n === i ? '' : '<button type="button" data-as="' + n + '">' + x[0] + '</button>'; }).join('') + '</div>', '<a class="btn tam" href="/iletisim.html">Bize ulaşın</a>');
    },
    filtre: function () { filtrePanel(); }
  };

  // liste filtresi
  var iz = $('.iz[data-liste]'), F = { rn: [], ks: [], kd: [], fy: [], ad: [] }, sira = '', adet = 24;
  var FY = { a: ['7.500 TL altı', 0, 7499.99], b: ['7.500 – 8.999 TL', 7500, 8999.99], c: ['9.000 – 10.499 TL', 9000, 10499.99], d: ['10.500 TL ve üzeri', 10500, 1e9] };
  var AD = window.VAELO_FILTRE || {}, kart = iz ? $$('.k', iz) : [];
  kart.forEach(function (k, i) { k._i = i; });
  function uyar(k, haric) {
    return ['rn', 'ks', 'kd', 'ad'].every(function (h) { return h === haric || !F[h].length || F[h].indexOf(k.dataset[h]) >= 0; }) &&
      (haric === 'fy' || !F.fy.length || F.fy.some(function (v) { return +k.dataset.f >= FY[v][1] && +k.dataset.f <= FY[v][2]; }));
  }
  function etiket(h, v) { return h === 'fy' ? FY[v][0] : h === 'ad' ? v : AD[h] && AD[h][v] ? AD[h][v][0] + (h === 'ks' ? ' kasa' : '') : v; }
  function uygula() {
    var L = kart.filter(function (k) { return uyar(k); });
    kart.slice().sort(function (a, b) { return sira === 'az' ? a.dataset.f - b.dataset.f || a._i - b._i : sira === 'cok' ? b.dataset.f - a.dataset.f || a._i - b._i : a._i - b._i; }).forEach(function (k) { iz.appendChild(k); });
    var say2 = 0; $$('.k', iz).forEach(function (k) { var o = L.indexOf(k) >= 0; if (o) say2++; k.classList.toggle('yok', !o || say2 > adet); });
    $('#say').textContent = L.length + ' ürün'; $('#bos').hidden = !!L.length; $('#daha').hidden = L.length <= adet;
    $('#daha p').textContent = L.length + ' üründen ' + Math.min(adet, L.length) + ' tanesi gösteriliyor';
    var se = []; Object.keys(F).forEach(function (h) { F[h].forEach(function (v) { se.push([h, v]); }); });
    $('#sc').innerHTML = se.map(function (x) { return '<button type="button" data-cx="' + x[0] + ':' + esc(x[1]) + '" aria-label="' + esc(etiket(x[0], x[1])) + ' filtresini kaldır">' + esc(etiket(x[0], x[1])) + ' ×</button>'; }).join('') + (se.length ? '<button type="button" data-sil style="background:none;text-decoration:underline">Temizle</button>' : '');
    $$('.cp [data-r]').forEach(function (b) { b.setAttribute('aria-pressed', F.rn.indexOf(b.dataset.r) >= 0); });
  }
  function filtrePanel() {
    var bol = function (h, b, O) {
      return '<div class="fg"><h3>' + b + '</h3>' + Object.keys(O).map(function (v) {
        var n = kart.filter(function (k) { return uyar(k, h) && (h === 'fy' ? +k.dataset.f >= FY[v][1] && +k.dataset.f <= FY[v][2] : k.dataset[h] === v); }).length, on = F[h].indexOf(v) >= 0;
        return n || on ? '<label><input type="checkbox" data-fk="' + h + '" value="' + v + '"' + (on ? ' checked' : '') + '>' + (h === 'rn' ? '<i style="background:' + O[v][1] + '"></i>' : '') + O[v][0] + '<em>' + n + '</em></label>' : '';
      }).join('') + '</div>';
    };
    var y = $('.pn .ov') ? $('.pn .ov').scrollTop : 0;
    panel('Filtrele', bol('fy', 'Fiyat', FY) + bol('rn', 'Kadran rengi', AD.rn) + bol('ks', 'Kasa', AD.ks) + bol('kd', 'Kordon', AD.kd), '<button type="button" class="btn dolu tam" data-kapat>' + kart.filter(function (k) { return uyar(k); }).length + ' ürünü göster</button>');
    $('.pn .ov').scrollTop = y;
  }
  if (iz) {
    var q = new URLSearchParams(location.search); [['model', 'ad'], ['renk', 'rn'], ['kasa', 'ks'], ['kordon', 'kd']].forEach(function (x) { if (q.get(x[0])) F[x[1]] = [q.get(x[0])]; });
    uygula(); $('#sr').onchange = function () { sira = this.value; uygula(); };
  }

  // kayan görsel
  var slr = $('#slr');
  function sln() { return Math.round(slr.scrollLeft / slr.clientWidth); }
  function nok() { var n = sln(); $$('#nok button').forEach(function (b, i) { if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
  if (slr) { nok(); slr.addEventListener('scroll', nok, { passive: true }); }
  var byk = $('#byk'); if (byk) byk.addEventListener('scroll', function () { var n = Math.round(byk.scrollLeft / byk.clientWidth); $$('.kth button').forEach(function (b, i) { if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }, { passive: true });

  // asistan düğmesi telefonda ilk ekranı kapatmasın (ana sayfada hep görünür)
  var as = $('.as'); function asg() { if (as) as.classList.toggle('gz', !$('#slr') && innerWidth < 901 && scrollY < 500); } asg(); addEventListener('scroll', asg, { passive: true });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button,a,[data-kapat]'); if (!t) return; var d = t.dataset;
    if (t.matches('a[href="#sepet"],a[href="#hesap"]')) return kapat();
    if (d.ac) { e.preventDefault(); P[d.ac](); return; }
    if (d.kapat != null) return kapat();
    if (d.as) P.asistan(+d.as);
    if (d.sl) slr.scrollTo({ left: (sln() + +d.sl + 3) % 3 * slr.clientWidth, behavior: 'smooth' });
    if (d.nk) slr.scrollTo({ left: d.nk * slr.clientWidth, behavior: 'smooth' });
    if (d.sk) { $$('#sek button').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); $$('[data-one]').forEach(function (x) { x.hidden = x.dataset.one !== d.sk; }); }
    if (d.gr) byk.scrollTo({ left: d.gr * byk.clientWidth, behavior: 'smooth' });
    if (d.r) { F.rn = F.rn.indexOf(d.r) >= 0 ? F.rn.filter(function (x) { return x !== d.r; }) : F.rn.concat(d.r); adet = 24; uygula(); }
    if (d.cx) { var i = d.cx.indexOf(':'), h = d.cx.slice(0, i), v = d.cx.slice(i + 1); F[h] = F[h].filter(function (x) { return x !== v; }); uygula(); }
    if (d.sil != null) { Object.keys(F).forEach(function (h) { F[h] = []; }); uygula(); }
    if (d.daha != null) { adet += 24; uygula(); }
    if (d.al != null) { var b = $('.info .vs-add'), va = false; if (b) { try { va = JSON.parse(localStorage.getItem('vaelo-sepet') || '[]').some(function (x) { return x.id === $('.info').dataset.id; }); } catch (e2) {} (va ? $('a[href="#sepet"]') : b).click(); var g = $('.vs-sum .vs-go'); if (g) g.click(); } }
  });
  document.addEventListener('change', function (e) { var t = e.target, h = t.dataset && t.dataset.fk; if (!h) return; F[h] = t.checked ? F[h].concat(t.value) : F[h].filter(function (x) { return x !== t.value; }); adet = 24; uygula(); filtrePanel(); });
  document.addEventListener('input', function (e) { if (e.target.id === 'q') bul(e.target.value); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') kapat();
    if (e.key === 'Tab' && $('.pn')) { var L = $$('a[href],button,input,summary', $('.pn')), i = L.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); L[L.length - 1].focus(); } else if (!e.shiftKey && (i === L.length - 1 || i < 0)) { e.preventDefault(); L[0].focus(); } }
  });
})();
