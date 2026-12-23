// npm run assets: ikonları, logoyu, yazı tiplerini ve kitaplıkları npm paketlerinden üretir. Üretilen dosyalar depoda durur.
const fs = require('fs'); const path = require('path');
const { simge, logo } = require('./logo');
const kok = path.join(__dirname, '..');
const paket = (p) => { const d = path.dirname(require.resolve(`${p}/package.json`)); return (...a) => path.join(d, ...a); };
// Bazı paketler package.json'ı dışa açmaz; klasörü ana dosyadan bul.
const klasor = (p) => { let d = path.dirname(require.resolve(p)); while (path.basename(d) !== p.split('/').pop()) d = path.dirname(d); return (...a) => path.join(d, ...a); };
const IK = {
  arti: 'plus', kalem: 'pencil', kapat: 'x', cop: 'trash-2', kilit: 'lock', kilitAcik: 'lock-open', goz: 'eye', gozKapali: 'eye-off',
  gun: 'sun', gorev: 'list-checks', takvim: 'calendar', sohbet: 'message-square', yanit: 'reply', ara: 'search', dosya: 'folder',
  ayar: 'settings', mikrofon: 'mic', dur: 'square', dil: 'languages', duzelt: 'spell-check', oner: 'sparkles', ses: 'audio-lines',
  kopyala: 'copy', sol: 'chevron-left', sag: 'chevron-right', zil: 'bell', saat: 'clock', yazdir: 'printer', indir: 'download',
  tamam: 'check', gonder: 'send', panel: 'panel-right', git: 'arrow-up-right',
};
const lucide = paket('lucide-static'); const ic = {};
for (const [ad, d] of Object.entries(IK)) ic[ad] = fs.readFileSync(lucide('icons', `${d}.svg`), 'utf8').replace(/<!--[\s\S]*?-->/g, '').match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1].replace(/\s*\n\s*/g, '').trim();
fs.writeFileSync(path.join(kok, 'arayuz', 'ikonlar.js'), `// Üretilmiş dosya (scripts/uret.js). Kaynak: lucide-static, ISC lisansı.\nglobalThis.wcIkon = ${JSON.stringify(ic, null, 1)};\n// Logo (scripts/logo.js). Renkler stil.js'ten gelir.\nglobalThis.wcLogo = ${JSON.stringify(logo('currentColor', 'var(--sol)', 'var(--sag)', 'var(--kesisim)', 'wl'))};\n`);
fs.writeFileSync(path.join(kok, 'docs', 'logo.svg'), logo('#0a2e25', '#0b8f69', '#a8e53a', '#0a5a45', 'a'));
fs.writeFileSync(path.join(kok, 'docs', 'logo-dark.svg'), logo('#ffffff', '#19b88a', '#b9f24d', '#0a5a45', 'd'));
const y = (k, h) => fs.copyFileSync(k, path.join(kok, 'yazitipi', h));
for (const f of ['unbounded', 'rubik']) { const p = paket(`@fontsource-variable/${f}`); for (const b of ['latin', 'latin-ext']) y(p('files', `${f}-${b}-wght-normal.woff2`), `${f}-${b}.woff2`); y(p('LICENSE'), `${f[0].toUpperCase()}${f.slice(1)}-LICENSE.txt`); }
const K = (...a) => path.join(kok, 'kitaplik', ...a); const tr = klasor('@huggingface/transformers'); const ort = klasor('onnxruntime-web');
fs.copyFileSync(tr('dist', 'transformers.min.js'), K('transformers.min.js')); fs.copyFileSync(tr('LICENSE'), K('transformers-LICENSE.txt'));
for (const u of ['mjs', 'wasm']) fs.copyFileSync(ort('dist', `ort-wasm-simd-threaded.asyncify.${u}`), K(`ort-wasm-simd-threaded.asyncify.${u}`));
(async () => {
  const t = await require('playwright').chromium.launch({ headless: true, channel: 'chromium' }); const s = await t.newPage();
  for (const b of [16, 48, 128]) {
    await s.setViewportSize({ width: b, height: b });
    await s.setContent(`<style>*{margin:0}body{background:transparent}svg{display:block}</style><svg width="${b}" height="${b}" viewBox="${b === 16 ? '1 1 22 22' : '0 0 24 24'}">${simge('#0fa077', '#a8e53a', '#0a5a45')}</svg>`);
    await s.screenshot({ path: path.join(kok, 'simgeler', `${b}.png`), omitBackground: true });
  }
  await t.close(); console.log('ok');
})();
