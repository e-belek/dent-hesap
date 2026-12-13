const AAPD_URL = "https://www.aapd.org/research/oral-health-policies--recommendations/";
const AAPD_LINK = `<a href="${AAPD_URL}" target="_blank" rel="noopener">AAPD kılavuzu</a>`;

// ponytail: every calculator on this site fills the same two elements
// (#textResults, #textMath) and reveals the same #results box, so that
// three-line dance is centralized here instead of repeated in every branch.
function showResult(resultHtml, mathHtml, rxHtml, altNot) {
    document.getElementById('results').style.display = 'block';
    document.getElementById('textResults').innerHTML = resultHtml;
    document.getElementById('textMath').innerHTML = mathHtml;
    setRx(rxHtml);
    ozet(resultHtml, altNot);
}

// Özet görünüm (sayfada #ozet varsa): büyük rakam + tablo; cümle ve hesaplama <details> içinde kalır.
// buyuk: [{etiket, deger, birim, aciklama}] (etiket yalnız değişince yazılır); tablo: {baslik: [...], satir: [[...]]}; notlar: html.
// buyuk boşsa (eksik girdi, "bilgi yok") özet silinir ve ayrıntı açık gösterilir.
function ozetYaz(buyuk, tablo, notlar, altNot) {
    var el = document.getElementById('ozet');
    if (!el) return;
    el.parentNode.querySelector('details').open = !buyuk;
    if (!buyuk) { el.innerHTML = ''; return; }
    var son = null;
    el.innerHTML = '<div class="panel sonuc">' + buyuk.map(function (b, i) {
        var yeni = b.etiket !== son; son = b.etiket;
        return (yeni ? `<span class="etiket">${b.etiket}</span>` : `<p class="soluk veya">${/^(sonra|2-5\. gün)/.test(b.aciklama) ? 'sonra' : 'veya'}</p>`) +   // ardışık rejim (1. gün, sonra) seçenek değildir
            `<p><b>${b.deger}</b> <span class="birim">${b.birim}</span> <span class="soluk">${(b.aciklama || '').replace(/^sonra /, '')}</span></p>`;
    }).join('') + (altNot ? `<p class="altnot">${altNot}</p>` : '') + '</div>' +
        (tablo && tablo.satir.length ? '<table><tr>' + tablo.baslik.map(function (t, i) { return `<th${i === tablo.baslik.length - 1 ? ' class="sayi"' : ''}>${t}</th>`; }).join('') + '</tr>' +
            tablo.satir.map(function (r) {
                return '<tr>' + (r.length === 1 ? `<td colspan="${tablo.baslik.length}">${r[0]}</td>`
                    : r.map(function (h, i) { return `<td${i === r.length - 1 ? ' class="sayi"' : ''}>${h}</td>`; }).join('')) + '</tr>';
            }).join('') + '</table>' : '') + (notlar || '');
}

// Sıklık metninden günlük doz sayısı: "8 saatte bir" -> [3, 3]; "6-8 saatte bir" -> [3, 4]. Başka kalıplar (1. gün, tek doz) hesaplanmaz.
function gunlukDoz(siklik) {
    var m = /^(\d+)(?:-(\d+))? saatte bir$/.exec(siklik);
    return m ? [24 / (m[2] || m[1]), 24 / m[1]] : null;
}

// Doz hesaplayıcıları: veri rx() çağrılarından gelir (RX_SON); rx çağrılmadıysa ayrıntı açık gösterilir.
var RX_SON = null;
function ozet(resultHtml, altNot) {
    var son = RX_SON; RX_SON = null;
    if (!son || !document.getElementById('ozet')) return ozetYaz(null);
    var gecici = document.createElement('div'); gecici.innerHTML = resultHtml;
    var cok = son.some(function (r) { return r.ilac !== son[0].ilac; }), satir = [];
    var tek = son.every(function (r) { return r.siklik === son[0].siklik; });   // sıklık hep aynıysa sütunu yazma (büyük rakamın yanında var)
    // Süre (gün) girildiyse ve sıklık "N saatte bir" ise toplam miktar sütunu eklenir.
    var gunEl = document.getElementById('idDays'), gun = gunEl ? +gunEl.value : 0;
    var toplamVar = gun > 0 && son.some(function (r) { return gunlukDoz(r.siklik) && r.sec.length; });
    son.forEach(function (r) {
        if (!r.sec.length) satir.push([`${cok ? r.ilac + ', ' : ''}${r.siklik}: bu doza uyan ruhsatlı form yok.`]);
        r.sec.forEach(function (o) {
            var g = gunlukDoz(r.siklik), top = '';
            if (toplamVar && g) { var a = o.sayi * g[0] * gun, b = o.sayi * g[1] * gun; top = (a === b ? trSayi(a) : trSayi(a) + '–' + trSayi(b)) + ' ' + o.birim; }
            satir.push([(cok ? r.ilac + ' ' : '') + o.etiket].concat(tek ? [] : [r.siklik], [o.miktar], toplamVar ? [top || '–'] : []));
        });
    });
    ozetYaz(son.map(function (r) { return { etiket: r.ilac, deger: r.lo === r.hi ? r.lo : r.lo + '–' + r.hi, birim: 'mg/doz', aciklama: r.siklik }; }),
        { baslik: ['Preparat'].concat(tek ? [] : ['Sıklık'], ['Doz başına'], toplamVar ? [gun + ' günde toplam'] : []), satir: satir },
        [].map.call(gecici.querySelectorAll('.uyari-metin'), function (n) { return `<p class="uyari-metin">${n.innerHTML}</p>`; }).join(''),
        altNot);
}

// Formdaki açılır listeler düğme sırasına çevrilir; select gizli kalır ve değeri oradan okunur.
if (document.addEventListener) document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.form select').forEach(function (sel) {
        var kutu = document.createElement('div'); kutu.className = 'secim'; kutu.setAttribute('role', 'group');
        [].forEach.call(sel.options, function (o) {
            var b = kutu.appendChild(document.createElement('button')); b.type = 'button'; b.textContent = o.text;
            b.setAttribute('aria-pressed', o.selected);
            b.onclick = function () {
                sel.value = o.value; sel.dispatchEvent(new Event('change'));
                [].forEach.call(kutu.children, function (x) { x.setAttribute('aria-pressed', x === b); });
            };
        });
        sel.hidden = true; sel.parentNode.insertBefore(kutu, sel);
    });
});
function temizle() {
    document.querySelectorAll('.form input[type=number]').forEach(function (i) { i.value = ''; });
    document.getElementById('results').style.display = 'none';
}

