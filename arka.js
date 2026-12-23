// Arka plan: depo işlemleri, hesap sekmeleri, hatırlatmalar ve motor sayfası.
'use strict';
importScripts('arayuz/dil.js');
const { wcDil } = self;
const C = wcDil.c;
const TR = wcDil.otomatik() === 'tr'; // ilk kurulumdaki varsayılanlar tarayıcının diline göre

const ADRES = 'https://web.whatsapp.com/';
const VARSAYILAN = {
  hesaplar: [{ id: '', ad: C('Hesap {0}', 1) }],
  gorevler: [], yanitlar: [], zamanli: [], beklenen: [],
  kartlar: {}, dokumler: {}, kilitli: {}, sifre: null,
  ayar: {
    gizlilik: false, sessizAcik: false, sessizBas: '20:00', sessizSon: '08:00', sessizIstisna: [],
    sabahOzeti: false, sabahSaati: '09:00', kilitDakika: 0, dil: '', sesDili: TR ? 'turkish' : '', ceviriDili: TR ? 'İngilizce' : 'İspanyolca', kisayollar: true,
  },
};

// ---- Depo: tüm yazmalar tek sıradan geçer, sekmeler birbirinin kaydını ezmez ----
let sira = Promise.resolve();
const oku = async (ad) => (await chrome.storage.local.get(ad))[ad] ?? structuredClone(VARSAYILAN[ad]);
function sirala(is) {
  const s = sira.then(is);
  sira = s.catch(() => {});
  return s;
}
const ISLEMLER = {
  yaz: (d, v) => v,
  birlestir: (d, v) => ({ ...d, ...v }),
  alan: (d, { k, v }) => { const y = { ...d }; if (v === null) delete y[k]; else y[k] = v; return y; },
  alanBirlestir: (d, { k, v }) => ({ ...d, [k]: { ...d[k], ...v } }),
  ekle: (d, v) => (d.some((x) => x.id === v.id) ? d.map((x) => (x.id === v.id ? { ...x, ...v } : x)) : [...d, v]),
  cikar: (d, id) => d.filter((x) => x.id !== id),
};
const depo = (ad, islem, veri) => sirala(async () => {
  if (!(ad in VARSAYILAN) || !ISLEMLER[islem]) throw new Error(`Bilinmeyen depo işlemi: ${ad}/${islem}`);
  const yeni = ISLEMLER[islem](await oku(ad), veri);
  await chrome.storage.local.set({ [ad]: yeni });
  return yeni;
});

chrome.runtime.onInstalled.addListener(() => sirala(async () => {
  const var_ = await chrome.storage.local.get(null);
  const eksik = {};
  for (const [k, v] of Object.entries(VARSAYILAN)) if (!(k in var_)) eksik[k] = v;
  if (var_.ayar) eksik.ayar = { ...VARSAYILAN.ayar, ...var_.ayar };
  await chrome.storage.local.set(eksik);
  await chrome.alarms.create('dakika', { periodInMinutes: 1 });
}));
chrome.runtime.onStartup.addListener(async () => {
  await chrome.alarms.create('dakika', { periodInMinutes: 1 });
  await denetle();
});

