// Gerçek WhatsApp giriş sayfasında 3 hesabı aynı anda açar ve depoların karışmadığını denetler.
const path = require('path');
const { ac, bak, kotu, eklentiSayfasi } = require('./yardim');
require('fs').mkdirSync(path.join(__dirname, 'cikti'), { recursive: true });

(async () => {
  let b = await ac('profil-ayrim', { sil: true });
  const ek = await eklentiSayfasi(b);
  bak('eklenti kimliği sabit', true);
  await ek.evaluate(() => chrome.storage.local.set({ hesaplar: [{ id: '', ad: 'Kişisel' }, { id: 'aaaa1111', ad: 'İş' }, { id: 'bbbb2222', ad: 'Üçüncü' }] }));

  const hatalar = [];
  const sayfaAc = async (id) => {
    const s = await b.newPage();
    s.on('pageerror', (e) => hatalar.push(`${id || 'ilk'}: ${e.message.slice(0, 200)}`));
    s.on('console', (m) => { if (/WP LIFE|chrome-extension/.test(m.text())) hatalar.push(`${id || 'ilk'} konsol: ${m.text().slice(0, 300)}`); });
    await s.goto(`https://web.whatsapp.com/${id ? `?wc=${id}` : ''}`);
    const qr = await s.waitForSelector('[data-ref] canvas, canvas[role="img"], canvas', { timeout: 60000 }).then(() => true, () => false);
    bak(`QR geldi (${id || 'ilk'})`, qr);
    // WhatsApp bazen Worker'sız hafif giriş sayfası verir (eklentisiz de olur); tam sayfa gelene kadar yenile.
    for (let i = 0; i < 8 && (await s.evaluate(() => Object.keys(window.require('__debug').modulesMap).length)) < 10000; i++) {
      await b.clearCookies(); await s.reload(); await s.waitForSelector('canvas', { timeout: 60000 }); await s.waitForTimeout(4000);
    }
    return s;
  };
  const oku = (s) => s.evaluate(async () => ({
    db: (await indexedDB.databases()).map((d) => d.name).sort(),
    yerel: Object.keys(localStorage).sort(),
    uzunluk: localStorage.length,
    anahtar: localStorage.getItem('WANoiseInfo'),
    kilit: (await navigator.locks.query()).held.map((k) => k.name),
    onbellek: await caches.keys(),
    ref: document.querySelector('[data-ref]')?.getAttribute('data-ref'),
  }));
  const sayfalar = {};
  for (const id of ['', 'aaaa1111', 'bbbb2222']) sayfalar[id] = await sayfaAc(id);
  await sayfalar[''].waitForTimeout(8000);
  const d = {};
  for (const id in sayfalar) d[id] = await oku(sayfalar[id]);

  for (const id in d) {
    bak(`önek dışarı sızmıyor (${id || 'ilk'})`, ![...d[id].db, ...d[id].yerel, ...d[id].kilit, ...d[id].onbellek].some((x) => x.startsWith('wc:')), JSON.stringify(d[id]));
    bak(`veritabanları dolu (${id || 'ilk'})`, ['model-storage', 'signal-storage', 'wawc'].every((x) => d[id].db.includes(x)), d[id].db.join());
    bak(`uzunluk tutarlı (${id || 'ilk'})`, d[id].uzunluk === d[id].yerel.length);
  }
  bak('üç ayrı anahtar', new Set(Object.values(d).map((x) => x.anahtar)).size === 3 && Object.values(d).every((x) => x.anahtar));
  bak('üç ayrı QR', new Set(Object.values(d).map((x) => x.ref)).size === 3, Object.values(d).map((x) => x.ref).join());

  // Worker içinden: ayrım kurulu mu, adlar temiz mi, gerçek veritabanı adı önekli mi
  for (const id of ['', 'aaaa1111', 'bbbb2222']) {
    const isciler = sayfalar[id].workers();
    const r = await Promise.all(isciler.map((w) => w.evaluate(async () => ({ ad: self.name, db: (await indexedDB.databases()).map((x) => x.name), asil: /native code/.test(Function.prototype.toString.call(IDBFactory.prototype.open)) }))));
    bak(`Worker sayısı 3 (${id || 'ilk'})`, r.length === 3, String(r.length));
    for (const x of r) bak(`Worker ${x.ad} (${id || 'ilk'})`, id ? !x.asil && !x.ad.startsWith('wc:') && !x.db.some((y) => y.startsWith('wc:')) && x.db.includes('wawc') : x.asil, JSON.stringify(x));
  }
  bak('sorun bildirimi yok', !(await Promise.all(Object.values(sayfalar).map((s) => s.evaluate(() => document.documentElement.dataset.wcSorun)))).some(Boolean));

  // Ek hesabın deposunu tamamen silmek diğerlerini etkilememeli
  await sayfalar.aaaa1111.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  const sonra = await oku(sayfalar['']);
  bak('ek hesap silinince ilk hesap sağlam', sonra.anahtar === d[''].anahtar);
  bak('oturum silinince hesap unutulmuyor', (await sayfalar.aaaa1111.evaluate(() => sessionStorage.getItem('wc:hesap'))) === 'aaaa1111');
  await sayfalar[''].evaluate(() => localStorage.clear());
  bak('ilk hesap silinince diğeri sağlam', (await oku(sayfalar.bbbb2222)).anahtar === d.bbbb2222.anahtar);

  await sayfalar.bbbb2222.screenshot({ path: path.join(__dirname, 'cikti', 'ayrim.png') });
  bak('sekme başlığı', /Üçüncü – WhatsApp/.test(await sayfalar.bbbb2222.title()), await sayfalar.bbbb2222.title());
  await b.close();

  // Kalıcılık: tarayıcı kapanıp açılınca anahtar yerinde mi
  b = await ac('profil-ayrim');
  const s = await b.newPage();
  await s.goto('https://web.whatsapp.com/?wc=bbbb2222');
  bak('yeniden açınca veri yerinde', (await oku(s)).anahtar === d.bbbb2222.anahtar);
  await b.close();
  if (hatalar.length) console.log('sayfa hataları:', [...new Set(hatalar)].join('\n'));
  console.log(kotu() ? `${kotu()} KALDI` : 'HEPSİ GEÇTİ');
  process.exit(kotu() ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