// ---- Reçete: hesaplanan dozu Türkiye'de ruhsatlı forma çevirir (markasız).
// Kaynak: TİTCK Ruhsatlı Beşeri Tıbbi Ürünler Listesi, 04.12.2026, ruhsatı askıda olmayan ürünler.
// Liste değişince yalnız bu tablo güncellenir. sivi: [5 mL'deki mg, etiket]; kati: [mg, etiket].
const RX_TARIH = '04.12.2026';
const FORMLAR = {
    'Amoksisilin': { sivi: [[125, '125 mg/5 mL süspansiyon'], [250, '250 mg/5 mL süspansiyon']],
        kati: [[250, '250 mg kapsül'], [500, '500 mg kapsül/tablet'], [1000, '1 g tablet']] },
    // 12 saatte bir (7:1) formlar; mg = amoksisilin kısmı. 600/42,9 (ES) farklı doz içindir, alınmadı.
    'Amoksisilin-klavulanik asit': { sivi: [[200, '200 mg/28,5 mg/5 mL süspansiyon'], [400, '400 mg/57 mg/5 mL süspansiyon']],
        kati: [[500, '500 mg/125 mg film tablet'], [875, '875 mg/125 mg film tablet']] },
    'Azitromisin': { sivi: [[200, '200 mg/5 mL süspansiyon']], kati: [[250, '250 mg film tablet'], [500, '500 mg film tablet']] },
    'Sefaleksin': { sivi: [[125, '125 mg/5 mL süspansiyon'], [250, '250 mg/5 mL süspansiyon']],
        kati: [[500, '500 mg film tablet'], [1000, '1 g film tablet']] },
    'Klaritromisin': { sivi: [[125, '125 mg/5 mL süspansiyon'], [250, '250 mg/5 mL süspansiyon']],
        kati: [[250, '250 mg film tablet'], [500, '500 mg film tablet']] },
    'Klindamisin': { sivi: [[75, '75 mg/5 mL süspansiyon']], kati: [[150, '150 mg kapsül']] },
    'Doksisiklin': { sivi: [], kati: [[100, '100 mg kapsül']] },
    'Metronidazol': { sivi: [[125, '125 mg/5 mL süspansiyon']], kati: [[250, '250 mg film tablet'], [500, '500 mg film tablet']] },
    // ponytail: IU-mg dönüşümü yaklaşık (KÜB: 400.000 IU ≈ 250 mg, 1.000.000 IU ≈ 600 mg); tuz farkı göz ardı edildi.
    'Fenoksimetilpenisilin': { sivi: [[187.5, '300.000 IU/5 mL şurup'], [250, '400.000 IU/5 mL süspansiyon'], [450, '750.000 IU/5 mL süspansiyon']],
        kati: [[600, '1.000.000 IU film tablet'], [720, '1.200.000 IU film tablet']] },
    // Antifungal / antiviral (aynı TİTCK listesi). Flukonazol şurup 5 mg/mL = 25 mg/5 mL.
    'Flukonazol': { sivi: [[25, '5 mg/mL şurup']], kati: [[50, '50 mg kapsül'], [100, '100 mg kapsül'], [150, '150 mg kapsül'], [200, '200 mg kapsül']] },
    'Asiklovir': { sivi: [[400, '400 mg/5 mL süspansiyon']], kati: [[200, '200 mg tablet'], [400, '400 mg tablet'], [800, '800 mg tablet']] },
    'Valasiklovir': { sivi: [], kati: [[500, '500 mg film tablet'], [1000, '1000 mg film tablet']] },
    'Parasetamol': { sivi: [[120, '120 mg/5 mL şurup/süspansiyon'], [250, '250 mg/5 mL süspansiyon']], kati: [[500, '500 mg tablet']] },
    'İbuprofen': { sivi: [[100, '100 mg/5 mL süspansiyon'], [200, '200 mg/5 mL süspansiyon']],
        kati: [[200, '200 mg tablet'], [400, '400 mg tablet'], [600, '600 mg tablet']] },
    // Türkiye'de sıvı form yok. 275/550 mg naproksen sodyum = 250/500 mg naproksen.
    'Naproksen': { sivi: [], kati: [[250, '250 mg tablet (veya 275 mg naproksen sodyum)'], [500, '500 mg tablet (veya 550 mg naproksen sodyum)']] }
};
// Dental lokal anestezikler: [bir ampul/kartuştaki mg, etiket]. Aynı liste; hacimler ürünlerin KÜB'ünden.
const ANES_FORMLAR = {
    'Lidokain %2 (+epinefrin)': [[40, '2 mL ampul (40 mg)'], [41.6, '1,8 mL kartuş (41,6 mg)']],
    'Artikain %4 (+epinefrin)': [[80, '2 mL ampul (80 mg)'], [68, '1,7 mL kartuş (68 mg)']],
    'Mepivakain %3 (epinefrinsiz)': [[54, '1,8 mL kartuş (54 mg)']],
    'Bupivakain %0,5 (+epinefrin)': []   // epinefrinli dental form ruhsatlı değil
};
// Yetişkinde toplam doz tavanı (mg); mg/kg sonucu bunu aşamaz. Kaynak: artikain ve mepivakain Türkiye KÜB'ü (Ultracain D-S, Isocaine %3),
// lidokain ve bupivakain FDA dental ürün etiketi. AAPD tablosunda toplam mg sınırı yoktur.
const ANES_TAVAN = { 'Lidokain %2 (+epinefrin)': 500, 'Artikain %4 (+epinefrin)': 500, 'Mepivakain %3 (epinefrinsiz)': 300, 'Bupivakain %0,5 (+epinefrin)': 90 };
const RX_SIVI_MAX = 30;   // mL; tek dozda bundan fazlası önerilmez
const RX_KATI_MAX = 5;    // adet
const RX_KATI_YAS = 6;    // bu yaşın altında tablet/kapsül önerilmez
const RX_SIVI_YAS = 12;   // bu yaştan itibaren uygun tablet/kapsül varsa sıvı form gösterilmez

function trSayi(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }

// [lo, hi] mg aralığına düşen ölçülebilir hacim: önce tam ölçek (5 mL), sonra 2,5 / 1 / 0,5 mL.
// Önce aralığın orta yarısında aranır (alt ya da üst uca yapışmasın), bulunamazsa tüm aralıkta.
function rxHacim(lo, hi, mg5) {
    var c = mg5 / 5, w = (hi - lo) / 4;
    for (var kenar of [w, 0]) for (var g of [5, 2.5, 1, 0.5]) {
        var a = Math.ceil((lo + kenar) / c / g - 1e-9) * g, b = Math.floor((hi - kenar) / c / g + 1e-9) * g;
        if (a > 0 && a <= b) {
            var v = Math.min(b, Math.max(a, Math.round((lo + hi) / 2 / c / g) * g));
            return v <= RX_SIVI_MAX ? v : null;
        }
    }
    return null;
}

function rxAdet(lo, hi, mg) {
    for (var n = 1; n <= RX_KATI_MAX; n++) if (n * mg >= lo - 1e-9 && n * mg <= hi + 1e-9) return n;
    return null;
}

// Bir rejim için uygun formlar. Tek değerli dozda (lo == hi) yuvarlama payı ±%10, üst sınır (cap) aşılmaz.
function rxSecenek(ilac, lo, hi, cap, yas) {
    if (lo === hi) { hi = Math.min(lo * 1.1, cap || Infinity); lo = lo * 0.9; }
    var f = FORMLAR[ilac], out = [];
    f.sivi.forEach(function (x) {
        var v = rxHacim(lo, hi, x[0]);
        if (v) out.push({ etiket: x[1], miktar: trSayi(v) + ' mL', sayi: v, birim: 'mL', mg: v * x[0] / 5, lo: lo, hi: hi });
    });
    if (!(yas < RX_KATI_YAS)) f.kati.forEach(function (x) {
        var n = rxAdet(lo, hi, x[0]);
        if (n) out.push({ etiket: x[1], miktar: n + ' adet', sayi: n, birim: 'adet', mg: n * x[0], lo: lo, hi: hi });
    });
    var kati = out.filter(function (o) { return o.miktar.endsWith('adet'); });
    return yas >= RX_SIVI_YAS && kati.length ? kati : out;
}

// rejimler: [lo mg, hi mg, sıklık metni, üst sınır mg (isteğe bağlı)]
function rx(ilac, rejimler, yas) {
    var f = FORMLAR[ilac];
    RX_SON = RX_SON || [];
    return rejimler.map(function (r) {
        var sec = rxSecenek(ilac, r[0], r[1], r[3], yas);
        RX_SON.push({ ilac: ilac, lo: r[0], hi: r[1], siklik: r[2], sec: sec });
        if (!sec.length) return `<li><b>${ilac}</b>, ${r[2]}: bu doza uyan ruhsatlı form yok. Formlar: ${f.sivi.concat(f.kati).map(function (x) { return x[1]; }).join('; ')}.</li>`;
        return sec.map(function (o) {
            return `<li><b>${ilac} ${o.etiket}</b>: ${r[2]} <b>${o.miktar}</b> (${trSayi(o.mg)} mg)</li>`;
        }).join('');
    }).join('');
}

function setRx(html, baslik) {
    var el = document.getElementById('textRx');
    if (!el) {
        el = document.createElement('div'); el.id = 'textRx';
        document.getElementById('results').appendChild(el);
    }
    el.innerHTML = html ? `<h3>${baslik || "Reçete (Türkiye'deki formlarla)"}</h3><ul>${html}</ul>
        <p class="kaynak">Formlar: <a href="https://www.titck.gov.tr/dinamikmodul/85" target="_blank" rel="noopener">TİTCK ruhsatlı ürün listesi</a>, ${RX_TARIH}. Ruhsatlı form eczanede bulunmayabilir. Yazmadan önce ürünün kısa ürün bilgisine bakınız.</p>` : '';
}

// mg/kg dose rounded up to a whole mg, capped at a max (single-dose or daily ceiling).
function capped(value, max) {
    return Math.ceil(Math.min(value, max));
}

// ponytail: `+''` coerces an empty field to 0, not NaN, so a blank input
// silently produced a "0 kg patient" dose instead of an error. Check the
// raw string first.
function isBlank(id) {
    return document.getElementById(id).value.trim() === '';
}

