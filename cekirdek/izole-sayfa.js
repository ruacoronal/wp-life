// Sayfa tarafı ayrım. WhatsApp'ın kodundan önce (document_start, MAIN world) çalışır.
(() => {
  'use strict';
  const ANAHTAR = 'wc:hesap';
  const eklenti = /chrome-extension:\/\/[a-p]{32}\//.exec(new Error().stack)[0];

  // Hangi hesap: adres çubuğundaki ?wc=<kimlik>, yoksa bu sekmede daha önce seçilen.
  const oturum = window.sessionStorage;
  const istenen = new URLSearchParams(location.search).get('wc');
  let kimlik = istenen !== null ? istenen : oturum.getItem(ANAHTAR) || '';
  if (!/^[a-z0-9]{0,16}$/.test(kimlik)) kimlik = '';
  if (kimlik) oturum.setItem(ANAHTAR, kimlik);
  else oturum.removeItem(ANAHTAR);
  document.documentElement?.setAttribute('data-wc-hesap', kimlik);

  const gercekVeritabanlari = IDBFactory.prototype.databases;
  const gercekSil = IDBFactory.prototype.deleteDatabase;
  const gercekOnbellekAdlari = CacheStorage.prototype.keys;
  const gercekOnbellekSil = CacheStorage.prototype.delete;
  const gercekKlasor = StorageManager.prototype.getDirectory;

  const { disari, iceri, onek } = self.__wcKur(kimlik);
  delete self.__wcKur;

  // ---- localStorage ----
  const yerel = window.localStorage;
  const P = Storage.prototype;
  const asil = { getItem: P.getItem, setItem: P.setItem, removeItem: P.removeItem, key: P.key, clear: P.clear };
  const uzunluk = Object.getOwnPropertyDescriptor(P, 'length').get;

  const adlar = () => {
    const l = [];
    for (let i = 0, n = uzunluk.call(yerel); i < n; i++) {
      const ad = iceri(asil.key.call(yerel, i));
      if (ad !== null) l.push(ad);
    }
    return l;
  };
  const depo = {
    getItem: (k) => asil.getItem.call(yerel, disari(k)),
    setItem: (k, v) => asil.setItem.call(yerel, disari(k), v),
    removeItem: (k) => asil.removeItem.call(yerel, disari(k)),
    key: (i) => adlar()[i] ?? null,
    clear: () => { for (const k of adlar()) depo.removeItem(k); },
  };
  const vekil = new Proxy(Object.create(P), {
    get: (h, k) => {
      if (typeof k === 'symbol' || k in P) return Reflect.get(P, k, vekil);
      return depo.getItem(k) ?? undefined;
    },
    set: (h, k, v) => { depo.setItem(k, v); return true; },
    has: (h, k) => k in P || (typeof k === 'string' && depo.getItem(k) !== null),
    deleteProperty: (h, k) => { depo.removeItem(k); return true; },
    ownKeys: () => adlar(),
    getOwnPropertyDescriptor: (h, k) => {
      const v = typeof k === 'string' ? depo.getItem(k) : null;
      return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true };
    },
  });
  for (const ad of Object.keys(asil)) {
    P[ad] = function (...a) {
      if (this === vekil) return depo[ad](...a);
      // Oturum deposu silinirse sekmenin hesabı unutulmasın.
      if (ad === 'clear' && this === oturum) {
        asil.clear.call(oturum);
        if (kimlik) asil.setItem.call(oturum, ANAHTAR, kimlik);
        return undefined;
      }
      return asil[ad].apply(this, a);
    };
  }
  Object.defineProperty(P, 'length', {
    configurable: true, enumerable: true,
    get() { return this === vekil ? adlar().length : uzunluk.call(this); },
  });
  Object.defineProperty(window, 'localStorage', { configurable: true, enumerable: true, get: () => vekil });

  // Başka hesabın sekmesinden gelen depo olaylarını yut, kendi hesabınkini önekten arındır.
  const bizden = new WeakSet();
  window.addEventListener('storage', (e) => {
    if (bizden.has(e) || e.storageArea !== yerel || e.key === null) return;
    const ad = iceri(e.key);
    if (ad === e.key) return;
    e.stopImmediatePropagation();
    if (ad === null) return;
    const yeni = new StorageEvent('storage', { key: ad, oldValue: e.oldValue, newValue: e.newValue, url: e.url });
    Object.defineProperty(yeni, 'storageArea', { value: vekil });
    bizden.add(yeni);
    window.dispatchEvent(yeni);
  }, true);

  // ---- Worker ----
  // İlk hesabın Worker'larına dokunulmaz. Ek hesaplarda ayrım, başlatma mesajına eklenir.
  const sorunBildir = (neden) => {
    document.documentElement.setAttribute('data-wc-sorun', neden);
    console.warn('[WP LIFE]', neden);
  };

  // WhatsApp'ın Worker başlatma mesajını, ayrım önce yüklenecek biçimde değiştirir.
  // Tanınmayan mesajda null döner; o zaman Worker'a hiçbir şey gönderilmez.
  // WhatsApp bu yapıyı değiştirirse güncellenecek yer burasıdır.
  function baslatmaMesaji(m) {
    if (m?.type === 'sr-init' && typeof m.bundleUrl === 'string' && m.resource?.url) {
      return { ...m, bundleUrl: `${eklenti}cekirdek/izole-cekirdek.js`, resource: { ...m.resource, url: m.bundleUrl } };
    }
    const harita = m?.type === 'ww-hrp-init' && m.hrp?.hsrp?.hblp?.rsrcMap;
    const ilkler = harita && m.hrp.tieredResources?.r;
    if (ilkler?.some((k) => harita[k]?.type === 'js')) {
      const yeni = { ...harita };
      for (const k of ilkler) {
        if (yeni[k]?.type === 'js') {
          yeni[k] = { ...yeni[k], src: `${eklenti}cekirdek/isci-modul.js?s=${encodeURIComponent(yeni[k].src)}` };
        }
      }
      const { hsrp } = m.hrp;
      return { ...m, hrp: { ...m.hrp, hsrp: { ...hsrp, hblp: { ...hsrp.hblp, rsrcMap: yeni } } } };
    }
    return null;
  }

  if (kimlik) {
    const isciler = new WeakMap();
    const AsilWorker = window.Worker;
    const gonder = AsilWorker.prototype.postMessage;

    window.Worker = new Proxy(AsilWorker, {
      construct(h, [adres, secenek = {}], yeni) {
        const yol = new URL(String(adres), location.href).pathname;
        // PDF önizleme Worker'ı depo kullanmaz.
        if (yol.includes('/pdf-worker/')) return Reflect.construct(h, [adres, secenek], yeni);
        const w = Reflect.construct(h, [adres, { ...secenek, name: onek + (secenek.name || '') }], yeni);
        isciler.set(w, { hazir: false });
        return w;
      },
    });
    AsilWorker.prototype.constructor = window.Worker;
    AsilWorker.prototype.postMessage = function postMessage(m, ...kalan) {
      const d = isciler.get(this);
      if (d && !d.hazir) {
        const yeni = baslatmaMesaji(m);
        if (!yeni) {
          sorunBildir('WhatsApp altyapısını değiştirmiş, ek hesap güvenle açılamadı. Eklentinin güncellenmesi gerekiyor.');
          return undefined;
        }
        d.hazir = true;
        return gonder.call(this, yeni, ...kalan);
      }
      return gonder.call(this, m, ...kalan);
    };
    // Ayıramadığımız bir tür: sessizce karışmasındansa açılmasın.
    window.SharedWorker = undefined;
  }

  // ---- Hesap verisini silme (çubuktan "kaldır") ----
  window.addEventListener('message', async (e) => {
    if (e.source !== window || e.data?.wc !== 'hesap-sil') return;
    const hedef = e.data.kimlik;
    if (!/^[a-z0-9]{1,16}$/.test(hedef) || hedef === kimlik) return;
    const h = `wc:${hedef}:`;
    for (const v of await gercekVeritabanlari.call(indexedDB)) if (v.name.startsWith(h)) gercekSil.call(indexedDB, v.name);
    for (const ad of await gercekOnbellekAdlari.call(caches)) if (ad.startsWith(h)) await gercekOnbellekSil.call(caches, ad);
    const silinecek = [];
    for (let i = 0, n = uzunluk.call(yerel); i < n; i++) silinecek.push(asil.key.call(yerel, i));
    for (const k of silinecek) if (k.startsWith(h)) asil.removeItem.call(yerel, k);
    try { await (await gercekKlasor.call(navigator.storage)).removeEntry(`wc-${hedef}`, { recursive: true }); } catch { /* klasör hiç açılmamış */ }
    window.postMessage({ wc: 'hesap-silindi', kimlik: hedef }, location.origin);
  });
})();
