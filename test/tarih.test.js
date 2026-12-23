const { tarihBul, tarihBulEn } = require('../arayuz/tarih.js');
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
const EN = [
  ['meeting tomorrow at 3', '2026-12-23 15:00', true],
  ['call Alex tomorrow at 9', '2026-12-23 09:00', true],
  ['dentist Friday 2:30pm', '2026-12-25 14:30', true],
  ['pay tax on January 15th', '2027-01-15 09:00', false],
  ['15 January 2028', '2028-01-15 09:00', false],
  ['next Tuesday', '2026-12-29 09:00', false],
  ['next Sunday at noon', '2027-01-03 12:00', true],
  ['in 2 hours', '2026-12-22 18:00', true],
  ['in half an hour', '2026-12-22 16:30', true],
  ['three days from now', '2026-12-25 09:00', false],
  ['in a week at 10', '2026-12-29 10:00', true],
  ['dinner tonight', '2026-12-22 20:00', true],
  ['dinner tonight at 8', '2026-12-22 20:00', true],
  ['tomorrow morning at 7', '2026-12-23 07:00', true],
  ['half past 3 tomorrow', '2026-12-23 15:30', true],
  ['day after tomorrow 11:15', '2026-12-24 11:15', true],
  ['25/12/2026 parcel', '2026-12-25 09:00', false],
  ['ring at 10', '2026-12-23 10:00', true],
  ['the 12 a.m. train', '2026-12-23 00:00', true],
  ['on sat', '2026-12-26 09:00', false],
  ['how are you', null],
  ['I sat in the sun', null],
  ['we ate at 3 places', null],
  ['may I ask you something', null],
  ['31/02/2027 is not a date', null],
];
let kotu = 0;
if (tarihBulEn('12/11/2026', simdi, true)?.t !== +new Date(2026, 11, 11, 9)) { kotu++; console.log('HATALI ABD tarih sırası'); }
for (const [m, b, s, bul] of [...T.map((x) => [x[0], x[1], x[2], tarihBul]), ...EN.map((x) => [x[0], x[1], x[2], tarihBulEn])]) {
  const r = bul(m, simdi);
  const g = r && `${new Date(r.t).toLocaleDateString('sv')} ${new Date(r.t).toTimeString().slice(0, 5)}`;
  if (g !== b || (r && r.saatli !== s)) { kotu++; console.log('HATALI', m, '=>', g, r?.saatli, 'beklenen', b, s); }
}
console.log(`${T.length + EN.length - kotu}/${T.length + EN.length} geçti`);
process.exit(kotu ? 1 : 0);
