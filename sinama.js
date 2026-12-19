// Çalıştır: node sinama.js
// 1) Her girdi hatasız çalışıyor mu; anestezi mg'ı kilo × mg/kg ve toplam tavanla tutuyor mu?  1b) 2026 sınırları doğru mu?  2) Önerilen her form doz aralığının içinde mi?
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const DOSYA = 'hesaplayıcı.js';

function ortam(kod) {
    const el = {};
    const document = {
        getElementById: id => el[id] || null,
        createElement: () => ({ style: {} }),
    };
    for (const id of ['results', 'textResults', 'textMath', 'anesResultText', 'textPtWeight', 'textPtLocal', 'textPtMaxDose', 'textPtMaxCarpules',
        'idAgeNum', 'idWeightNum', 'idAntibioticMed', 'idPtType', 'idOral', 'idAllergy', 'idAgeGroup', 'idFluorideConc', 'localAnesthesia', 'idPainMed'])
        el[id] = { value: '', innerHTML: '', style: {} };
    el.results.appendChild = c => { el[c.id] = c; };
    const ctx = vm.createContext({ document });
    vm.runInContext(kod + '\n;globalThis.__ = { doAntibioticCalc, doProphCalc, doFlorCalc, doAnesCalc, doPainCalc,' +
        (kod.includes('function rxSecenek') ? 'rxSecenek, FORMLAR, rx' : '') + '};', ctx);
    return { el, f: ctx.__ };
}
const yeni = ortam(fs.readFileSync(DOSYA, 'utf8'));

const yaslar = ['', '0.2', '0.4', '1', '3', '5', '6', '9', '12', '15', '18', '40'], kilolar = ['', '4', '8', '12', '18', '25', '33', '40', '41', '55', '80'];
const durumlar = [];
for (const y of yaslar) for (const k of kilolar) {
    for (const m of ['Amoksisilin', 'Amoksisilin-klavulanik asit', 'Azitromisin', 'Sefaleksin', 'Klaritromisin', 'Klindamisin', 'Doksisiklin', 'Metronidazol', 'Fenoksimetilpenisilin'])
        durumlar.push(['doAntibioticCalc', { idAgeNum: y, idWeightNum: k, idAntibioticMed: m }]);
    for (const m of ['Parasetamol', 'İbuprofen', 'Naproksen']) durumlar.push(['doPainCalc', { idAgeNum: y, idWeightNum: k, idPainMed: m }]);
    for (const m of ['Lidokain %2 (+epinefrin)', 'Artikain %4 (+epinefrin)', 'Mepivakain %3 (epinefrinsiz)', 'Bupivakain %0,5 (+epinefrin)'])
        durumlar.push(['doAnesCalc', { idAgeNum: y, idWeightNum: k, localAnesthesia: m }]);
}
for (const t of ['adult', 'child']) for (const k of kilolar) for (const o of ['Yes', 'No']) for (const a of ['Yes', 'No'])
    durumlar.push(['doProphCalc', { idPtType: t, idWeightNum: k, idOral: o, idAllergy: a }]);
for (const g of ['ageGroup1', 'ageGroup2', 'ageGroup3', 'ageGroup4']) for (const c of ['fluorideConc1', 'fluorideConc2', 'fluorideConc3'])
    durumlar.push(['doFlorCalc', { idAgeGroup: g, idFluorideConc: c }]);

const ANES = { Lid: [4.4, 500], Art: [7, 500], Mep: [4.4, 300], Bup: [1.3, 90] };   // [mg/kg, yetişkin toplam tavanı mg]
let receteli = 0, uyanYok = 0;
for (const [fn, girdi] of durumlar) {
    for (const id in yeni.el) if ('value' in yeni.el[id]) yeni.el[id].value = '';
    for (const id of ['textResults', 'textMath', 'textPtMaxDose', 'textPtMaxCarpules']) yeni.el[id].innerHTML = '';
    Object.entries(girdi).forEach(([id, v]) => yeni.el[id].value = v);
    yeni.f[fn]();
    if (fn === 'doAnesCalc' && girdi.idAgeNum && girdi.idWeightNum) {
        const [mgkg, tavan] = ANES[girdi.localAnesthesia.slice(0, 3)], k = +girdi.idWeightNum * (+girdi.idAgeNum < 0.5 ? mgkg * 0.7 : mgkg);
        assert.strictEqual(+yeni.el.textPtMaxDose.innerHTML, Math.min(Math.floor(k * 10) / 10, tavan), `anestezi mg yanlış: ${JSON.stringify(girdi)}`);
    }
    const r = yeni.el.textRx ? yeni.el.textRx.innerHTML : '';
    if (r) receteli++;
    if (r.includes('uyan ruhsatlı form yok')) uyanYok++;
}

