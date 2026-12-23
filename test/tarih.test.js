const { tarihBul } = require('../arayuz/tarih.js');
// 22 Aralık 2026 Salı, 16:00
const simdi = new Date(2026, 11, 22, 16, 0);
const T = [
  ["yarın saat 3'te toplantı", '2026-12-23 15:00', true],
  ['cuma 14:30 dişçi', '2026-12-25 14:30', true],
  ['15 ocak vergi', '2027-01-15 09:00', false],
  ['haftaya salı ara', '2026-12-29 09:00', false],
  ['haftaya pazar', '2027-01-03 09:00', false],
  ['2 saat sonra ara', '2026-12-22 18:00', true],
  ['yarım saat sonra', '2026-12-22 16:30', true],
  ["akşam 8'de yemek", '2026-12-22 20:00', true],
  ['yarın sabah 7 buçukta', '2026-12-23 07:30', true],
  ['yarın öğlen buluşalım', '2026-12-23 12:00', true],
  ['25.12.2026 kargo', '2026-12-25 09:00', false],
  ['üç gün sonra', '2026-12-25 09:00', false],
  ["saat 10'da ara", '2026-12-23 10:00', true],
  ['bu akşam uğra', '2026-12-22 20:00', true],
  ['öbür gün 11.15', '2026-12-24 11:15', true],
  ['salı günü gel', '2026-12-29 09:00', false],
  ['nasılsın iyi misin', null],
  ['pazarlık yapalım mı', null],
  ['3 tane ekmek al', null],
  ['31.02.2027 olmaz', null],
  ['cumartesiye hazır olsun', '2026-12-26 09:00', false],
];
let kotu = 0;
for (const [m, b, s] of T) {
  const r = tarihBul(m, simdi);
  const g = r && `${new Date(r.t).toLocaleDateString('sv')} ${new Date(r.t).toTimeString().slice(0, 5)}`;
  if (g !== b || (r && r.saatli !== s)) { kotu++; console.log('HATALI', m, '=>', g, r?.saatli, 'beklenen', b, s); }
}
console.log(`${T.length - kotu}/${T.length} geçti`);
process.exit(kotu ? 1 : 0);