function doAntibioticCalc() {
    if (isBlank('idAgeNum') || isBlank('idWeightNum')) {
        showResult('Lütfen yaş ve kilo bilgilerini giriniz.', '');
        return;
    }
    var ptAgeNum = +document.getElementById('idAgeNum').value;
    var ptWeight = +document.getElementById('idWeightNum').value;
    var antibioticMed = document.getElementById('idAntibioticMed').value;

    function calcAmox() {
        if (ptAgeNum > 0.25 && ptWeight < 40) {
            var dailyMinEight = ptWeight * 20, dailyMaxEight = ptWeight * 40;
            var divMinDoseEight = capped(dailyMinEight / 3, 500);
            var divMaxDoseEight = capped(dailyMaxEight / 3, 500);
            var dailyMinTwelve = ptWeight * 25, dailyMaxTwelve = ptWeight * 45;
            var divMinDoseTwelve = capped(dailyMinTwelve / 2, 875);
            var divMaxDoseTwelve = capped(dailyMaxTwelve / 2, 875);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br>
                Her 8 saatte bir <b>${divMinDoseEight}-${divMaxDoseEight} mg/doz</b> (tek doz en çok 500 mg)
                <br> VEYA <br>
                Her 12 saatte bir <b>${divMinDoseTwelve}-${divMaxDoseTwelve} mg/doz</b> (tek doz en çok 875 mg).`,
                `Hesaplama:
                    <br>${ptWeight} kg × 20-40 mg/kg/gün (>3 ay ve <40 kg çocuklar için) = Günlük ${Math.ceil(dailyMinEight)}-${Math.ceil(dailyMaxEight)} mg
                    <br>/ 3 doz, tek doz en çok 500 mg = 8 saatte bir ${divMinDoseEight}-${divMaxDoseEight} mg
                    <br>VEYA
                    <br>${ptWeight} kg × 25-45 mg/kg/gün (>3 ay ve <40 kg çocuklar için) = Günlük ${Math.ceil(dailyMinTwelve)}-${Math.ceil(dailyMaxTwelve)} mg
                    <br>/ 2 doz, tek doz en çok 875 mg = 12 saatte bir ${divMinDoseTwelve}-${divMaxDoseTwelve} mg`,
                rx('Amoksisilin', [[divMinDoseEight, divMaxDoseEight, '8 saatte bir'], [divMinDoseTwelve, divMaxDoseTwelve, '12 saatte bir']], ptAgeNum));
        } else if (ptWeight >= 40 || ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br> 8 saatte bir <b>250-500 mg</b>
                <br> VEYA <br>
                12 saatte bir <b>500-875 mg</b>`,
                'Hesaplama: <br> Yetişkin dozu kullanılmıştır',
                rx('Amoksisilin', [[250, 500, '8 saatte bir'], [500, 875, '12 saatte bir']], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function calcAmoxCP() {
        if (ptAgeNum > 0.25 && ptWeight <= 40) {
            var minDoseTwelve = capped(ptWeight * 25, 1750);
            var maxDoseTwelve = capped(ptWeight * 45, 1750);
            var divMinDoseTwelve = Math.ceil(minDoseTwelve / 2);
            var divMaxDoseTwelve = Math.ceil(maxDoseTwelve / 2);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı:
                <br> Toplamda <b>${minDoseTwelve}-${maxDoseTwelve} mg/gün</b> olacak şekilde, her 12 saatte bir <b>${divMinDoseTwelve}-${divMaxDoseTwelve} mg/doz</b>
                (tek doz en çok 875 mg; günde en çok 1750 mg)<br>
                (klavulanik asit sebebiyle süspansiyon veya çiğneme tableti önerilir).`,
                `Hesaplama:
                    <br>${ptWeight} kg × 25-45 mg/kg/gün (>3 ay ve <40 kg çocuklar için) = Günlük ${minDoseTwelve}-${maxDoseTwelve} mg
                    <br>${minDoseTwelve}-${maxDoseTwelve} mg/gün / 2 = 12 saatte bir ${divMinDoseTwelve}-${divMaxDoseTwelve} mg`,
                rx('Amoksisilin-klavulanik asit', [[divMinDoseTwelve, divMaxDoseTwelve, '12 saatte bir']], ptAgeNum));
        } else if (ptWeight > 40 || ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için <b>${antibioticMed}</b> kullanımı:
                <br> 12 saatte bir <b>500-875 mg</b> (tablet önerilir).`,
                "Hesaplama: <br> Yetişkin dozu kullanılmıştır",
                rx('Amoksisilin-klavulanik asit', [[500, 875, '12 saatte bir']], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function calcAzithro() {
        if (ptAgeNum < 18) {
            var minDoseOne = capped(ptWeight * 10, 500);
            var maxDoseOne = capped(ptWeight * 12, 500);
            var minDoseTwo = capped(ptWeight * 5, 250);
            var maxDoseTwo = capped(ptWeight * 6, 250);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br>
                1. gün tek doz <b>${minDoseOne}-${maxDoseOne} mg</b> (en çok 500 mg/gün), <br>sonra 2.-5. günlerde (toplam 5 gün) günde tek doz <b>${minDoseTwo}-${maxDoseTwo} mg</b>`,
                `Hesaplama:
                    <br>1. gün için: ${ptWeight} kg × 10-12 mg/kg/doz (tek doz, çocuk ve ergenler için) = ${minDoseOne}-${maxDoseOne} mg
                    <br>2-5. gün için: ${ptWeight} kg × 5-6 mg/kg/gün (günde tek doz, çocuk ve ergenler için) = ${minDoseTwo}-${maxDoseTwo} mg`,
                rx('Azitromisin', [[minDoseOne, maxDoseOne, '1. gün günde tek doz'], [minDoseTwo, maxDoseTwo, '2-5. gün günde tek doz']], ptAgeNum));
        } else if (ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br>
                1. gün tek doz <b>500 mg</b>
                <br> sonra 2.-5. günlerde (toplam 5 gün) günde tek doz <b>250 mg</b>`,
                "Hesaplama: <br>Yetişkin dozu kullanılmıştır",
                rx('Azitromisin', [[500, 500, '1. gün günde tek doz', 500], [250, 250, '2-5. gün günde tek doz', 250]], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function calcCepha() {
        if (ptAgeNum < 18) {
            var minDoseOne = capped(ptWeight * 25, 2000);
            var maxDoseOne = capped(ptWeight * 50, 2000);
            var minDoseTwo = capped(ptWeight * 75, 4000);
            var maxDoseTwo = capped(ptWeight * 100, 4000);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br>
                    Hafif ve orta derece enfeksiyonlar için, 2-4 doza bölünerek 6-12 saatte bir <b>${minDoseOne}-${maxDoseOne} mg/gün</b> (en çok 2 g/gün). <br>
                    Ciddi enfeksiyonlar için, 3-4 doza bölünerek 6-8 saatte bir <b>${minDoseTwo}-${maxDoseTwo} mg/gün</b> (en çok 4 g/gün).`,
                `Hesaplama:
                    <br>Yaş <18 ise hafif-orta enfeksiyonlarda: ${ptWeight} kg × 25-50 mg/kg/gün = ${minDoseOne}-${maxDoseOne} mg/gün
                    <br>Yaş <18 ise ciddi enfeksiyonlarda: ${ptWeight} kg × 75-100 mg/kg/gün = ${minDoseTwo}-${maxDoseTwo} mg/gün`,
                rx('Sefaleksin', [[minDoseOne / 4, maxDoseOne / 4, 'hafif-orta enfeksiyonda 6 saatte bir'], [minDoseOne / 2, maxDoseOne / 2, 'hafif-orta enfeksiyonda 12 saatte bir'],
                    [minDoseTwo / 4, maxDoseTwo / 4, 'ciddi enfeksiyonda 6 saatte bir'], [minDoseTwo / 3, maxDoseTwo / 3, 'ciddi enfeksiyonda 8 saatte bir']], ptAgeNum));
        } else if (ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br> 6 saatte bir <b>250-1000 mg</b>  (en çok 4 g/gün).`,
                `Hesaplama: <br>Yetişkin dozu kullanılmıştır`,
                rx('Sefaleksin', [[250, 1000, '6 saatte bir']], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function calcCalr() {
        if (ptAgeNum < 18) {
            var doseDay = capped(ptWeight * 15, 1000);
            var doseSingle = Math.ceil(doseDay / 2);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br>
                <b>${doseDay} mg/gün</b> iki eşit doza bölünerek (<b>${doseSingle} mg/doz</b>) 12 saatte bir (en çok 500 mg/doz).`,
                `Hesaplama:
                    <br>${ptWeight} kg × 15 mg/kg/gün = ${doseDay} mg/gün
                    <br>${doseDay} mg/gün / 2 = 12 saatte bir ${doseSingle} mg`,
                rx('Klaritromisin', [[doseSingle, doseSingle, '12 saatte bir', 500]], ptAgeNum));
        } else if (ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br> 12 saatte bir <b>500 mg</b>`,
                `Hesaplama: <br>Yetişkin dozu kullanılmıştır`,
                rx('Klaritromisin', [[500, 500, '12 saatte bir', 500]], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function calcClinda() {
        var clindaNote = `<br><i class="uyari-metin">Not: klindamisin artık dental işlemler öncesi endokardit profilaksisi için önerilmemektedir (bkz. profilaksi hesaplayıcısı, ${AAPD_LINK}).</i>`;
        if (ptAgeNum < 18) {
            var minDose = ptWeight * 20, maxDose = ptWeight * 30;
            var divMinDose = capped(minDose / 3, 450);
            var divMaxDose = capped(maxDose / 3, 450);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br>
                8 saatte bir <b>${divMinDose}-${divMaxDose} mg/doz</b> (tek doz en çok 450 mg); MRSA şüphesinde 30-40 mg/kg/gün'e çıkılabilir (tek doz en çok 450 mg).
                ${clindaNote}`,
                `Hesaplama:
                    <br>${ptWeight} kg × 20-30 mg/kg/gün (<18 yaş için) = ${Math.ceil(minDose)}-${Math.ceil(maxDose)} mg/gün
                    <br>/ 3 doz, tek doz en çok 450 mg = 8 saatte bir ${divMinDose}-${divMaxDose} mg`,
                rx('Klindamisin', [[divMinDose, divMaxDose, '8 saatte bir']], ptAgeNum));
        } else if (ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br> 6-8 saatte bir <b>300-450 mg</b> (günde en çok 1800 mg).
                ${clindaNote}`,
                `Hesaplama: <br>Yetişkin dozu kullanılmıştır`,
                rx('Klindamisin', [[300, 450, '6-8 saatte bir']], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function calcDoxy() {
        if (ptAgeNum > 8 && ptAgeNum < 18) {
            var eachDose = capped(ptWeight * 2.2, 100);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br> 12 saatte bir <b>${eachDose} mg/doz</b> (tek doz en çok 100 mg).`,
                `Hesaplama:
                    <br>${ptWeight} kg × 2,2 mg/kg/doz = ${eachDose} mg/doz`,
                rx('Doksisiklin', [[eachDose, eachDose, '12 saatte bir', 100]], ptAgeNum));
        } else if (ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br> Günde <b>100-200 mg</b>; tek doz ya da 12 saatte bir iki doza bölünerek`,
                `Hesaplama: <br>Yetişkin dozu kullanılmıştır`,
                rx('Doksisiklin', [[100, 100, 'günde 1-2 kez', 100]], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function calcMetro() {
        if (ptAgeNum < 18) {
            var doseSingle = capped(ptWeight * 10, 250);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı:
                    <br>Diş enfeksiyonuna özgü doz önerisi yoktur; çocuklarda genel doz 30 mg/kg/gün, 8 saatte bir <b>${doseSingle} mg/doz</b> (tek doz en çok 250 mg; günde en çok 2250 mg).
                    <br>Penisiline alerjik çocuk ve ergenlerde, nekrotizan gingivitis dahil periodontal hastalık tedavisinde:
                    <br>&nbsp;&nbsp;&nbsp;&nbsp; 7 gün boyunca 8 saatte bir <b>${doseSingle} mg/doz</b> (tek doz en çok 250 mg)`,
                `Hesaplama:
                    <br>${ptWeight} kg × 10 mg/kg/doz (tek doz en çok 250 mg) = 8 saatte bir ${doseSingle} mg`,
                rx('Metronidazol', [[doseSingle, doseSingle, '7 gün, 8 saatte bir', 250]], ptAgeNum));
        } else if (ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı:
                    <br>Anaerobik enfeksiyonlar için: penisilin (veya alerjikse 2./3. kuşak sefalosporin) ile birlikte 8 saatte bir <b>500 mg</b>
                    <br>Penisiline alerjik yetişkinlerde, nekrotizan gingivitis dahil periodontal hastalık tedavisinde:
                    <br>&nbsp;&nbsp;&nbsp;&nbsp; 7 gün boyunca 8 saatte bir <b>250-500 mg</b> (günde en çok 2250 mg)`,
                `Hesaplama: <br>Yetişkin dozu kullanılmıştır`,
                rx('Metronidazol', [[500, 500, 'anaerobik enfeksiyonda 8 saatte bir', 500], [250, 500, 'periodontal tedavide 7 gün, 8 saatte bir']], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function CalcPenVK() {
        if (ptAgeNum < 18) {
            var minDose = capped(ptWeight * 25, 2000);
            var maxDose = capped(ptWeight * 50, 2000);
            var divMinDose = Math.ceil(minDose / 4);
            var divMaxDose = Math.ceil(maxDose / 4);
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br>
                Toplamda <b>${minDose}-${maxDose} mg/gün</b> olacak şekilde 6 saatte bir <b>${divMinDose}-${divMaxDose} mg/doz</b> (günde en çok 2000 mg).`,
                `Hesaplama:
                    <br>${ptWeight} kg × 25-50 mg/kg/gün (çocuk ve ergenler için) = ${minDose}-${maxDose} mg/gün
                    <br>${minDose}-${maxDose} mg/gün / 4 = 6 saatte bir  ${divMinDose}-${divMaxDose} mg`,
                rx('Fenoksimetilpenisilin', [[divMinDose, divMaxDose, '6 saatte bir']], ptAgeNum));
        } else if (ptAgeNum >= 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için
                <b>${antibioticMed}</b> kullanımı: <br>
                6-8 saatte bir <b>250-500 mg</b>`,
                `Hesaplama: <br>Yetişkin dozu kullanılmıştır`,
                rx('Fenoksimetilpenisilin', [[250, 500, '6-8 saatte bir']], ptAgeNum));
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    switch (antibioticMed) {
        case 'Amoksisilin': calcAmox(); break;
        case 'Amoksisilin-klavulanik asit': calcAmoxCP(); break;
        case 'Azitromisin': calcAzithro(); break;
        case 'Sefaleksin': calcCepha(); break;
        case 'Klaritromisin': calcCalr(); break;
        case 'Klindamisin': calcClinda(); break;
        case 'Doksisiklin': calcDoxy(); break;
        case 'Metronidazol': calcMetro(); break;
        case 'Fenoksimetilpenisilin': CalcPenVK(); break;
    }
}

function doProphCalc() {
    var ptType = document.getElementById('idPtType').value;
    if (ptType === 'child' && isBlank('idWeightNum')) {
        showResult('Lütfen kilo bilgisini giriniz.', '');
        return;
    }
    var ptWeight = +document.getElementById('idWeightNum').value;
    var ptOral = document.getElementById('idOral').value;
    var ptAllergy = document.getElementById('idAllergy').value;

    function calcAdult() {
        if (ptOral === 'Yes' && ptAllergy === 'No') {
            showResult("Verilen bilgilere dayanarak önerilen antibiyotik profilaksi rejimi: <br> Dental işlemlerden 30-60 dk önce <b>Amoksisilin (2 g oral)</b>",
                "Hesaplama: Yetişkin dozu kullanılmıştır",
                rx('Amoksisilin', [[2000, 2000, 'işlemden 30-60 dk önce tek doz', 2000]]));
        } else if (ptOral === 'No' && ptAllergy === 'No') {
            showResult("Verilen bilgilere dayanarak önerilen antibiyotik profilaksi rejimi: <br> Dental işlemlerden 30-60 dk önce <b>Ampisilin (2 g IM/IV), Sefazolin (1 g IM/IV), veya Seftriakson (1 g IM/IV)</b>",
                "Hesaplama: Yetişkin dozu kullanılmıştır",
                '<li>Parenteral formlar: ampisilin 250 mg, 500 mg, 1 g flakon; sefazolin 250 mg, 500 mg, 1 g flakon; seftriakson 500 mg, 1 g flakon. Sulandırma hacmi ürüne göre değişir.</li>');
        } else if (ptOral === 'Yes' && ptAllergy === 'Yes') {
            showResult("Verilen bilgilere dayanarak önerilen antibiyotik profilaksi rejimi: <br> Dental işlemlerden 30-60 dk önce <b>Sefaleksin (2 g oral), Azitromisin (500 mg oral), Klaritromisin (500 mg oral), veya Doksisiklin (100 mg oral)</b><br><b class=\"uyari-metin\">Penisilin ya da ampisiline karşı anafilaksi, anjiyoödem veya ürtiker öyküsü varsa sefalosporin kullanılmaz.</b>",
                "Hesaplama: Yetişkin dozu kullanılmıştır",
                rx('Sefaleksin', [[2000, 2000, 'işlemden 30-60 dk önce tek doz', 2000]]) + rx('Azitromisin', [[500, 500, 'işlemden 30-60 dk önce tek doz', 500]]) + rx('Klaritromisin', [[500, 500, 'işlemden 30-60 dk önce tek doz', 500]]) + rx('Doksisiklin', [[100, 100, 'işlemden 30-60 dk önce tek doz', 100]]));
        } else if (ptOral === 'No' && ptAllergy === 'Yes') {
            showResult("Verilen bilgilere dayanarak önerilen antibiyotik profilaksi rejimi: <br> Dental işlemlerden 30-60 dk önce <b>Sefazolin (1 g IM/IV) veya Seftriakson (1 g IM/IV)</b><br><b class=\"uyari-metin\">Penisilin ya da ampisiline karşı anafilaksi, anjiyoödem veya ürtiker öyküsü varsa sefalosporin kullanılmaz.</b>",
                "Hesaplama: Yetişkin dozu kullanılmıştır",
                '<li>Parenteral formlar: sefazolin 250 mg, 500 mg, 1 g flakon; seftriakson 500 mg, 1 g flakon. Sulandırma hacmi ürüne göre değişir.</li>');
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    function calcChild() {
        if (ptOral === 'Yes' && ptAllergy === 'No') {
            var ptDoseText = capped(ptWeight * 50, 2000);
            showResult(`Verilen bilgilere dayanarak önerilen antibiyotik profilaksi rejimi: <br> Dental işlemlerden 30-60 dk önce <b>Amoksisilin (${ptDoseText} mg oral)</b>`,
                `Hesaplama:
                <br>${ptWeight} kg × 50 mg/kg = ${ptDoseText} mg (yetişkin dozuna kadar, 2 g)`,
                rx('Amoksisilin', [[ptDoseText, ptDoseText, 'işlemden 30-60 dk önce tek doz', 2000]]));
        } else if (ptOral === 'No' && ptAllergy === 'No') {
            var ptDoseAmpText = capped(ptWeight * 50, 2000);
            var ptDoseCefText = capped(ptWeight * 50, 1000);
            showResult(`Verilen bilgilere dayanarak önerilen antibiyotik profilaksi rejimi: <br> Dental işlemlerden 30-60 dk önce <b>Ampisilin (${ptDoseAmpText} mg IM/IV), Sefazolin (${ptDoseCefText} mg IM/IV), veya Seftriakson (${ptDoseCefText} mg IM/IV)</b>`,
                `Hesaplama:
                <br>
                <br>Ampisilin için,
                <br>${ptWeight} kg × 50 mg/kg = ${ptDoseAmpText} mg (yetişkin dozuna kadar, 2 g)
                <br>
                <br>Sefazolin ve Seftriakson için,
                <br>${ptWeight} kg × 50 mg/kg = ${ptDoseCefText} mg (yetişkin dozuna kadar, 1 g)`,
                '<li>Parenteral formlar: ampisilin 250 mg, 500 mg, 1 g flakon; sefazolin 250 mg, 500 mg, 1 g flakon; seftriakson 500 mg, 1 g flakon. Sulandırma hacmi ürüne göre değişir.</li>');
        } else if (ptOral === 'Yes' && ptAllergy === 'Yes') {
            var ptDoseCepText = capped(ptWeight * 50, 2000);
            var ptDoseAziText = capped(ptWeight * 15, 500);
            var ptDoseDoxText = capped(ptWeight * 2.2, 100);
            showResult(`Verilen bilgilere dayanarak önerilen antibiyotik profilaksi rejimi: <br> Dental işlemlerden 30-60 dk önce <b>Sefaleksin (${ptDoseCepText} mg oral), Azitromisin (${ptDoseAziText} mg oral), Klaritromisin (${ptDoseAziText} mg oral), veya Doksisiklin (${ptDoseDoxText} mg oral)</b><br><b class="uyari-metin">Penisilin ya da ampisiline karşı anafilaksi, anjiyoödem veya ürtiker öyküsü varsa sefalosporin kullanılmaz.</b>`,
                `Hesaplama:
                <br>
                <br>Sefaleksin için,
                <br>${ptWeight} kg × 50 mg/kg = ${ptDoseCepText} mg (yetişkin dozuna kadar, 2 g)
                <br>
                <br>Azitromisin ve Klaritromisin için,
                <br>${ptWeight} kg × 15 mg/kg = ${ptDoseAziText} mg (yetişkin dozuna kadar, 500 mg)
                <br>
                <br>Doksisiklin için,
                <br>${ptWeight} kg × 2,2 mg/kg = ${ptDoseDoxText} mg (yetişkin dozuna kadar, 100 mg)`,
                rx('Sefaleksin', [[ptDoseCepText, ptDoseCepText, 'işlemden 30-60 dk önce tek doz', 2000]]) + rx('Azitromisin', [[ptDoseAziText, ptDoseAziText, 'işlemden 30-60 dk önce tek doz', 500]]) + rx('Klaritromisin', [[ptDoseAziText, ptDoseAziText, 'işlemden 30-60 dk önce tek doz', 500]]) + rx('Doksisiklin', [[ptDoseDoxText, ptDoseDoxText, 'işlemden 30-60 dk önce tek doz', 100]]));
        } else if (ptOral === 'No' && ptAllergy === 'Yes') {
            var ptDoseText = capped(ptWeight * 50, 1000);
            showResult(`Verilen bilgilere dayanarak önerilen antibiyotik profilaksi rejimi: <br> Dental işlemlerden 30-60 dk önce <b>Sefazolin (${ptDoseText} mg IM/IV) veya Seftriakson (${ptDoseText} mg IM/IV)</b><br><b class="uyari-metin">Penisilin ya da ampisiline karşı anafilaksi, anjiyoödem veya ürtiker öyküsü varsa sefalosporin kullanılmaz.</b>`,
                `Hesaplama:
                <br>${ptWeight} kg × 50 mg/kg = ${ptDoseText} mg (yetişkin dozuna kadar, 1 g)`,
                '<li>Parenteral formlar: sefazolin 250 mg, 500 mg, 1 g flakon; seftriakson 500 mg, 1 g flakon. Sulandırma hacmi ürüne göre değişir.</li>');
        } else {
            showResult("Bilgi yok.", "");
        }
    }

    switch (ptType) {
        case 'adult': calcAdult(); break;
        case 'child': calcChild(); break;
    }
}

function doFlorCalc() {
    document.getElementById("results").style.display = "block";
    var fluorideNum = "0";
    var ptAgeGroup = document.getElementById('idAgeGroup').value;
    var ptFluorideConc = document.getElementById('idFluorideConc').value;

    if ((ptAgeGroup === 'ageGroup2' && ptFluorideConc === 'fluorideConc1') || (ptAgeGroup === 'ageGroup3' && ptFluorideConc === 'fluorideConc2')) {
        fluorideNum = "0.25";
    }
    if ((ptAgeGroup === 'ageGroup3' && ptFluorideConc === 'fluorideConc1') || (ptAgeGroup === 'ageGroup4' && ptFluorideConc === 'fluorideConc2')) {
        fluorideNum = "0.50";
    }
    if (ptAgeGroup === 'ageGroup4' && ptFluorideConc === 'fluorideConc1') {
        fluorideNum = "1.00";
    }
    document.getElementById('textResults').innerHTML =
        `Hastanın yaşına ve içme suyundaki florür oranına dayanarak, günlük önerilen florür takviyesi:
    <br><b>${String(+fluorideNum).replace('.', ',')} mg</b>.`;
    // 0,25 mg tablet = 0,25 mg florür (0,553 mg sodyum florür)
    setRx(+fluorideNum ? `<li><b>Sodyum florür 0,25 mg tablet</b>: günde <b>${fluorideNum / 0.25} adet</b> (${String(+fluorideNum).replace('.', ',')} mg florür)</li>` : '');
    ozetYaz([{ etiket: 'Florür takviyesi', deger: String(+fluorideNum).replace('.', ','), birim: 'mg/gün' }],
        { baslik: ['Preparat', 'Günde'], satir: +fluorideNum ? [['Sodyum florür 0,25 mg tablet', fluorideNum / 0.25 + ' adet']] : [] });
}

function doAnesCalc() {
    document.getElementById("results").style.display = "block";
    if (isBlank('idAgeNum') || isBlank('idWeightNum')) {
        document.getElementById('anesResultText').style.display = 'none';
        document.getElementById('textMath').innerHTML = '<b class="uyari-metin">Lütfen yaş ve kilo bilgilerini giriniz.</b>';
        setRx('');
        ozetYaz(null);
        return;
    }
    document.getElementById('anesResultText').style.display = '';
    var ptAgeNum = +document.getElementById('idAgeNum').value;
    var ptWeight = +document.getElementById('idWeightNum').value;
    document.getElementById('textPtWeight').innerHTML = ptWeight;
    var ptLocal = document.getElementById('localAnesthesia').value;
    document.getElementById('textPtLocal').innerHTML = ptLocal;
    var maxDose, warning = "", kubUyari = "";
    switch (ptLocal) {
        case 'Lidokain %2 (+epinefrin)': maxDose = 4.4; break;
        case 'Artikain %4 (+epinefrin)':
            maxDose = 7;
            if (ptAgeNum > 0 && ptAgeNum < 4) warning += "UYARI: Artikain 4 yaşından küçük hastalarda önerilmemektedir. ";
            break;
        case 'Mepivakain %3 (epinefrinsiz)':
            maxDose = 4.4;
            if (ptAgeNum > 0 && ptAgeNum < 4) kubUyari = "UYARI: %3 mepivakain 4 yaşından küçük çocuklarda kullanılmaz (ürün KÜB'ü). ";
            break;
        case 'Bupivakain %0,5 (+epinefrin)':
            maxDose = 1.3;
            if (ptAgeNum > 0 && ptAgeNum < 12) warning += "UYARI: Bupivakain 12 yaşından küçük hastalarda önerilmemektedir. ";
            break;
    }
    if (ptAgeNum > 0 && ptAgeNum < 0.5) {
        maxDose = maxDose * 0.7;
        warning += "6 aydan küçük bebeklerde doz %30 azaltılmıştır. ";
    }
    var tavan = ANES_TAVAN[ptLocal], kiloMg = Math.floor(ptWeight * maxDose * 10) / 10;
    var numMaxMg = Math.min(kiloMg, tavan), tavanNot = kiloMg > tavan ? `Toplam doz ${tavan} mg ile sınırlandı (ürün bilgisindeki en yüksek yetişkin dozu). ` : "";
    document.getElementById('textPtMaxDose').innerHTML = numMaxMg;
    var mathText = "Hesaplama: " +
        "<br>" + ptWeight + " kg × " + String(+maxDose.toFixed(2)).replace(".", ",") + " mg/kg = " + trSayi(kiloMg) + " mg" + (tavanNot ? "; en yüksek toplam doz " + tavan + " mg" : " (en yüksek doz)") +
        (kubUyari ? `<br><b class="uyari-metin">${kubUyari}</b>` : "") +
        (warning ? `<br><b class="uyari-metin">${warning}(${AAPD_LINK})</b>` : "");
    document.getElementById('textMath').innerHTML = mathText;
    // Türkiye'deki formlarla en fazla adet (aşağı yuvarlanır)
    var formlar = ANES_FORMLAR[ptLocal];
    setRx(formlar.length ? formlar.map(function (f) {
        return `<li><b>${ptLocal}, ${f[1]}</b>: en fazla <b>${trSayi(Math.floor(numMaxMg / f[0] * 10) / 10)} adet</b></li>`;
    }).join('') : `<li><b>${ptLocal}</b>: Türkiye'de epinefrinli dental ampul/kartuş formu ruhsatlı değil. Ruhsatlı form: epinefrinsiz %0,5 flakon (5 mg/mL); en fazla <b>${trSayi(Math.floor(numMaxMg / 5 * 10) / 10)} mL</b>.</li>`,
        "Türkiye'deki formlarla");
    // Yapılan miktar (aynı formdan adet; flakonda mL) girildiyse kalan da yazılır.
    var yapEl = document.getElementById('idGiven'), yap = yapEl ? +yapEl.value : 0;
    var satirlar = (formlar.length ? formlar : [[5, 'Epinefrinsiz %0,5 flakon (5 mg/mL)']]).map(function (f) {
        var bir = formlar.length ? ' adet' : ' mL', kalan = Math.floor((numMaxMg - yap * f[0]) / f[0] * 10) / 10;
        return [f[1], trSayi(Math.floor(numMaxMg / f[0] * 10) / 10) + bir].concat(yap > 0 ? [kalan >= 0 ? trSayi(kalan) + bir : '<b class="uyari-metin">sınır aşıldı</b>'] : []);
    });
    ozetYaz([{ etiket: ptLocal, deger: trSayi(numMaxMg), birim: 'mg', aciklama: 'en yüksek doz' }],
        { baslik: ['Form', 'En fazla'].concat(yap > 0 ? [trSayi(yap) + ' yapıldı, kalan'] : []), satir: satirlar },
        (formlar.length ? '' : "<p class=\"soluk not\">Türkiye'de epinefrinli dental ampul/kartuş formu ruhsatlı değil.</p>") +
        (tavanNot ? `<p class="soluk not">${tavanNot}</p>` : '') + (kubUyari ? `<p class="uyari-metin">${kubUyari}</p>` : '') +
        (warning ? `<p class="uyari-metin">${warning}(${AAPD_LINK})</p>` : ''));
}

function doPainCalc() {
    if (isBlank('idAgeNum') || isBlank('idWeightNum')) {
        showResult('Lütfen yaş ve kilo bilgilerini giriniz.', '');
        return;
    }
    var ptAgeNum = +document.getElementById('idAgeNum').value;
    var ptWeight = +document.getElementById('idWeightNum').value;
    var painMed = document.getElementById('idPainMed').value;

    function calcAce() {
        if (ptAgeNum < 12) {
            var minDose = Math.floor(ptWeight * 10);
            var maxDose = Math.floor(ptWeight * 15);
            var maxDaily = Math.floor(Math.min(ptWeight * 75, 1625));
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için <b>${painMed}</b> kullanımı:
            <br><b>4-6 saatte bir ${minDose}-${maxDose} mg/doz</b> (günde en çok ${maxDaily} mg; 1625 mg/gün'ü geçmemelidir; 24 saatte en fazla 5 doz).
            <br>Günlük doz hesaplanırken parasetamol içeren tüm ilaçlar birlikte düşünülmelidir.`,
                "Hesaplama:" +
                "<br>" + ptWeight + " kg × 10-15 mg/kg/doz (<12 yaş için) = 4-6 saatte bir " + minDose + "-" + maxDose + "mg/doz" +
                "<br>" + ptWeight + " kg × 75 mg/kg/gün = " + maxDaily + "mg/gün (en çok; 1625 mg'ı geçmemeli)",
                rx('Parasetamol', [[minDose, maxDose, '4-6 saatte bir']], ptAgeNum),
                `En çok ${maxDaily} mg/gün; 24 saatte en fazla 5 doz`);
        } else if (ptAgeNum >= 12) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için <b>${painMed}</b> kullanımı:
            <br><b>4-6 saatte bir 325-650 mg VEYA gerektikçe günde 3-4 defa 1000 mg</b> (en çok 3250 mg/gün).
            <br>Günlük doz hesaplanırken parasetamol içeren tüm ilaçlar birlikte düşünülmelidir.`,
                "Hesaplama: Yaşa bağlı hesaplanmıştır (≥12 yaş).",
                rx('Parasetamol', [[325, 650, '4-6 saatte bir'], [1000, 1000, 'gerektikçe günde 3-4 kez', 1000]], ptAgeNum),
                'En çok 3250 mg/gün');
        }
    }

    function calcIbu() {
        // AAPD 2026: günlük üst sınır 40 mg/kg ya da 2400 mg. Tek doz, yetişkin tek dozunu (800 mg) geçmez
        // (belgedeki genel kural: çocuk dozu yetişkin dozunu aşmamalı).
        var ibuMaxDaily = Math.floor(Math.min(ptWeight * 40, 2400));
        if (ptAgeNum < 0.5) {
            showResult(`<b>${painMed}</b> için 6 aydan küçük bebeklerde doz önerisi yoktur.`, "");
        } else if (ptAgeNum < 12) {
            var minDose = Math.floor(ptWeight * 4);
            var maxDose = Math.floor(Math.min(ptWeight * 10, 800));
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için <b>${painMed}</b> kullanımı:
            <br><b>6-8 saatte bir gerektikçe ${minDose}-${maxDose} mg/doz</b> (günde en çok ${ibuMaxDaily} mg).`,
                "Hesaplama: " +
                "<br>" + ptWeight + " kg × 4-10 mg/kg/doz (6 ay-12 yaş için) = 6-8 saatte bir " + minDose + "-" + maxDose + "mg/doz" +
                "<br>" + ptWeight + " kg × 40 mg/kg/gün = " + ibuMaxDaily + "mg/gün (en çok; 2400 mg'ı geçmemeli)",
                rx('İbuprofen', [[minDose, maxDose, 'gerektikçe 6-8 saatte bir']], ptAgeNum),
                `En çok ${ibuMaxDaily} mg/gün`);
        } else if (ptAgeNum < 18) {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için <b>${painMed}</b> kullanımı:
            <br><b>4-6 saatte bir gerektikçe 200-400 mg</b> (günde en çok ${ibuMaxDaily} mg).`,
                "Hesaplama: Yaşa bağlı hesaplanmıştır (≥12 yaş)." +
                "<br>" + ptWeight + " kg × 40 mg/kg/gün = " + ibuMaxDaily + "mg/gün (en çok; 2400 mg'ı geçmemeli)",
                rx('İbuprofen', [[200, 400, 'gerektikçe 4-6 saatte bir']], ptAgeNum),
                `En çok ${ibuMaxDaily} mg/gün`);
        } else {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için <b>${painMed}</b> kullanımı:
            <br><b>4-6 saatte bir gerektikçe 200-400 mg</b> (günde en çok 3200 mg)
            <br>VEYA
            <br><b>6-8 saatte bir gerektikçe 600-800 mg</b> (günde en çok 3200 mg).`,
                "Hesaplama: Yaşa bağlı hesaplanmıştır (≥18 yaş).",
                rx('İbuprofen', [[200, 400, 'gerektikçe 4-6 saatte bir'], [600, 800, 'gerektikçe 6-8 saatte bir']], ptAgeNum),
                'En çok 3200 mg/gün');
        }
    }

    function calcNap() {
        if (ptAgeNum < 18) {
            var minDose = Math.floor(Math.min(ptWeight * 5, 500));   // AAPD genel kuralı: çocuk dozu yetişkin tek dozunu (500 mg) aşmaz
            var maxDose = Math.floor(Math.min(ptWeight * 7, 500));
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için <b>${painMed}</b> kullanımı:
            <br><b>8-12 saatte bir gerektikçe ${minDose}-${maxDose} mg/doz</b> (tek doz en çok 500 mg; reçetesiz kullanımda en çok 600 mg/gün; hekim önerisiyle en çok 1000 mg/gün).`,
                "Hesaplama: " +
                "<br>" + ptWeight + " kg × 5-7 mg/kg/doz (<18 yaş için; hekim önerisiyle günde en çok 1000 mg) = 8-12 saatte bir " + minDose + "-" + maxDose,
                rx('Naproksen', [[minDose, maxDose, 'gerektikçe 8-12 saatte bir']], ptAgeNum),
                'Reçetesiz en çok 600 mg/gün; hekim önerisiyle 1000 mg/gün');
        } else {
            showResult(`<b>${ptAgeNum}</b> yaşında ve <b>${ptWeight}</b> kg bir hasta için <b>${painMed}</b> kullanımı:
            <br><b>Başlangıç dozu olarak 500 mg, daha sonra 12 saatte bir 250-500 mg VEYA 6-8 saatte bir 250 mg</b> (1. gün en çok 1250 mg/gün, sonrasında 1000 mg/gün).`,
                "Hesaplama: Yaşa bağlı hesaplanmıştır (≥18 yaş).",
                rx('Naproksen', [[500, 500, 'başlangıç dozu', 500], [250, 500, 'sonra 12 saatte bir']], ptAgeNum),
                '1. gün en çok 1250 mg; sonra 1000 mg/gün');
        }
    }

    switch (painMed) {
        case 'Parasetamol': calcAce(); break;
        case 'İbuprofen': calcIbu(); break;
        case 'Naproksen': calcNap(); break;
    }
}

// Antifungal ve antiviral: AAPD, Useful Medications for Oral Conditions 2026 (s. 705-706).
// Kapsam dışı: bağışıklığı baskılanmış hasta rejimleri ve topikal ajanlar (kiloya göre hesap gerektirmez).
function doAfAvCalc() {
    if (isBlank('idAgeNum') || isBlank('idWeightNum')) {
        showResult('Lütfen yaş ve kilo bilgilerini giriniz.', '');
        return;
    }
    var yas = +document.getElementById('idAgeNum').value, kg = +document.getElementById('idWeightNum').value;
    var sec = document.getElementById('idAfAvMed').value;
    var kim = `<b>${yas}</b> yaşında ve <b>${kg}</b> kg bir hasta için `;
    var fdaNot = '<br><i class="uyari-metin">Not: bu kullanım FDA onaylı değildir (AAPD).</i>';
    var kgDoz = function (mgkg, cap) { return Math.floor(Math.min(kg * mgkg, cap)); };
    var yok = function () { showResult('Bu yaş için kılavuzda doz önerisi yok.', ''); };

    switch (sec) {
        case 'flukonazol':
            if (yas < 18) {
                var ilk = kgDoz(6, 200), lo = kgDoz(3, 200), hi = kgDoz(6, 200);
                showResult(kim + `<b>Flukonazol</b> (oral kandidiyazis):<br><b>1. gün tek doz ${ilk} mg, sonra günde tek doz ${lo}-${hi} mg, 7-14 gün</b> (tek doz en çok 200 mg).
                    <br><i class="uyari-metin">Not: sitokrom P450 ile metabolize olan başka ilaç kullanan hastada dikkatle reçete edilir.</i>`,
                    `Hesaplama:<br>${kg} kg × 6 mg/kg = ${ilk} mg (1. gün)<br>${kg} kg × 3-6 mg/kg = günde ${lo}-${hi} mg (en çok 200 mg/doz)`,
                    rx('Flukonazol', [[ilk, ilk, '1. gün tek doz', 200], [lo, hi, 'sonra günde tek doz']], yas), 'Süre: 7-14 gün');
            } else {
                showResult(kim + `<b>Flukonazol</b> (oral kandidiyazis):<br><b>1. gün tek doz 200 mg, sonra günde tek doz 100-200 mg, 7-14 gün</b>.
                    <br><i class="uyari-metin">Not: sitokrom P450 ile metabolize olan başka ilaç kullanan hastada dikkatle reçete edilir.</i>`,
                    'Hesaplama: Yetişkin dozu kullanılmıştır',
                    rx('Flukonazol', [[200, 200, '1. gün tek doz', 200], [100, 200, 'sonra günde tek doz']], yas), 'Süre: 7-14 gün');
            }
            break;
        case 'nistatin':
            // Kiloya bağlı değil; AAPD "infants" / "children, adolescents, adults" ayrımı. ponytail: bebek sınırı 1 yaş alındı (kaynak yaş vermiyor).
            var bebek = yas < 1, ml = bebek ? '2' : '4–6';
            showResult(kim + `<b>Nistatin</b> oral süspansiyon (oral kandidiyazis):<br>` + (bebek
                ? '<b>Günde 4 kez 200.000 ünite (2 mL)</b>; dozun yarısı ağzın her iki yanına. 7-14 gün.'
                : '<b>Günde 4 kez 400.000-600.000 ünite (4-6 mL)</b>; ağızda birkaç dakika çalkalanıp yutulur. Belirtiler geçtikten sonra en az 48 saat sürdürülür. 7-14 gün.'),
                'Hesaplama: Yaşa bağlı sabit doz (100.000 ünite/mL süspansiyon).', '');
            ozetYaz([{ etiket: 'Nistatin', deger: ml, birim: 'mL/doz', aciklama: 'günde 4 kez' }],
                { baslik: ['Preparat', 'Doz başına'], satir: [['100.000 Ü/mL oral süspansiyon', ml + ' mL']] },
                '<p class="soluk not">Kullanımdan sonra 30 dakika yeme içme yok. Süspansiyon şeker içerir.</p>', 'Süre: 7-14 gün');
            break;
        case 'asiklovir-phgs':
            if (yas < 18) {
                var a1 = kgDoz(20, 800);
                showResult(kim + `<b>Asiklovir</b> (primer herpetik gingivostomatit):<br><b>Günde 4 kez ${a1} mg/doz, 5-7 gün</b> (tek doz en çok 800 mg).` + fdaNot,
                    `Hesaplama:<br>${kg} kg × 20 mg/kg/doz = ${a1} mg (en çok 800 mg/doz)`,
                    rx('Asiklovir', [[a1, a1, 'günde 4 kez', 800]], yas), 'Süre: 5-7 gün; ilk belirtide başlanır');
            } else {
                showResult(kim + `<b>Asiklovir</b> (primer herpetik gingivostomatit):<br><b>Günde 3 kez 400 mg, 5-10 gün</b>.` + fdaNot,
                    'Hesaplama: Yetişkin dozu kullanılmıştır', rx('Asiklovir', [[400, 400, 'günde 3 kez', 400]], yas), 'Süre: 5-10 gün; ilk belirtide başlanır');
            }
            break;
        case 'asiklovir-hl':
            if (yas < 12) {
                var a2 = kgDoz(20, 400);
                showResult(kim + `<b>Asiklovir</b> (herpes labialis):<br><b>Günde 4 kez ${a2} mg/doz, 7-10 gün ya da iyileşene kadar</b> (tek doz en çok 400 mg).` + fdaNot,
                    `Hesaplama:<br>${kg} kg × 20 mg/kg/doz = ${a2} mg (en çok 400 mg/doz)`,
                    rx('Asiklovir', [[a2, a2, 'günde 4 kez', 400]], yas), 'Süre: 7-10 gün; ilk belirtide başlanır');
            } else {
                showResult(kim + `<b>Asiklovir</b> (herpes labialis):<br><b>Günde 3 kez 400 mg, 5-10 gün ya da iyileşene kadar</b>.` + fdaNot,
                    'Hesaplama: Yaşa bağlı sabit doz (≥12 yaş).', rx('Asiklovir', [[400, 400, 'günde 3 kez', 400]], yas), 'Süre: 5-10 gün; ilk belirtide başlanır');
            }
            break;
        case 'valasiklovir-phgs':
            if (yas >= 0.25 && yas < 12) {
                var v1 = kgDoz(20, 1000);
                showResult(kim + `<b>Valasiklovir</b> (primer herpetik gingivostomatit):<br><b>12 saatte bir ${v1} mg/doz, 5-7 gün</b> (tek doz en çok 1000 mg).` + fdaNot,
                    `Hesaplama:<br>${kg} kg × 20 mg/kg/doz = ${v1} mg (en çok 1000 mg/doz)`,
                    rx('Valasiklovir', [[v1, v1, '12 saatte bir', 1000]], yas), 'Süre: 5-7 gün; ilk belirtide başlanır');
            } else if (yas >= 18) {
                showResult(kim + `<b>Valasiklovir</b> (primer herpetik gingivostomatit):<br><b>Günde 2 kez 1000 mg, 7-10 gün</b>.` + fdaNot,
                    'Hesaplama: Yetişkin dozu kullanılmıştır', rx('Valasiklovir', [[1000, 1000, 'günde 2 kez', 1000]], yas), 'Süre: 7-10 gün; ilk belirtide başlanır');
            } else yok();
            break;
        case 'valasiklovir-hl':
            if (yas >= 3 && yas < 12) {
                var v2 = kgDoz(20, 1000);
                showResult(kim + `<b>Valasiklovir</b> (herpes labialis):<br><b>12 saatte bir ${v2} mg/doz, 5-7 gün</b> (tek doz en çok 1000 mg).
                    <br><i class="uyari-metin">Not: bu yaş grubunda FDA onaylı değildir (AAPD).</i>`,
                    `Hesaplama:<br>${kg} kg × 20 mg/kg/doz = ${v2} mg (en çok 1000 mg/doz)`,
                    rx('Valasiklovir', [[v2, v2, '12 saatte bir', 1000]], yas), 'Süre: 5-7 gün; ilk belirtide başlanır');
            } else if (yas >= 12) {
                showResult(kim + `<b>Valasiklovir</b> (herpes labialis):<br><b>12 saatte bir 2000 mg, yalnız 1 gün</b> (en fazla 2 doz).`,
                    'Hesaplama: Yaşa bağlı sabit doz (≥12 yaş).', rx('Valasiklovir', [[2000, 2000, '12 saatte bir', 2000]], yas), 'Yalnız 1 gün, en fazla 2 doz; ilk belirtide başlanır');
            } else yok();
            break;
    }
}

// Acil ilaçlar: AAPD, Management of Medical Emergencies 2026 (s. 692-693). Yalnız kiloya göre hesaplanan ilaçlar.
function doEmergCalc() {
    if (isBlank('idWeightNum')) { showResult('Lütfen kilo bilgisini giriniz.', ''); return; }
    var kg = +document.getElementById('idWeightNum').value;
    var cocuk = document.getElementById('idEmergAge').value === 'cocuk';
    var s2 = function (x) { return String(+x.toFixed(2)).replace('.', ','); };   // trSayi tek ondalığa yuvarlar; burada 0,01 mg önemli
    var doz = function (mgkg, cap) { return Math.min(kg * mgkg, cap); };
    var epi = doz(0.01, cocuk ? 0.3 : 0.5), flu = doz(0.01, 0.2), fluTop = Math.min(kg * 0.05, 1), nal = doz(0.1, 2);
    var dzLo = doz(0.15, 10), dzHi = doz(0.2, 10), mid = doz(0.2, 10);
    var dz = dzLo === dzHi ? s2(dzLo) : s2(dzLo) + '–' + s2(dzHi);
    showResult(`<b>${kg}</b> kg hasta için acil ilaç dozları:` +
        `<br><b>Epinefrin (1 mg/mL) ${s2(epi)} mg IM</b> (uyluk orta-dış yan). Yanıt yoksa 5 dakikada bir, toplam 3 enjeksiyon.` +
        `<br><b>Flumazenil ${s2(flu)} mg IV</b>. 1 dakika arayla yinelenebilir; toplam en çok ${s2(fluTop)} mg.` +
        `<br><b>Nalokson ${s2(nal)} mg IV, IM ya da SC</b>. Yinelenebilir; toplam en çok 10 mg.` +
        `<br><b>Diazepam (5 mg/mL) ${dz} mg IV</b>. Bir kez yinelenebilir.` +
        `<br><b>Midazolam ${s2(mid)} mg IM, intranazal ya da IV</b>.`,
        `Hesaplama:<br>${kg} kg × 0,01 mg/kg = epinefrin (en çok ${cocuk ? '0,3' : '0,5'} mg)<br>${kg} kg × 0,01 mg/kg = flumazenil (en çok 0,2 mg; toplam 0,05 mg/kg ya da 1 mg)` +
        `<br>${kg} kg × 0,1 mg/kg = nalokson (en çok 2 mg)<br>${kg} kg × 0,15-0,2 mg/kg = diazepam (en çok 10 mg)<br>${kg} kg × 0,2 mg/kg = midazolam (en çok 10 mg)`);
    ozetYaz([{ etiket: 'Anafilaksi: epinefrin 1 mg/mL', deger: s2(epi), birim: 'mg IM', aciklama: '= ' + s2(epi) + ' mL' }],
        { baslik: ['Durum', 'İlaç', 'Doz'], satir: [
            ['Astım atağı', 'Salbutamol inhaler', '4-8 puf'],
            ['Astım atağı, yanıt yok', 'Epinefrin 1 mg/mL IM', s2(epi) + ' mg'],
            ['Benzodiazepin doz aşımı', 'Flumazenil IV', s2(flu) + ' mg'],
            ['Opioid doz aşımı', 'Nalokson IV/IM/SC', s2(nal) + ' mg'],
            ['Status epileptikus', 'Diazepam 5 mg/mL IV', dz + ' mg'],
            ['Status epileptikus', 'Midazolam IM/IN/IV', s2(mid) + ' mg']] },
        '<p class="soluk not">Salbutamol 20 dakikada bir, 2 doz daha yinelenir. Astımda epinefrin 5-15 dakikada bir, en çok 3 kez. Hafif alerjide difenhidramin, üretici talimatına göre ağızdan. Anafilakside 112 aranır.</p>',
        'Uyluk orta-dış yan. Yanıt yoksa 5 dakikada bir, toplam 3 enjeksiyon');
}

// Kreatinin klirensi: Cockcroft-Gault (Nephron 1976;16:31-41). Yalnız erişkin; çocukta geçerli değil.
function doCrClCalc() {
    var yas = +document.getElementById('idAgeNum').value, kg = +document.getElementById('idWeightNum').value, kr = +document.getElementById('idCr').value;
    if (!yas || !kg || !kr) { showResult('Lütfen yaş, kilo ve serum kreatinin değerini giriniz.', ''); return; }
    if (yas < 18) { showResult('Cockcroft-Gault formülü 18 yaş altında geçerli değildir.', ''); return; }
    var kadin = document.getElementById('idSex').value === 'k';
    var krkl = Math.round((140 - yas) * kg / (72 * kr) * (kadin ? 0.85 : 1));
    showResult(`Tahmini kreatinin klirensi: <b>${krkl} mL/dakika</b>`,
        `Hesaplama (Cockcroft-Gault):<br>(140 - ${yas}) * ${kg} kg / (72 * ${String(kr).replace('.', ',')} mg/dL)${kadin ? ' * 0,85 (kadın)' : ''} = ${krkl} mL/dakika`);
    ozetYaz([{ etiket: 'Tahmini KrKl', deger: krkl, birim: 'mL/dakika', aciklama: 'Cockcroft-Gault' }], null,
        '<p class="soluk not">Tahmindir. Gerçek ağırlıkla hesaplanır; obez hastada ve kreatinin hızla değişirken yanıltır.</p>');
}
