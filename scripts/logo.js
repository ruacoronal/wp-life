// Logoyu üretir: iki mesaj balonu birleşip bir kalp olur, yazı Unbounded yazı tipinden çizgiye çevrilir.
const fontkit = require('fontkit'); const path = require('path');
const balon = (aci, renk) => `<rect x="7" y="0.9" width="10" height="19" rx="5" transform="rotate(${aci} 12 14.9)" fill="${renk}"/>`;
const simge = (sol, sag, kesisim, on = 'w') => `<defs><clipPath id="${on}"><rect x="7" y="0.9" width="10" height="19" rx="5" transform="rotate(-45 12 14.9)"/></clipPath></defs><g transform="translate(0 1.6)">${balon(-45, sol)}${balon(45, sag)}<g clip-path="url(#${on})">${balon(45, kesisim)}</g></g>`;
const yazi = (metin, boy) => {
  const dosya = path.join(path.dirname(require.resolve('@fontsource-variable/unbounded/package.json')), 'files', 'unbounded-latin-wght-normal.woff2');
  const f = fontkit.openSync(dosya).getVariation({ wght: 900 }); const r = f.layout(metin); const o = boy / f.unitsPerEm; let x = 0; let d = '';
  r.glyphs.forEach((g, i) => { d += g.path.scale(o, -o).translate(x, 0).toSVG(); x += r.positions[i].xAdvance * o; });
  return { d: d.replace(/-?\d+\.\d+/g, (n) => String(Math.round(n * 100) / 100)), en: Math.ceil(x), buyuk: f.capHeight * o };
};
const logo = (murekkep, sol, sag, kesisim, on) => { const y = yazi('WP LIFE', 21); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${31 + y.en} 24" role="img" aria-label="WP LIFE">${simge(sol, sag, kesisim, on)}<path transform="translate(30 ${(12 + y.buyuk / 2).toFixed(2)})" d="${y.d}" fill="${murekkep}"/></svg>`; };
module.exports = { simge, logo };
