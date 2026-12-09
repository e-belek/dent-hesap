// Çalıştır: node sinama.js
// 1) AAPD 2026'da değişmeyen ilaçlarda doz metinleri eski sürümle (verilen ref) aynı mı?  1b) 2026 sınırları doğru mu?  2) Önerilen her form doz aralığının içinde mi?
const { execSync } = require('child_process');
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const DOSYA = 'hesaplayıcı.js';
const ref = process.argv[2] || '3e5ab11';   // reçete eklenmeden önceki commit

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
const eski = ortam(execSync(`git show ${ref}:./${DOSYA}`, { encoding: 'utf8' }));

const yaslar = ['', '0.2', '0.4', '1', '3', '5', '6', '9', '12', '15', '18', '40'], kilolar = ['', '4', '8', '12', '18', '25', '33', '40', '41', '55', '80'];
const durumlar = [];
for (const y of yaslar) for (const k of kilolar) {
    for (const m of ['Amoksisilin', 'Ko-Amoksilav', 'Azitromisin', 'Sefaleksin', 'Klaritromisin', 'Klindamisin', 'Doksisiklin', 'Metronidazol', 'Fenoksimetilpenisilin'])
        durumlar.push(['doAntibioticCalc', { idAgeNum: y, idWeightNum: k, idAntibioticMed: m }]);
    for (const m of ['Parasetamol', 'İbuprofen', 'Naproksen']) durumlar.push(['doPainCalc', { idAgeNum: y, idWeightNum: k, idPainMed: m }]);
    for (const m of ['Lidokain %2 (+epinefrin)', 'Artikain %4 (+epinefrin)', 'Mepivakain %3 (epinefrinsiz)', 'Bupivakain %0.5 (+epinefrin)'])
        durumlar.push(['doAnesCalc', { idAgeNum: y, idWeightNum: k, localAnesthesia: m }]);
}
for (const t of ['adult', 'child']) for (const k of kilolar) for (const o of ['Yes', 'No']) for (const a of ['Yes', 'No'])
    durumlar.push(['doProphCalc', { idPtType: t, idWeightNum: k, idOral: o, idAllergy: a }]);
for (const g of ['ageGroup1', 'ageGroup2', 'ageGroup3', 'ageGroup4']) for (const c of ['fluorideConc1', 'fluorideConc2', 'fluorideConc3'])
    durumlar.push(['doFlorCalc', { idAgeGroup: g, idFluorideConc: c }]);

const DEGISEN = ['Parasetamol', 'İbuprofen', 'Naproksen', 'Metronidazol', 'Klindamisin'];   // AAPD 2026 ile metni değişenler
let receteli = 0, uyanYok = 0;
for (const [fn, girdi] of durumlar) {
    const cikti = [eski, yeni].map(o => {
        for (const id in o.el) if ('value' in o.el[id]) { o.el[id].value = ''; }
        for (const id of ['textResults', 'textMath', 'textPtMaxDose', 'textPtMaxCarpules']) o.el[id].innerHTML = '';
        Object.entries(girdi).forEach(([id, v]) => o.el[id].value = v);
        o.f[fn]();
        return ['textResults', 'textMath', 'textPtMaxDose', 'textPtMaxCarpules'].map(id => o.el[id].innerHTML).join('|') + o.el.results.style.display;
    });
    if (fn === 'doAnesCalc') assert.strictEqual(yeni.el.textPtMaxDose.innerHTML, eski.el.textPtMaxDose.innerHTML, `anestezi mg değişti: ${JSON.stringify(girdi)}`);   // adet satırı kaldırıldı, mg aynı kalmalı
    else if (!DEGISEN.includes(girdi.idPainMed || girdi.idAntibioticMed)) assert.strictEqual(cikti[1], cikti[0], `doz metni değişti: ${fn} ${JSON.stringify(girdi)}`);
    const r = yeni.el.textRx ? yeni.el.textRx.innerHTML : '';
    if (r) receteli++;
    if (r.includes('uyan ruhsatlı form yok')) uyanYok++;
}

// 1b) AAPD 2026 sınırları
function agri(y, k, m) { Object.assign(yeni.el.idAgeNum, { value: y }); yeni.el.idWeightNum.value = k; yeni.el.idPainMed.value = m; yeni.f.doPainCalc(); return yeni.el.textResults.innerHTML; }
assert(agri('5', '18', 'Parasetamol').includes('maksimum günlük doz 1350mg'));      // 18*75
assert(agri('11', '40', 'Parasetamol').includes('maksimum günlük doz 1625mg'));     // tavan
assert(agri('30', '70', 'Parasetamol').includes('3250mg/gün'));
assert(agri('5', '18', 'İbuprofen').includes('72-180mg/doz</b> (maksimum günlük doz 720mg)'));
assert(agri('11', '70', 'İbuprofen').includes('280-700mg/doz</b> (maksimum günlük doz 2400mg)'));
assert(agri('14', '50', 'İbuprofen').includes('maksimum günlük doz 2000mg'));
assert(agri('0.3', '6', 'İbuprofen').includes('6 aydan küçük'));
assert(agri('30', '70', 'İbuprofen').includes('maksimum günlük doz 3200mg'));
assert(agri('10', '32', 'Naproksen').includes('reçetesiz kullanımda maksimum 600mg/gün'));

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
console.log(`tamam: ${durumlar.length} girdi, doz metinleri aynı; ${receteli} girdide reçete, ${uyanYok} girdide "uyan form yok"; ${oneri} öneri aralık içinde`);
if (process.argv[3]) for (const [y, k, m] of [['5', '18', 'Amoksisilin'], ['2', '12', 'Ko-Amoksilav'], ['9', '30', 'Doksisiklin'], ['30', '70', 'Fenoksimetilpenisilin'], ['4', '16', 'Klaritromisin']]) {
    Object.assign(yeni.el.idAgeNum, { value: y }); yeni.el.idWeightNum.value = k; yeni.el.idAntibioticMed.value = m; yeni.f.doAntibioticCalc();
    console.log(`\n${m} ${y} yaş ${k} kg:\n` + yeni.el.textRx.innerHTML.replace(/<p[\s\S]*/, '').replace(/<\/li>/g, '\n').replace(/<[^>]+>/g, ''));
}
