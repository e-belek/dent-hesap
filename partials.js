// ponytail: derleme adimi yok; ortak ust serit ve altbilgi bu betikle yazilir (her sayfada <body> basinda).
(function () {
  var sayfalar = [['antibiyotik', 'Antibiyotik'], ['profilaksi', 'Profilaksi'], ['anestezi', 'Lokal anestezi'], ['florur', 'Florür'], ['akesici', 'Ağrı kesici'], ['antifungal', 'Antifungal - Antiviral'], ['acil', 'Acil ilaçlar'], ['gebelik', 'Gebelik - Emzirme'], ['bobrek', 'Böbrek - Karaciğer']];
  var burasi = location.pathname.split('/').pop().replace('.html', '');
  var baglar = sayfalar.map(function (s) {
    return '<a href="./' + s[0] + '.html"' + (s[0] === burasi ? ' aria-current="page"' : '') + '>' + s[1] + '</a>';
  }).join('');
  document.currentScript.insertAdjacentHTML('beforebegin',
    '<header class="serit"><a class="ev" href="/" aria-label="Ana sayfa">eb</a><a class="site" href="./index.html">dent-hesap</a>' +
    '<nav aria-label="Hesaplayıcılar">' + baglar + '</nav><button class="tema-dugme" onclick="tema()">tema</button></header>');
  document.addEventListener('DOMContentLoaded', function () {
    var secili = document.querySelector('.serit [aria-current]');   // dar ekranda bulunulan sayfa gorunsun
    if (secili) secili.scrollIntoView({ inline: 'center', block: 'nearest' });
    // sayi alaninda Enter = Hesapla
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.matches('.form input')) document.querySelector('.form .dugme').click();
    });
    // hesaptan sonra sonuc gorunsun (telefonda formun altinda kaliyor); hesap betigine dokunmadan izlenir
    var sonuc = document.getElementById('results');
    if (sonuc) new MutationObserver(function () { sonuc.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }).observe(sonuc, { childList: true, subtree: true, characterData: true, attributes: true });
    // ponytail: yil elle yazili; yilda bir degisir
    document.body.insertAdjacentHTML('beforeend', '<footer class="altbilgi">© 2026 dent-hesap</footer>');
  });
})();
