// ponytail: derleme adimi yok; ortak ust serit ve altbilgi bu betikle yazilir (her sayfada <body> basinda).
(function () {
  var sayfalar = [['antibiyotik', 'Antibiyotik'], ['profilaksi', 'Profilaksi'], ['anestezi', 'Lokal anestezi'], ['florur', 'Florür'], ['akesici', 'Ağrı kesici'], ['antifungal', 'Antifungal - Antiviral'], ['acil', 'Acil ilaçlar'], ['gebelik', 'Gebelik - Emzirme'], ['bobrek', 'Böbrek - Karaciğer']];
  var burasi = location.pathname.split('/').pop().replace('.html', '');
  var baglar = sayfalar.map(function (s) {
    return '<a href="./' + s[0] + '.html"' + (s[0] === burasi ? ' aria-current="page"' : '') + '>' + s[1] + '</a>';
  }).join('');
  document.currentScript.insertAdjacentHTML('beforebegin',
    '<header class="serit"><a class="ev" href="/" aria-label="Ana sayfa">eb</a><a class="site" href="./index.html">dent-hesap</a>' +
    '<button class="menu-dugme" aria-expanded="false" onclick="this.setAttribute(\'aria-expanded\', this.parentNode.classList.toggle(\'acik\'))">' +
    ((sayfalar.filter(function (s) { return s[0] === burasi; })[0] || [])[1] || 'Hesaplayıcılar') + '</button>' +
    '<nav aria-label="Hesaplayıcılar">' + baglar + '</nav><button class="tema-dugme" onclick="tema()">tema</button></header>');
  document.addEventListener('DOMContentLoaded', function () {
    // eksik bilgiyle Hesapla: bos kutular kisa sarsilir (uyari yazisina ek, yerine degil)
    document.addEventListener('click', function (e) {
      var s = document.getElementById('results');
      if (!e.target.matches('.form .dugme') || !s || !/giriniz/.test(s.textContent) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      document.querySelectorAll('.form input[type=number]').forEach(function (k) {
        if (!k.value && !/isteğe/.test(k.labels[0] ? k.labels[0].textContent : ''))
          k.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], 300);
      });
    });
    // telefonda ondalik klavye
    document.querySelectorAll('input[type=number]').forEach(function (e) { e.inputMode = 'decimal'; });
    // uzun ilac tablolari: genis ekranda ustte ilaca atlayan sira; telefonda her ilac basinca acilan baslik
    document.querySelectorAll('.sabit:is(.uc, .dort) table').forEach(function (t, k) {
      var bas = [].map.call(t.rows[0].cells, function (c) { return c.textContent; }), atla = '';
      [].slice.call(t.rows, 1).forEach(function (r, i) {
        var ad = r.cells[0].textContent;
        r.id = 'ilac-' + k + '-' + i; atla += '<a href="#' + r.id + '">' + ad + '</a>';
        r.cells[0].innerHTML = '<button type="button" aria-expanded="false" onclick="this.setAttribute(\'aria-expanded\', this.closest(\'tr\').classList.toggle(\'acik\'))">' + ad + '</button>';
        [].slice.call(r.cells, 1).forEach(function (c, j) { c.dataset.b = bas[j + 1]; });
      });
      t.insertAdjacentHTML('beforebegin', '<nav class="atla" aria-label="İlaçlar">' + atla + '</nav>');
    });
    // sayi alaninda Enter = Hesapla
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.matches('.form input')) document.querySelector('.form .dugme').click();
    });
    // hesaptan sonra sonuc gorunsun (telefonda formun altinda kaliyor); hesap betigine dokunmadan izlenir
    var sonuc = document.getElementById('results');
    if (sonuc) new MutationObserver(function () { sonuc.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }).observe(sonuc, { childList: true, subtree: true, characterData: true, attributes: true });
    // baski: form yerine girilen degerler tek satir; hesap yapilmadiysa satir yok (baslik, aciklama, uyari basilir)
    addEventListener('beforeprint', function () {
      var f = document.querySelector('.form'), s = document.getElementById('results');
      if (!f || !s || s.style.display !== 'block') return;
      var parca = [];
      f.querySelectorAll('select, input[type=number]').forEach(function (k) {
        var v = k.tagName === 'SELECT' ? k.options[k.selectedIndex].text : k.value;
        var gorunen = k.tagName === 'SELECT' && k.previousElementSibling && k.previousElementSibling.matches('.secim') ? k.previousElementSibling : k;   // secim dugmeli listede select gizli
        if (v && gorunen.offsetParent !== null) parca.push((k.labels[0] ? k.labels[0].textContent.replace(/,? ?isteğe bağlı/, '').replace(' ()', '').trim() + ': ' : '') + v);
      });
      f.insertAdjacentHTML('afterend', '<p class="baski-girdi"></p>');
      f.nextElementSibling.textContent = parca.join('. ') + '.';
    });
    addEventListener('afterprint', function () { document.querySelectorAll('.baski-girdi').forEach(function (p) { p.remove(); }); });
    // ponytail: yil elle yazili; yilda bir degisir
    document.body.insertAdjacentHTML('beforeend', '<footer class="altbilgi">© 2026 dent-hesap. <a href="/hakkinda/">Hakkında</a></footer>');
  });
})();