// 1b) AAPD 2026 sınırları
function agri(y, k, m) { Object.assign(yeni.el.idAgeNum, { value: y }); yeni.el.idWeightNum.value = k; yeni.el.idPainMed.value = m; yeni.f.doPainCalc(); return yeni.el.textResults.innerHTML; }
assert(agri('5', '18', 'Parasetamol').includes('günde en çok 1350 mg'));      // 18*75
assert(agri('11', '40', 'Parasetamol').includes('günde en çok 1625 mg'));     // tavan
assert(agri('30', '70', 'Parasetamol').includes('3250 mg/gün'));
assert(agri('5', '18', 'İbuprofen').includes('72-180 mg/doz</b> (günde en çok 720 mg)'));
assert(agri('11', '70', 'İbuprofen').includes('280-700 mg/doz</b> (günde en çok 2400 mg)'));
assert(agri('14', '50', 'İbuprofen').includes('günde en çok 2000 mg'));
assert(agri('0.3', '6', 'İbuprofen').includes('6 aydan küçük'));
assert(agri('30', '70', 'İbuprofen').includes('günde en çok 3200 mg'));
assert(agri('10', '32', 'Naproksen').includes('reçetesiz kullanımda en çok 600 mg/gün'));

assert(agri('15', '100', 'Naproksen').includes('500-500 mg/doz'));   // çocuk tek dozu yetişkin tek dozunu aşmaz
function ab(y, k, m) { Object.assign(yeni.el.idAgeNum, { value: y }); yeni.el.idWeightNum.value = k; yeni.el.idAntibioticMed.value = m; yeni.f.doAntibioticCalc(); return yeni.el.textResults.innerHTML; }
assert(ab('18', '60', 'Fenoksimetilpenisilin').includes('250-500 mg'));   // tam 18 yaş yetişkin dozu alır
for (const [t, o] of [['adult', 'Yes'], ['adult', 'No'], ['child', 'Yes'], ['child', 'No']]) {   // penisilin alerjisinde sefalosporin uyarısı
    Object.assign(yeni.el.idPtType, { value: t }); yeni.el.idWeightNum.value = '25'; yeni.el.idOral.value = o; yeni.el.idAllergy.value = 'Yes'; yeni.f.doProphCalc();
    assert(yeni.el.textResults.innerHTML.includes('anafilaksi'), `profilaksi uyarısı yok: ${t} ${o}`);
}

// 1c) anestezi: Türkiye formlarında adet × mg, maksimum dozu aşmaz
for (const [m, mgkg] of [['Lidokain %2 (+epinefrin)', 4.4], ['Artikain %4 (+epinefrin)', 7], ['Mepivakain %3 (epinefrinsiz)', 4.4]]) for (const k of [10, 18, 33, 70]) {
    Object.assign(yeni.el.idAgeNum, { value: '8' }); yeni.el.idWeightNum.value = String(k); yeni.el.localAnesthesia.value = m; yeni.f.doAnesCalc();
    const satir = [...yeni.el.textRx.innerHTML.matchAll(/\((\d+(?:,\d+)?) mg\)<\/b>: en fazla <b>(\d+(?:,\d+)?) adet/g)];
    assert(satir.length, m + ' için form satırı yok');
    for (const x of satir) assert(parseFloat(x[1].replace(',', '.')) * parseFloat(x[2].replace(',', '.')) <= k * mgkg + 1e-6, `${m} ${k} kg: doz aşıldı`);
}