// ---- Hesap sekmeleri ----
const sekmeler = async () => (await chrome.storage.session.get('sekmeler')).sekmeler || {};
const sekmeYaz = (id, kayit) => sirala(async () => {
  const s = await sekmeler();
  if (kayit) s[id] = { ...s[id], ...kayit }; else delete s[id];
  await chrome.storage.session.set({ sekmeler: s });
  return s;
});
async function canliSekmeler() {
  const liste = await chrome.tabs.query({ url: `${ADRES}*` });
  const s = await sekmeler();
  return liste.filter((t) => s[t.id]).map((t) => ({ tab: t, ...s[t.id] }));
}
async function durumYay() {
  const acik = {};
  const liste = await canliSekmeler();
  for (const s of liste) acik[s.hesap] = { okunmamis: s.okunmamis || 0 };
  for (const s of liste) chrome.tabs.sendMessage(s.tab.id, { tur: 'hesap-durumu', acik }).catch(() => {});
}
async function hesapAc(id) {
  const s = (await canliSekmeler()).find((x) => x.hesap === id);
  if (s) {
    await chrome.tabs.update(s.tab.id, { active: true });
    await chrome.windows.update(s.tab.windowId, { focused: true });
    return s.tab.id;
  }
  return (await chrome.tabs.create({ url: `${ADRES}?wc=${id}` })).id;
}
// Sekme yeni açıldıysa WhatsApp'ın yüklenmesini bekleyip komutu iletir.
async function hesabaIlet(hesap, ileti) {
  const tab = await hesapAc(hesap);
  for (let i = 0; i < 60; i++) {
    try {
      const c = await chrome.tabs.sendMessage(tab, ileti);
      if (c?.tamam) return true;
    } catch { /* sayfa henüz hazır değil */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}
async function hepsineSor(is, veri) {
  const c = await Promise.all((await canliSekmeler()).map(async (s) => {
    try { return { hesap: s.hesap, sonuc: (await chrome.tabs.sendMessage(s.tab.id, { tur: 'sor', is, veri })) ?? [] }; }
    catch { return { hesap: s.hesap, sonuc: [] }; }
  }));
  return c;
}
chrome.tabs.onRemoved.addListener(async (id) => {
  if ((await sekmeler())[id]) { await sekmeYaz(id, null); await durumYay(); }
});
chrome.action.onClicked.addListener(() => hesapAc(''));

// ---- Motor sayfası (yapay zekâ burada çalışır) ----
let motorAciliyor = null;
async function motorHazir() {
  // Açılmakta olan sayfa hasDocument'ta görünür ama henüz dinlemiyor olabilir; önce onu bekle.
  if (!motorAciliyor && await chrome.offscreen.hasDocument()) return;
  motorAciliyor ??= chrome.offscreen.createDocument({
    url: 'motor/motor.html', reasons: ['WORKERS'],
    justification: 'Ses dökümü ve metin araçları için yerel yapay zekâ modelini çalıştırır.',
  }).finally(() => { motorAciliyor = null; });
  await motorAciliyor;
}

// ---- Hatırlatmalar ----
const SIMGE = () => chrome.runtime.getURL('simgeler/128.png');
const bildir = (id, title, message, buttons = []) => chrome.notifications.create(id, {
  type: 'basic', iconUrl: SIMGE(), title, message, buttons, requireInteraction: true, priority: 2,
});
const saatMetni = (t) => new Date(t).toLocaleString(wcDil.yerel(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

async function denetle(simdi = Date.now()) {
  wcDil.sec((await oku('ayar')).dil);
  for (const g of await oku('gorevler')) {
    if (g.bitti || !g.t || g.t > simdi || g.bildirildi === g.t) continue;
    await depo('gorevler', 'ekle', { id: g.id, bildirildi: g.t });
    await bildir(`gorev:${g.id}`, g.metin, g.sohbetAd ? `${g.sohbetAd}, ${saatMetni(g.t)}` : saatMetni(g.t),
      [{ title: C('Tamamlandı') }, { title: C('1 saat ertele') }]);
  }
  for (const z of await oku('zamanli')) {
    if (z.t > simdi || z.bildirildi) continue;
    await depo('zamanli', 'ekle', { id: z.id, bildirildi: true });
    await bildir(`zamanli:${z.id}`, C('{0} için mesajın hazır', z.sohbetAd), z.metin.slice(0, 200), [{ title: C('Sohbette aç') }, { title: C('Vazgeç') }]);
  }
  for (const b of await oku('beklenen')) {
    if (b.t > simdi || b.bildirildi) continue;
    await depo('beklenen', 'ekle', { id: b.id, bildirildi: true });
    await bildir(`beklenen:${b.id}`, C('{0} hâlâ cevap vermedi', b.sohbetAd), C('{0} tarihinden beri bekliyorsun.', saatMetni(b.kurulus)), [{ title: C('Sohbeti aç') }]);
  }
  const ayar = { ...VARSAYILAN.ayar, ...(await oku('ayar')) };
  if (ayar.sabahOzeti) {
    const d = new Date(simdi);
    const gun = d.toLocaleDateString('sv');
    const saat = d.toTimeString().slice(0, 5);
    const { ozetGunu } = await chrome.storage.local.get('ozetGunu');
    if (saat >= ayar.sabahSaati && ozetGunu !== gun) {
      await chrome.storage.local.set({ ozetGunu: gun });
      const son = new Date(simdi).setHours(23, 59, 59, 999);
      const isler = (await oku('gorevler')).filter((g) => !g.bitti && g.t && g.t <= son);
      const bekleyen = (await hepsineSor('bekleyenler')).flatMap((x) => x.sonuc);
      const parca = [isler.length ? C('{0} görev', isler.length) : '', bekleyen.length ? C('{0} cevap bekleyen sohbet', bekleyen.length) : ''].filter(Boolean);
      if (parca.length) await bildir('ozet', C('Günaydın'), C('Bugün {0} var.', parca.length > 1 ? C('{0} ve {1}', ...parca) : parca[0]), [{ title: C('Göster') }]);
    }
  }
}
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'dakika') denetle(); });

async function bildirimIsi(kimlik, dugme) {
  chrome.notifications.clear(kimlik);
  const [tur, ...k] = kimlik.split(':');
  const id = k.join(':');
  if (tur === 'ozet') return hesabaIlet((await canliSekmeler())[0]?.hesap ?? '', { tur: 'komut', is: 'panel', veri: 'bugun' });
  const ad = { gorev: 'gorevler', zamanli: 'zamanli', beklenen: 'beklenen' }[tur];
  const kayit = ad && (await oku(ad)).find((x) => x.id === id);
  if (!kayit) return undefined;
  if (tur === 'gorev') {
    if (dugme === 0) return depo('gorevler', 'ekle', { id, bitti: Date.now() });
    if (dugme === 1) return depo('gorevler', 'ekle', { id, t: Date.now() + 3600e3 });
    if (!kayit.sohbet) return hesabaIlet(kayit.hesap ?? '', { tur: 'komut', is: 'panel', veri: 'gorevler' });
  }
  if (tur === 'zamanli') {
    await depo('zamanli', 'cikar', id);
    if (dugme === 1) return undefined;
    return hesabaIlet(kayit.hesap, { tur: 'komut', is: 'yaz', veri: { sohbet: kayit.sohbet, metin: kayit.metin } });
  }
  if (tur === 'beklenen') await depo('beklenen', 'cikar', id);
  return hesabaIlet(kayit.hesap, { tur: 'komut', is: 'ac', veri: { sohbet: kayit.sohbet, mesaj: kayit.mesaj } });
}
chrome.notifications.onButtonClicked.addListener((id, d) => bildirimIsi(id, d));
chrome.notifications.onClicked.addListener((id) => bildirimIsi(id, -1));

// ---- Sayfadan gelen istekler ----
// WhatsApp sayfası dışarıdan yazı tipi yükletmez; dosyalar buradan veri olarak gider.
const base64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const YAZI = ['rubik-latin', 'rubik-latin-ext', 'unbounded-latin', 'unbounded-latin-ext'];

const ISTEKLER = {
  yazitipi: async () => Object.fromEntries(await Promise.all(YAZI.map(async (ad) => [ad, base64(new Uint8Array(await (await fetch(chrome.runtime.getURL(`yazitipi/${ad}.woff2`))).arrayBuffer()))]))),
  merhaba: async ({ hesap }, tab) => { await sekmeYaz(tab.id, { hesap }); await durumYay(); },
  okunmamis: async ({ sayi }, tab) => { await sekmeYaz(tab.id, { okunmamis: sayi }); await durumYay(); },
  depo: ({ ad, islem, veri }) => depo(ad, islem, veri),
  hesapAc: ({ id }) => hesapAc(id),
  yeniHesap: async () => {
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 8);
    await sirala(async () => {
      const l = await oku('hesaplar');
      await chrome.storage.local.set({ hesaplar: [...l, { id, ad: C('Hesap {0}', l.length + 1) }] });
    });
    await hesapAc(id);
  },
  hesapKapat: async ({ id }) => {
    const s = (await canliSekmeler()).filter((x) => x.hesap === id);
    await chrome.tabs.remove(s.map((x) => x.tab.id));
  },
  motor: async () => { await motorHazir(); return true; },
  hepsineSor: ({ is, veri }) => hepsineSor(is, veri),
  ilet: ({ hesap, is, veri }) => hesabaIlet(hesap, { tur: 'komut', is, veri }),
  sustur: ({ deger }, tab) => chrome.tabs.update(tab.id, { muted: deger }),
  belge: async ({ veri }) => {
    const id = crypto.randomUUID();
    await chrome.storage.session.set({ [`belge:${id}`]: veri });
    await chrome.tabs.create({ url: chrome.runtime.getURL(`motor/belge.html#${id}`) });
  },
};
chrome.runtime.onMessage.addListener((m, gonderen, cevap) => {
  const is = m?.hedef === 'arka' && Object.hasOwn(ISTEKLER, m.tur) && ISTEKLER[m.tur];
  if (!is) return false;
  Promise.resolve(is(m, gonderen.tab)).then((s) => cevap({ sonuc: s }), (h) => cevap({ hata: h.message }));
  return true;
});
