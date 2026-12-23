// Bütün araçlar, oturumu açık WhatsApp taklidinde. Yapay zekâ kısmı gerçek modellerle çalışır (profil-model).
const fs = require('fs');
const path = require('path');
const { ac, bak, kotu, eklentiSayfasi } = require('./yardim');
const YZ = process.argv.includes('--yz');
fs.mkdirSync(path.join(__dirname, 'cikti'), { recursive: true });
const cikti = (ad) => path.join(__dirname, 'cikti', ad);

(async () => {
  const b = await ac(YZ ? 'profil-model' : 'profil-islev', { sil: !YZ, acceptDownloads: true, args: YZ ? ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] : [] });
  const html = fs.readFileSync(path.join(__dirname, 'sahte.html'), 'utf8');
  await b.route('https://web.whatsapp.com/**', (r) => (r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
  const ek = await eklentiSayfasi(b);
  if (YZ) await ek.evaluate(() => chrome.storage.local.set({ gorevler: [], yanitlar: [], zamanli: [], beklenen: [], kartlar: {}, dokumler: {}, kilitli: {}, sifre: null }));
  const depo = (k) => ek.evaluate(async (k) => (await chrome.storage.local.get(k))[k], k);
  const hatalar = [];
  const sayfa = async (id = '') => {
    const s = await b.newPage();
    s.on('pageerror', (e) => hatalar.push(e.message));
    s.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && /WP LIFE/.test(m.text())) hatalar.push(m.text()); });
    await s.goto(`https://web.whatsapp.com/${id ? `?wc=${id}` : ''}`);
    await s.waitForSelector('[data-wc-sohbet]');
    return s;
  };
  const s = await sayfa();
  await s.waitForTimeout(500);
  const P = s.locator('.panel');
  const satir = (ad) => s.locator('#pane-side [role=row]', { hasText: ad });
  const kutu = () => s.locator('#main footer [contenteditable]');

  // ---- Liste ve panel ----
  bak('her satır doğru sohbetle işaretli', JSON.stringify(await s.$$eval('[data-wc-sohbet]', (l) => l.map((x) => x.dataset.wcSohbet).sort())) === JSON.stringify(['120363000000000001@g.us', '222333444555@lid', '905321112233@c.us', '905334445566@c.us']));
  bak('okunmamış sayısı çubukta', (await s.locator('.hesap .sayi').textContent()) === '2');
  await s.keyboard.press('Alt+b');
  await P.getByText('Cevap bekleyenler').waitFor();
  await P.getByRole('button', { name: 'Elif' }).first().waitFor();
  const bugun = await P.innerText();
  bak('cevap bekleyenler doğru', /Ayşe Yılmaz\n\d+ saat oldu/.test(bugun) && /Elif\n2 gün oldu/.test(bugun) && !/Can Demir/.test(bugun), bugun);
  await s.screenshot({ path: cikti('bugun.png') });
  await P.getByRole('button', { name: 'Cevap gerekmiyor' }).first().click();
  await s.waitForTimeout(500);
  bak('"cevap gerekmiyor" listeden düşürüyor', !/Elif\n2 gün/.test(await P.innerText()));

  // ---- Görevler ----
  await s.keyboard.press('Alt+t');
  await P.getByLabel('Yeni görev').fill('yarın 9’da Ali’yi ara');
  await P.getByLabel('Yeni görev').press('Enter');
  await s.waitForTimeout(400);
  let g = await depo('gorevler');
  const yarin9 = new Date(); yarin9.setDate(yarin9.getDate() + 1); yarin9.setHours(9, 0, 0, 0);
  bak('görev tarihi metinden', g.length === 1 && g[0].t === +yarin9, JSON.stringify(g));
  await s.screenshot({ path: cikti('gorevler.png') });
  await P.getByRole('checkbox').first().click();
  await s.waitForTimeout(300);
  bak('görev tamamlanıyor', !!(await depo('gorevler'))[0].bitti);

  // ---- Mesajdan görev ----
  await satir('Ayşe').click();
  await s.locator('#main .liste').waitFor();
  await s.waitForTimeout(300);
  await s.getByText('doktor randevum').hover();
  await s.locator('.arti-dugme').click();
  await s.screenshot({ path: cikti('mesaj-menu.png') });
  await s.getByRole('menuitem', { name: 'Görev ekle' }).click();
  await s.getByRole('button', { name: 'Kaydet' }).click();
  await s.waitForTimeout(300);
  g = await depo('gorevler');
  bak('mesajdan görev, sohbet ve tarihle', g[1]?.t === +yarin9 && g[1].sohbet === '905321112233@c.us' && /_K0004$/.test(g[1].mesaj), JSON.stringify(g[1]));

  // ---- Sohbet kartı ----
  await s.keyboard.press('Alt+s');
  await P.getByLabel('Not', { exact: true }).fill('Kedisi var');
  await P.getByLabel('Etiketler').fill('aile, komşu');
  await P.getByLabel('Etiketler').press('Tab');
  await s.waitForTimeout(400);
  const kart = (await depo('kartlar'))['|905321112233@c.us'];
  bak('not ve etiket', kart?.not === 'Kedisi var' && kart.etiket.join() === 'aile,komşu', JSON.stringify(kart));
  await P.getByLabel('Zamanlı mesaj').fill('Geçmiş olsun, nasıl geçti?');
  await P.getByLabel('Ne zaman').fill('2030-01-05T10:00');
  await P.getByRole('button', { name: 'Zamanla' }).click();
  await s.waitForTimeout(400);
  const z = (await depo('zamanli'))[0];
  bak('zamanlı mesaj kaydı', z?.metin === 'Geçmiş olsun, nasıl geçti?' && z.t === +new Date('2030-01-05T10:00'));
  await s.screenshot({ path: cikti('sohbet.png') });
  const [belge] = await Promise.all([b.waitForEvent('page'), P.getByRole('button', { name: 'PDF yap' }).click()]);
  await belge.getByText('Bahçeden').waitFor();
  const bt = await belge.innerText('body');
  bak('PDF dökümü', /Ayşe Yılmaz/.test(bt) && /Sesli mesaj/.test(bt) && /Ben/.test(bt) && !/KUCUKRESIM/.test(bt));
  await belge.close();

  // ---- Hızlı yanıt ve yazı kutusu ----
  await s.keyboard.press('Alt+y');
  await P.getByLabel('Kısayol').fill('/adres');
  await P.getByLabel('Metin', { exact: true }).fill('Merhaba {ad}, adres: Çınar Sokak 5');
  await P.getByRole('button', { name: 'Kaydet' }).click();
  await s.waitForTimeout(400);
  await kutu().click();
  await s.keyboard.type('/ad');
  await s.locator('.menu').waitFor();
  await s.keyboard.press('Enter');
  await s.waitForTimeout(400);
  bak('hızlı yanıt kutuya yazılıyor', (await kutu().innerText()).trim() === 'Merhaba Ayşe, adres: Çınar Sokak 5', await kutu().innerText());
  await s.screenshot({ path: cikti('yanitlar.png') });

  // ---- Ara ----
  await s.keyboard.press('Alt+a');
  await P.getByLabel('Ara', { exact: true }).last().fill('randevu');
  await P.getByText('doktor randevum').click();
  await s.waitForTimeout(400);
  bak('arama mesaja götürüyor', /_K0004$/.test(await s.evaluate(() => window.gidilen)));
  await P.getByRole('searchbox').fill('kedi');
  await P.getByText('Kedisi var').waitFor();
  bak('arama notu buluyor', true);

  // ---- Kaydetmeden yaz ----
  await s.keyboard.press('Alt+b');
  await P.getByLabel('Telefon numarası').fill('0544 555 66 77');
  await P.getByRole('button', { name: 'Sohbeti aç' }).click();
  await s.waitForTimeout(500);
  bak('kaydetmeden yaz', /\+905445556677/.test(await s.innerText('#main header')));

  // ---- Sohbet kilidi ----
  await satir('Elif').click({ button: 'right' });
  await s.getByRole('menuitem', { name: 'Sohbeti kilitle' }).click();
  await s.getByLabel('Yeni şifre', { exact: true }).fill('gizli1');
  await s.getByLabel('Yeni şifre, tekrar').fill('gizli1');
  await s.getByRole('button', { name: 'Kaydet' }).last().click();
  await s.locator('[data-wc-kilitli]').waitFor();
  bak('şifre açık yazılmıyor', !JSON.stringify(await ek.evaluate(() => chrome.storage.local.get(null))).includes('gizli1'));
  await s.waitForTimeout(300);
  await s.screenshot({ path: cikti('kilitli.png') });
  await s.evaluate(() => { window.sayfayaUlasan = null; });
  await satir('Elif').click({ force: true });
  await s.getByText('Bu sohbet kilitli').waitFor();
  bak('tıklama WhatsApp’a ulaşmıyor', (await s.evaluate(() => window.sayfayaUlasan)) === null);
  await s.getByLabel('Şifre', { exact: true }).fill('yanlis');
  await s.getByRole('button', { name: 'Aç', exact: true }).click();
  await s.getByText('Şifre yanlış').waitFor();
  bak('yanlış şifre açmıyor', !/Elif/.test(await s.innerText('#main header')));
  await s.getByLabel('Şifre', { exact: true }).fill('gizli1');
  await s.getByRole('button', { name: 'Aç', exact: true }).click();
  await s.waitForFunction(() => /Elif/.test(document.querySelector('#main header')?.innerText), null, { timeout: 5000 });
  bak('doğru şifre açıyor', !(await s.evaluate(() => document.documentElement.hasAttribute('data-wc-ortu'))));
  await satir('Can').click();
  await s.waitForTimeout(300);
  await s.evaluate(() => window.require('WAWebCmd').Cmd.openChatBottom({ chat: window.sahte.sohbet.elif }));
  await s.waitForTimeout(400);
  bak('başka yoldan açılınca örtülüyor', await s.evaluate(() => getComputedStyle(document.querySelector('#main .liste')).visibility === 'hidden'));
  await s.keyboard.press('Alt+a');
  await P.getByRole('searchbox').fill('raporu');
  await P.getByText('Bir şey bulunamadı').waitFor();
  bak('arama kilitli sohbeti göstermiyor', true);
  await satir('Can').click();

  // ---- Bildirimler ----
  const bildirim = (baslik) => s.evaluate((t) => { const n = new Notification(t, { body: 'gizli içerik' }); return [n.title, n.body ?? null]; }, baslik);
  bak('kilitli sohbetin bildirimi içeriksiz', JSON.stringify(await bildirim('Elif')) === JSON.stringify(['WhatsApp', 'Yeni mesaj']));
  bak('diğer bildirim olduğu gibi', JSON.stringify(await bildirim('Can Demir')) === JSON.stringify(['Can Demir', 'gizli içerik']));
  await ek.evaluate(async () => { const { ayar } = await chrome.storage.local.get('ayar'); await chrome.storage.local.set({ ayar: { ...ayar, sessizAcik: true, sessizBas: '00:00', sessizSon: '23:59', sessizIstisna: ['Ayşe Yılmaz'] } }); });
  await s.waitForTimeout(500);
  bak('sessiz saatte bildirim yok', !((await s.evaluate(() => new Notification('Can Demir') instanceof Notification))));
  bak('istisna kişi geçiyor', (await bildirim('Ayşe Yılmaz'))[1] === 'gizli içerik');
  await ek.evaluate(async () => { const { ayar } = await chrome.storage.local.get('ayar'); await chrome.storage.local.set({ ayar: { ...ayar, sessizAcik: false } }); });

  // ---- Cevap gelmezse hatırlat ----
  await satir('Can').click({ button: 'right' });
  await s.getByRole('menuitem', { name: 'Cevap gelmezse hatırlat' }).click();
  await s.getByRole('button', { name: '2 saat sonra' }).click();
  await s.waitForTimeout(400);
  bak('hatırlatma kuruldu', (await depo('beklenen')).length === 1);
  await s.evaluate(() => window.sahte.mesaj(window.sahte.sohbet.can, 'geldim', { yeni: true }));
  await s.waitForTimeout(600);
  bak('cevap gelince siliniyor', (await depo('beklenen')).length === 0);
  bak('yeni mesajla sayı artıyor', (await s.locator('.hesap .sayi').textContent()) === '3');

  // ---- Zamanı gelen bildirimler (arka plan) ----
  const sw = async () => b.serviceWorkers()[0] || (await Promise.all([b.waitForEvent('serviceworker', { timeout: 5000 }).catch(() => null), ek.evaluate(() => chrome.runtime.sendMessage({ hedef: 'arka', tur: 'hepsineSor', is: 'x' }))]))[0] || b.serviceWorkers()[0];
  const arka = await sw();
  if (arka) {
    await arka.evaluate(() => denetle(Date.parse('2030-01-06T10:00')));
    const l = await arka.evaluate(() => chrome.notifications.getAll());
    bak('görev ve zamanlı mesaj bildirimi', Object.keys(l).some((k) => k.startsWith('gorev:')) && Object.keys(l).some((k) => k.startsWith('zamanli:')), JSON.stringify(l));
    await arka.evaluate((id) => bildirimIsi(`zamanli:${id}`, 0), z.id);
    await s.waitForTimeout(800);
    bak('bildirimden sohbet açılıp metin yazılıyor', /Ayşe/.test(await s.innerText('#main header')) && /nasıl geçti/.test(await kutu().innerText()));
    bak('mesaj gönderilmiyor, kayıt düşüyor', (await depo('zamanli')).length === 0);
  } else bak('arka plana ulaşıldı', false);

  // ---- Yapay zekâ, gerçek modelle ----
  if (YZ) {
    await s.evaluate((v) => { window.sahteSes = Uint8Array.from(atob(v), (c) => c.charCodeAt(0)); }, fs.readFileSync(cikti('tr.wav')).toString('base64'));
    await s.locator('.wc-dokum').getByRole('button', { name: 'Yazıya dök' }).click();
    await s.locator('.wc-dokum').getByRole('button', { name: 'Görev yap' }).waitFor({ timeout: 180000 });
    const d = await s.locator('.wc-dokum .dokum').innerText();
    bak('ses mesajın altında yazıya dökülüyor', /toplantı var/.test(d), d);
    await s.screenshot({ path: cikti('dokum.png') });
    await kutu().click();
    await s.keyboard.press('Control+a');
    await s.keyboard.type('yarın gelemicem ya kusura bakma, haftaya yapalımmı 😅');
    await s.getByRole('button', { name: 'Düzelt' }).click();
    await s.waitForFunction(() => !/yapalımmı/.test(document.querySelector('#main footer').innerText), null, { timeout: 240000 }).catch(() => {});
    console.log('   düzelt →', await kutu().innerText());
    bak('düzelt kutudaki yazıyı değiştiriyor', /yapalım mı/.test(await kutu().innerText()));
    await s.keyboard.press('Alt+s');
    await P.getByRole('button', { name: 'Özetle' }).click();
    await s.waitForTimeout(8000);
    console.log('   özet →', (await P.locator('.sonuc').innerText().catch(() => 'YOK')).replace(/\n/g, ' / '));
    await s.locator('.yazi-serit').getByRole('button', { name: 'Öner' }).click();
    await s.locator('.pencere button.satir').first().waitFor({ timeout: 60000 });
    await s.waitForTimeout(500);
    await s.screenshot({ path: cikti('oneri.png') });
    console.log('   öneri →', (await s.locator('.pencere button.satir').allInnerTexts()).join(' | '));
    await s.locator('.pencere').getByRole('button', { name: 'Kapat' }).click();
  }

  // ---- Ekran kilidi ----
  await s.keyboard.press('Alt+l');
  await s.getByText('WhatsApp kilitli').waitFor();
  await s.waitForTimeout(200);
  await s.screenshot({ path: cikti('ekran-kilidi.png') });
  bak('kilitliyken içerik çizilmiyor', await s.evaluate(() => getComputedStyle(document.querySelector('#pane-side [role=row]')).visibility === 'hidden'));
  await s.reload();
  await s.getByText('WhatsApp kilitli').waitFor();
  bak('yenileyince kilit sürüyor', true);
  await s.getByLabel('Şifre', { exact: true }).fill('gizli1');
  await s.getByLabel('Şifre', { exact: true }).press('Enter');
  await s.waitForFunction(() => !document.documentElement.hasAttribute('data-wc-ekran-kilitli'), null, { timeout: 5000 });
  bak('şifreyle açılıyor', true);

  // ---- Gizlilik, koyu tema, ayarlar ----
  await s.waitForSelector('[data-wc-sohbet]');
  await s.keyboard.press('Alt+g');
  await s.waitForTimeout(500);
  bak('gizlilik modu bulanıklaştırıyor', await s.evaluate(() => getComputedStyle(document.querySelector('[data-wc-sohbet]')).filter.includes('blur')));
  await s.keyboard.press('Alt+g');
  await s.evaluate(() => document.body.classList.add('dark'));
  await s.getByRole('button', { name: 'Araçlar (Alt+B)' }).click();
  await P.getByRole('tab', { name: 'Ayarlar' }).click();
  await s.waitForTimeout(1500);
  await s.screenshot({ path: cikti('ayarlar-koyu.png') });

  // ---- İkinci hesap ----
  await ek.evaluate(() => chrome.storage.local.set({ hesaplar: [{ id: '', ad: 'Kişisel' }, { id: 'aaaa1111', ad: 'İş' }] }));
  const s2 = await sayfa('aaaa1111');
  await s2.waitForTimeout(800);
  bak('ikinci hesapta kilit ayrı', (await s2.locator('[data-wc-kilitli]').count()) === 0);
  bak('iki hesabın sayısı görünüyor', (await s2.locator('.hesap .sayi').count()) === 2);

  // ---- Dil: sayfa yenilenmeden değişir ----
  await s.bringToFront();
  await satir('Can').click();
  await s.locator('.yazi-serit').waitFor();
  await P.getByRole('tab', { name: 'Ayarlar' }).click();
  await P.getByLabel('Arayüz dili').selectOption('en');
  await P.getByRole('heading', { name: 'Settings' }).waitFor({ timeout: 5000 });
  bak('dil yenilemeden değişiyor', /Quiet hours/.test(await P.innerText()) && (await s.getByRole('button', { name: 'Tools (Alt+B)' }).count()) === 1);
  bak('yazı şeridi ve ses düğmesi İngilizce', /Dictate[\s\S]*Fix[\s\S]*Translate[\s\S]*Suggest/.test(await s.locator('.yazi-serit').innerText().catch(() => '')), await s.locator('.yazi-serit').innerText().catch(() => 'şerit yok'));
  await s.waitForTimeout(1200);
  const TURKCE = /[çğışöüÇĞİŞÖÜ]/;
  const kalan = async () => (await s.evaluate(() => { const l = []; const gez = (k) => { for (const e of k.querySelectorAll('*')) { if (e.shadowRoot) gez(e.shadowRoot); for (const a of ['title', 'aria-label', 'placeholder']) if (e.getAttribute?.(a)) l.push(e.getAttribute(a)); for (const n of e.childNodes) if (n.nodeType === 3 && e.tagName !== 'STYLE') l.push(n.data); } }; for (const e of document.querySelectorAll('*')) if (e.shadowRoot) gez(e.shadowRoot); return l; })).filter((x) => TURKCE.test(x) && !/Ayşe|Çınar|Kişisel|İş|komşu|Türkçe|Ali’yi|Geçmiş|Elif|Can|Bahçeden|randevum/.test(x));
  const artik = [];
  for (const ad of ['Settings', 'Today', 'Tasks', 'This chat', 'Quick replies', 'Search']) { await P.getByRole('tab', { name: ad, exact: true }).click(); await s.waitForTimeout(500); artik.push(...(await kalan()).map((x) => `${ad}: ${x}`)); }
  bak('İngilizcede Türkçe metin kalmıyor', !artik.length, artik.join(' | '));
  await P.getByRole('tab', { name: 'Tasks', exact: true }).click();
  await P.getByLabel('New task').fill('call Alex tomorrow at 9');
  await P.getByLabel('New task').press('Enter');
  await s.waitForTimeout(400);
  const ing = (await depo('gorevler')).find((x) => /Alex/.test(x.metin));
  const y9 = new Date(); y9.setDate(y9.getDate() + 1); y9.setHours(9, 0, 0, 0);
  bak('İngilizce tarih okunuyor', ing?.t === +y9, JSON.stringify(ing));
  await P.getByRole('tab', { name: 'Today', exact: true }).click();
  await P.getByLabel('Phone number').fill('07700 900123');
  await P.getByRole('button', { name: 'Open chat' }).click();
  await s.getByText('Start with the country code').waitFor({ timeout: 3000 });
  while (hatalar.some((x) => /country code/.test(x))) hatalar.splice(hatalar.findIndex((x) => /country code/.test(x)), 1); // beklenen uyarı
  bak('ülke kodsuz numara İngilizcede açılmıyor', true);
  await s.locator('#main [data-id]').last().hover();
  await s.locator('.arti-dugme').click();
  bak('mesaj menüsü İngilizce', /Add task\s+Translate to English\s+Suggest a reply/.test(await s.locator('.menu').innerText()), await s.locator('.menu').innerText());
  await s.keyboard.press('Escape');

  bak('sayfada hata yok', hatalar.length === 0, hatalar.join('\n'));
  console.log(kotu() ? `${kotu()} KALDI` : 'HEPSİ GEÇTİ');
  await b.close();
  process.exit(kotu() ? 1 : 0);
})().catch((h) => { console.log('ÇÖKTÜ', h.message.slice(0, 1500), h.stack.split('\n').filter((x) => /islev-test/.test(x)).join('\n')); process.exit(1); });