// 2) her öneri aralık içinde; hacim 0,5 mL'nin katı ve sınırın altında
let oneri = 0;
for (const ilac in yeni.f.FORMLAR) for (let lo = 20; lo <= 2000; lo += 7) for (const gen of [0, 0.15, 0.5, 1]) for (const yas of [3, 10]) {
    const hi = lo * (1 + gen), cap = gen ? undefined : lo;
    for (const o of yeni.f.rxSecenek(ilac, lo, hi, cap, yas)) {
        oneri++;
        assert(o.mg >= o.lo - 1e-6 && o.mg <= o.hi + 1e-6, `${ilac} ${lo}-${hi}: ${o.etiket} ${o.miktar} = ${o.mg} mg aralık dışı`);
        if (!gen) assert(o.mg <= lo + 1e-6, `${ilac}: üst sınır ${lo} aşıldı (${o.mg})`);
        if (o.miktar.endsWith('mL')) { const v = parseFloat(o.miktar.replace(',', '.')); assert(v <= 30 && Math.abs(v * 2 - Math.round(v * 2)) < 1e-9); }
        else assert(yas >= 6, `${ilac}: ${yas} yaşa katı form önerildi`);
    }
}
// 3) baskı rehberi kodla tutuyor mu: rehberdeki her doz (sayı + birim: mg/kg, mg, g, ünite, mL, puf), data-kod ile bağlı
// kod bölümünde aynı biçimde (ör. "20-40 mg/kg") ya da çarpan/sabit olarak (ör. "* 20", "500)") geçmeli.
// Kodda doz değişip rehber güncellenmezse burada yakalanır. Birimsiz sayılar (saat, gün, yaş) denetlenmez.
const kaynak = fs.readFileSync(DOSYA, 'utf8');
function kodBolumu(anahtar) {
    let t = '';
    for (const a of anahtar.split('|')) {
        let i = -1, bulundu = false;
        while ((i = kaynak.indexOf(a, i + 1)) >= 0) {
            bulundu = true;
            const r = kaynak.slice(i + a.length), son = r.search(/\n\s*(function |case '|const )|\n}/);
            t += r.slice(0, son < 0 ? undefined : son) + '\n';
        }
        assert(bulundu, `rehber: "${a}" kodda yok`);
    }
    return t;
}
const kalip = x => x.replace(/\./g, '\\.?').replace(',', '[.,]');   // 0,25 = 0.25; 200.000 = 200000
let rehberDoz = 0;
for (const f of fs.readdirSync('.').filter(f => f.endsWith('.html'))) {
    for (const [, kod, ic] of fs.readFileSync(f, 'utf8').matchAll(/<tr data-kod="([^"]+)">([\s\S]*?)<\/tr>/g)) {
        const b = kodBolumu(kod), metin = ic.split(/<td>/).slice(2).join(' ').replace(/<[^>]+>/g, ' ');   // ilk hücre (ilaç ya da durum adı) sayılmaz
        for (const [s, lo, hi, u] of metin.matchAll(/(\d+(?:[.,]\d+)*)(?:\s*–\s*(\d+(?:[.,]\d+)*))?\s*(mg\/kg|mg|g(?![\wçğıöşü])|ünite|mL|puf)/g)) {
            rehberDoz++;
            const L = kalip(lo), H = hi && kalip(hi);
            const tutar = new RegExp(L + (hi ? '\\s*[-–]\\s*' + H : '') + '\\s*' + u.replace('/', '\\/')).test(b)
                || (u === 'g' && new RegExp('\\b' + Math.round(+lo.replace(',', '.') * 1000) + '\\b').test(b))             // 2 g = 2000
                || (u === 'mg/kg' && new RegExp('\\*\\s*' + L + '\\b').test(b) && (!hi || new RegExp('\\*\\s*' + H + '\\b').test(b)))   // kilo * 20
                || (u === 'mg/kg' && !hi && new RegExp('=\\s*' + L + ';').test(b))                                         // maxDose = 4.4;
                || (u === 'mg' && !hi && new RegExp('[(,\\[ :\'"]' + L + '[)\\],}\'" ]').test(b));                       // capped(x, 500), TAVAN: 90
            assert(tutar, `${f}: rehberdeki "${s}" (${kod}) kodla tutmuyor`);
        }
    }
}
console.log(`tamam: baskı rehberinde ${rehberDoz} doz kodla tutuyor`);
console.log(`tamam: ${durumlar.length} girdi hatasız; ${receteli} girdide reçete, ${uyanYok} girdide "uyan form yok"; ${oneri} öneri aralık içinde`);
if (process.argv[3]) for (const [y, k, m] of [['5', '18', 'Amoksisilin'], ['2', '12', 'Amoksisilin-klavulanik asit'], ['9', '30', 'Doksisiklin'], ['30', '70', 'Fenoksimetilpenisilin'], ['4', '16', 'Klaritromisin']]) {
    Object.assign(yeni.el.idAgeNum, { value: y }); yeni.el.idWeightNum.value = k; yeni.el.idAntibioticMed.value = m; yeni.f.doAntibioticCalc();
    console.log(`\n${m} ${y} yaş ${k} kg:\n` + yeni.el.textRx.innerHTML.replace(/<p[\s\S]*/, '').replace(/<\/li>/g, '\n').replace(/<[^>]+>/g, ''));
}
