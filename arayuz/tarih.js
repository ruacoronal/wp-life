// Türkçe cümleden tarih ve saat okur: "yarın saat 3'te", "cuma 14:30", "15 ocak", "2 saat sonra".
(() => {
  'use strict';
  const GUNLER = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
  const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
  const SAYILAR = { bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, 'on bir': 11, 'on iki': 12, yarım: 0.5 };
  const SAYI = `\\d+(?:[.,]\\d+)?|${Object.keys(SAYILAR).sort((a, b) => b.length - a.length).join('|')}`;
  // JS'in \b sınırı Türkçe harfleri tanımaz; kendi sınırımızı kuruyoruz.
  const B = '(?<![\\p{L}\\d])';
  const S = '(?![\\p{L}\\d])';
  const EK = "(?:['’]?(?:de|da|te|ta|ye|ya|e|a|den|dan|ten|tan|i|ı|u|ü|yi|yı|na|ne|nde|nda))?";
  const re = (k) => new RegExp(k, 'u');
  const sayi = (s) => SAYILAR[s] ?? Number(s.replace(',', '.'));

  // Döner: { t: ms, saatli: bool } ya da null. Saat yoksa t, o günün 09:00'ıdır.
  function tarihBul(metin, simdi = new Date()) {
    const m = String(metin).toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
    let e = re(`${B}(${SAYI}) (dakika|dk|saat|gün|hafta|ay) (?:sonra|içinde)`).exec(m);
    if (e) {
      const n = sayi(e[1]);
      const t = new Date(simdi);
      if (e[2] === 'dakika' || e[2] === 'dk') return { t: t.getTime() + n * 60e3, saatli: true };
      if (e[2] === 'saat') return { t: t.getTime() + n * 3600e3, saatli: true };
      if (e[2] === 'ay') t.setMonth(t.getMonth() + n);
      else t.setDate(t.getDate() + n * (e[2] === 'hafta' ? 7 : 1));
      return saatEkle(m.replace(e[0], ' '), t, simdi, true);
    }

    let gun = null;
    let kalan = m;
    const al = (kalip) => {
      const x = re(kalip).exec(kalan);
      if (x) kalan = kalan.replace(x[0], ' ');
      return x;
    };
    const kaydir = (n) => { const g = new Date(simdi); g.setDate(g.getDate() + n); return g; };

    if ((e = al(`${B}(\\d{1,2})[./](\\d{1,2})[./](\\d{4}|\\d{2})${S}`))) {
      gun = kur(+e[1], +e[2] - 1, e[3].length === 2 ? 2000 + +e[3] : +e[3]);
    } else if ((e = al(`${B}(\\d{1,2}) (${AYLAR.join('|')})${EK}(?: (\\d{4}))?${S}`))) {
      gun = kur(+e[1], AYLAR.indexOf(e[2]), e[3] ? +e[3] : null);
    } else if (al(`${B}öbür gün${S}`) || al(`${B}ertesi gün${S}`)) {
      gun = kaydir(2);
    } else if (al(`${B}yarın${EK}${S}`)) {
      gun = kaydir(1);
    } else if (al(`${B}bugün${EK}${S}`) || re(`${B}bu (?:akşam|gece|sabah|öğlen)${S}`).test(kalan)) {
      gun = kaydir(0);
    } else if ((e = al(`${B}(haftaya|gelecek hafta|önümüzdeki hafta|önümüzdeki|bu)? ?(${GUNLER.join('|')})(?: günü)?${EK}${S}`))) {
      let fark = (GUNLER.indexOf(e[2]) - simdi.getDay() + 7) % 7 || 7;
      if (/hafta/.test(e[1] || '')) {
        // "haftaya salı": içinde bulunulan haftanın değil, sonraki pazartesiyle başlayan haftanın salısı
        const pazartesiye = ((8 - simdi.getDay()) % 7) || 7;
        fark = pazartesiye + ((GUNLER.indexOf(e[2]) + 6) % 7);
      }
      gun = kaydir(fark);
    } else if (al(`${B}(?:haftaya|gelecek hafta|önümüzdeki hafta)${S}`)) {
      gun = kaydir(7);
    }
    return saatEkle(kalan, gun, simdi, false);

    function kur(g, a, y) {
      const d = new Date(y ?? simdi.getFullYear(), a, g);
      if (d.getMonth() !== a || d.getDate() !== g) return null;
      const bugun = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
      if (y === null && d < bugun) d.setFullYear(d.getFullYear() + 1);
      return d;
    }
  }

  function saatEkle(m, gun, simdi, gunKesin) {
    const sabah = re(`${B}sabah`).test(m);
    const aksam = re(`${B}(?:akşam|gece|öğleden sonra|ikindi)`).test(m);
    let s = null;
    let dk = 0;
    let e;
    if ((e = re(`${B}([01]?\\d|2[0-3])[:.]([0-5]\\d)${S}`).exec(m))) {
      s = +e[1]; dk = +e[2];
      if (aksam && s < 12) s += 12;
    } else if ((e = re(`${B}saat (${SAYI})( buçuk)?`).exec(m)) ||
               (e = re(`${B}(${SAYI})( buçuk)?['’]?(?:de|da|te|ta)${S}`).exec(m)) ||
               (e = re(`${B}(?:sabah|akşam|gece|öğleden sonra) (${SAYI})( buçuk)?${S}`).exec(m)) ||
               (e = re(`${B}(${SAYI})( buçuk)(?:ta)?${S}`).exec(m))) {
      s = sayi(e[1]);
      if (!Number.isInteger(s) || s > 24) s = null;
      else {
        dk = e[2] ? 30 : 0;
        // "saat 3'te" günlük dilde öğleden sonradır; "sabah" denmişse değil.
        if (aksam && s < 12) s += 12;
        else if (!sabah && s >= 1 && s <= 7) s += 12;
        if (s === 24) s = 0;
      }
    } else if (re(`${B}öğlen|${B}öğle${S}`).test(m)) s = 12;
    else if (gun && sabah) s = 9;
    else if (gun && aksam) s = 20;

    if (!gun && s === null) return null;
    const t = new Date(gun || simdi);
    t.setHours(s ?? 9, dk, 0, 0);
    if (!gun && !gunKesin && t <= simdi) t.setDate(t.getDate() + 1);
    return { t: t.getTime(), saatli: s !== null };
  }

  globalThis.wcTarihBul = tarihBul;
  if (typeof module !== 'undefined') module.exports = { tarihBul };
})();
