// Testlerin ortak parçaları.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const E = process.env.EKLENTI_KLASORU || path.join(__dirname, '..');
const KIMLIK = 'lkdmeopfgegeoahlokjgmgbomjnokgme';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
let kotu = 0;
exports.kotu = () => kotu;
exports.bak = (ad, dogru, ek = '') => { console.log(dogru ? 'geçti ' : 'KALDI ', ad, dogru ? '' : ek); if (!dogru) kotu++; };
exports.ac = (profil, { sil = false, args = [], ...ek } = {}) => {
  const p = path.join(require('os').tmpdir(), 'wc', profil); // kısa yol: 260 karakter sınırı
  if (sil) fs.rmSync(p, { recursive: true, force: true });
  return chromium.launchPersistentContext(p, {
    headless: true, channel: 'chromium', userAgent: UA, locale: 'tr-TR', viewport: { width: 1280, height: 800 },
    args: [`--disable-extensions-except=${E}`, `--load-extension=${E}`, ...args], ...ek,
  });
};
// Eklentinin kendi sayfası: chrome.* API'lerine buradan erişilir.
// Testler makinenin diline bağlı kalmasın diye dil ayarları burada seçilir.
exports.eklentiSayfasi = async (b, dil = 'tr') => {
  const s = await b.newPage();
  for (let i = 0; ; i++) {
    try { await s.goto(`chrome-extension://${KIMLIK}/motor/belge.html`); break; } catch (e) { if (i > 10) throw e; await s.waitForTimeout(500); }
  }
  for (let i = 0; i < 20 && !(await s.evaluate(async () => (await chrome.storage.local.get('ayar')).ayar)); i++) await s.waitForTimeout(250);
  await s.evaluate(async (dil) => { const { ayar } = await chrome.storage.local.get('ayar'); await chrome.storage.local.set({ ayar: { ...ayar, dil, sesDili: 'turkish', ceviriDili: 'İngilizce' } }); }, dil);
  return s;
};
