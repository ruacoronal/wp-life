// Cümleden tarih ve saat okur. Hangi dilde okuyacağını arayüz dili belirler (en altta).
// Türkçe: "yarın saat 3'te", "cuma 14:30", "15 ocak", "2 saat sonra".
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

  // ---- İngilizce: "tomorrow at 3", "Friday 2:30pm", "January 15th", "in 2 hours" ----
  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const AY_EN = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
  const SAYI_EN = { an: 1, a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, 'half an': 0.5 };
  const N = `(\\d+(?:\\.\\d+)?|${Object.keys(SAYI_EN).sort((a, b) => b.length - a.length).join('|')})`;
  // "at 3" ancak arkasından cümle sonu ya da zaman sözcüğü gelirse saattir; "at 3 places" değildir.
  const SONRASI = `(?=\\s*(?:$|[,.;!?)]|(?:on|in the|for|with|and|to|today|tomorrow|tonight|this|next|sharp|${DAYS.join('|')}|${MONTHS.join('|')})(?![a-z])))`;
  function tarihBulEn(metin, simdi = new Date(), ayOnce = false) {
    let m = String(metin).toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
    const al = (k) => { const x = new RegExp(`(?<![\\p{L}\\d])${k}(?![\\p{L}\\d])`, 'u').exec(m); if (x) m = m.replace(x[0], ' '); return x; };
    const kaydir = (n) => { const g = new Date(simdi); g.setDate(g.getDate() + n); return g; };
    const kur = (g, a, y) => {
      const d = new Date(y ?? simdi.getFullYear(), a, g);
      if (d.getMonth() !== a || d.getDate() !== g) return null;
      if (y === null && d < new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate())) d.setFullYear(d.getFullYear() + 1);
      return d;
    };
    let gun = null;
    let e = al(`(?:in )${N} (minute|min|hour|hr|day|week|month)s?`) || al(`${N} (minute|min|hour|hr|day|week|month)s? (?:from now|later)`);
    if (e) {
      const n = SAYI_EN[e[1]] ?? Number(e[1]);
      if (/^min/.test(e[2])) return { t: +simdi + n * 60e3, saatli: true };
      if (/^h/.test(e[2])) return { t: +simdi + n * 3600e3, saatli: true };
      gun = new Date(simdi);
      if (e[2] === 'month') gun.setMonth(gun.getMonth() + n); else gun.setDate(gun.getDate() + n * (e[2] === 'week' ? 7 : 1));
    } else if ((e = al('(\\d{4})-(\\d{1,2})-(\\d{1,2})'))) gun = kur(+e[3], +e[2] - 1, +e[1]);
    else if ((e = al('(\\d{1,2})[./](\\d{1,2})[./](\\d{4}|\\d{2})'))) {
      const ters = +e[2] > 12 || (ayOnce && +e[1] <= 12);
      gun = kur(+(ters ? e[2] : e[1]), +(ters ? e[1] : e[2]) - 1, e[3].length === 2 ? 2000 + +e[3] : +e[3]);
    } else if ((e = al(`${AY_EN} (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?`))) gun = kur(+e[2], MONTHS.indexOf(e[1].slice(0, 3)), e[3] ? +e[3] : null);
    else if ((e = al(`(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${AY_EN}(?: (\\d{4}))?`))) gun = kur(+e[1], MONTHS.indexOf(e[2].slice(0, 3)), e[3] ? +e[3] : null);
    else if (al('day after tomorrow')) gun = kaydir(2);
    else if (al('(?:tomorrow|tmrw|tmr)')) gun = kaydir(1);
    else if (al('today') || /\b(?:tonight|this (?:morning|afternoon|evening))\b/.test(m)) gun = kaydir(0);
    else if ((e = al(`(?:(next|this|on|by) )?(${DAYS.join('|')})`) || al('(next|this|on|by) (sun|mon|tues?|wed|thu(?:rs?)?|fri|sat)'))) {
      const i = DAYS.findIndex((d) => d.startsWith(e[2].slice(0, 3)));
      // "next Tuesday": içinde bulunulan haftanın değil, sonraki pazartesiyle başlayan haftanın salısı
      gun = kaydir(e[1] === 'next' ? (((8 - simdi.getDay()) % 7) || 7) + ((i + 6) % 7) : (i - simdi.getDay() + 7) % 7 || 7);
    } else if (al('next week')) gun = kaydir(7);

    let s = null;
    let dk = 0;
    const sabah = /\bmorning\b/.test(m);
    const ogleden = /\bafternoon\b/.test(m);
    const aksam = /\b(?:evening|night|tonight)\b/.test(m);
    if ((e = al('(\\d{1,2})(?:[:.]([0-5]\\d))? ?(am|pm|a\\.m\\.?|p\\.m\\.?)')) && +e[1] >= 1 && +e[1] <= 12) { s = (+e[1] % 12) + (e[3][0] === 'p' ? 12 : 0); dk = +(e[2] || 0); }
    else if ((e = al('([01]?\\d|2[0-3]):([0-5]\\d)'))) { s = +e[1]; dk = +e[2]; if ((aksam || ogleden) && s < 12) s += 12; }
    else if ((e = al(`half past ${N}`)) || (e = al(`(?:at|by) ${N}${SONRASI}`)) || (e = al(`${N} o'clock`))) {
      s = SAYI_EN[e[1]] ?? Number(e[1]);
      if (/^half/.test(e[0])) dk = 30;
      if (!Number.isInteger(s) || s > 24) { s = null; dk = 0; }
      else { if ((aksam || ogleden) && s < 12) s += 12; else if (!sabah && s >= 1 && s <= 7) s += 12; if (s === 24) s = 0; } // "at 3" günlük dilde öğleden sonradır
    } else if (/\bnoon\b/.test(m)) s = 12;
    else if (gun && sabah) s = 9;
    else if (gun && ogleden) s = 15;
    else if (gun && aksam) s = 20;
    if (!gun && s === null) return null;
    const t = new Date(gun || simdi);
    t.setHours(s ?? 9, dk, 0, 0);
    if (!gun && t <= simdi) t.setDate(t.getDate() + 1);
    return { t: t.getTime(), saatli: s !== null };
  }

  globalThis.wcTarihBul = (metin, simdi) => (globalThis.wcDil?.dil === 'en' ? tarihBulEn(metin, new Date(simdi), globalThis.wcDil.yerel() === 'en-US') : tarihBul(metin, new Date(simdi)));
  if (typeof module !== 'undefined') module.exports = { tarihBul, tarihBulEn };
})();
