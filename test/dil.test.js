// Arayüzde geçen her metnin İngilizcesi var mı, sözlükte boşta kalan anahtar var mı, dil kendiliğinden doğru seçiliyor mu?
const fs = require('fs'); const path = require('path');
const kok = path.join(__dirname, '..');
require(path.join(kok, 'arayuz', 'dil.js'));
const D = globalThis.wcDil;
const ATLA = ['dil.js', 'ikonlar.js', 'tarih.js', 'stil.js'];
const oku = (d) => fs.readdirSync(path.join(kok, d)).filter((f) => f.endsWith('.js') && !ATLA.includes(f)).map((f) => fs.readFileSync(path.join(kok, d, f), 'utf8'));
const metinler = [fs.readFileSync(path.join(kok, 'arka.js'), 'utf8'), ...oku('arayuz'), ...oku('motor'), ...oku('cekirdek')];
const kod = metinler.join('\n').replace(/^\s*\/\/.*$/gm, '');
const gerek = new Set([...kod.matchAll(/\bC\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]));
// Arayüze Türkçe anahtarla ulaşan hatalar ([ayrıntı] çevrilmez); eklentinin kendi iç hataları hariç.
for (const m of kod.matchAll(/new Error\((?:[^'`()]*\? )?['`]([^'`]+)['`](?: : '([^']+)')?/g)) for (const x of [m[1], m[2]]) if (x && !/^(Bilinmeyen|WP LIFE:)/.test(x)) gerek.add(x.replace(/ \[.*$/s, ''));
for (const m of kod.matchAll(/sorunBildir\('([^']+)'/g)) gerek.add(m[1]);
let kotu = 0;
const bak = (ad, l) => { console.log(l.length ? 'KALDI ' : 'geçti ', ad, l.length ? l : ''); if (l.length) kotu++; };
for (const [dil, s] of Object.entries(D.SOZLUK)) {
  const yer = (m) => (m.match(/\{\d\}/g) || []).sort().join();
  bak(`${dil}: eksik çeviri`, [...gerek].filter((k) => !(k in s)));
  bak(`${dil}: kullanılmayan anahtar`, Object.keys(s).filter((k) => !kod.includes(k)));
  bak(`${dil}: yer tutucusu uyuşmayan`, Object.entries(s).filter(([k, v]) => yer(k) !== yer(v)).map(([k]) => k));
  bak(`${dil}: çevrilmemiş`, Object.entries(s).filter(([k, v]) => /[çğışöüÇĞİŞÖÜ]/.test(v)).map(([k]) => k));
}
// Sarılmadan ekrana giden Türkçe metin kalmasın.
bak('sarılmamış metin', [...kod.matchAll(/(?:h\('[a-z0-9]+', \{[^{}]*\}, |tost\(|dugme\(|metin: |placeholder: |title: |'aria-label': )(['`][^'`]*[çğışöüÇĞİŞÖÜ][^'`]*['`])/g)].map((m) => m[1]));
const tarayici = (d) => { globalThis.chrome = { i18n: { getUILanguage: () => d } }; D.sec(''); return D.dil; };
bak('tarayıcı diline göre seçim', [['tr', 'tr'], ['tr-TR', 'tr'], ['en-US', 'en'], ['de', 'en']].filter(([d, b]) => tarayici(d) !== b));
bak('elle seçim tarayıcıyı geçer', [D.sec('tr') && D.dil === 'tr', !D.sec('tr'), D.sec('en') && D.dil === 'en'].filter((x) => !x));
bak('tekil, çoğul ve ayrıntı', [[D.c('{0} görev', 1), '1 task'], [D.c('{0} görev', 2), '2 tasks'], [D.hata('WhatsApp değişmiş olabilir. [WAWebCmd]'), 'WhatsApp may have changed. [WAWebCmd]']].filter(([a, b]) => a !== b));
process.exit(kotu ? 1 : 0);
