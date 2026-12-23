// Hesap ayrımı. Aynı adreste çalışan hesapların depolarını, adlarına "wc:<kimlik>:" öneki
// koyarak birbirinden ayırır. Hem sayfada hem Worker içinde çalışır.
// Kimliği boş olan ilk hesap öneksizdir; yalnızca diğer hesapların kayıtlarını görmez.
(() => {
  'use strict';
  if (self.__wcKur) return;

  const ORTAK = 'wc:';

  self.__wcKur = function kur(kimlik) {
    const onek = kimlik ? `${ORTAK}${kimlik}:` : '';
    const disari = (ad) => onek + String(ad);
    // Gerçek adı hesabın gördüğü ada çevirir; başka hesabınsa null döner.
    const iceri = (ad) => {
      if (kimlik) return ad.startsWith(onek) ? ad.slice(onek.length) : null;
      return ad.startsWith(ORTAK) ? null : ad;
    };
    const degistir = (nesne, ad, yap) => {
      const t = nesne && Object.getOwnPropertyDescriptor(nesne, ad);
      if (!t) return;
      if (t.get) Object.defineProperty(nesne, ad, { ...t, get: yap(t.get) });
      else Object.defineProperty(nesne, ad, { ...t, value: yap(t.value) });
    };
    const adGetir = (asil) => function () {
      const ad = asil.call(this);
      return iceri(ad) ?? ad;
    };

    // IndexedDB
    if (self.IDBFactory) {
      const p = IDBFactory.prototype;
      degistir(p, 'open', (asil) => function open(ad, ...kalan) { return asil.call(this, disari(ad), ...kalan); });
      degistir(p, 'deleteDatabase', (asil) => function deleteDatabase(ad) { return asil.call(this, disari(ad)); });
      degistir(p, 'databases', (asil) => async function databases() {
        const hepsi = await asil.call(this);
        return hepsi.map((v) => ({ ...v, name: iceri(v.name) })).filter((v) => v.name !== null);
      });
      degistir(IDBDatabase.prototype, 'name', adGetir);
    }

    // Web Locks
    if (self.LockManager) {
      const p = LockManager.prototype;
      degistir(p, 'request', (asil) => function request(ad, ...kalan) { return asil.call(this, disari(ad), ...kalan); });
      degistir(p, 'query', (asil) => async function query() {
        const d = await asil.call(this);
        const suz = (l) => (l || []).map((k) => ({ ...k, name: iceri(k.name) })).filter((k) => k.name !== null);
        return { held: suz(d.held), pending: suz(d.pending) };
      });
      degistir(Lock.prototype, 'name', adGetir);
    }

    // Cache Storage
    if (self.CacheStorage) {
      const p = CacheStorage.prototype;
      const asilAc = p.open;
      const asilAnahtar = p.keys;
      degistir(p, 'open', (asil) => function open(ad) { return asil.call(this, disari(ad)); });
      degistir(p, 'has', (asil) => function has(ad) { return asil.call(this, disari(ad)); });
      degistir(p, 'delete', (asil) => function (ad) { return asil.call(this, disari(ad)); });
      degistir(p, 'keys', (asil) => async function keys() { return (await asil.call(this)).map(iceri).filter((a) => a !== null); });
      degistir(p, 'match', () => async function match(istek, secenek = {}) {
        const { cacheName, ...kalan } = secenek || {};
        const adlar = cacheName !== undefined ? [disari(cacheName)] : (await asilAnahtar.call(this)).filter((a) => iceri(a) !== null);
        for (const ad of adlar) {
          const bulunan = await (await asilAc.call(this, ad)).match(istek, kalan);
          if (bulunan) return bulunan;
        }
        return undefined;
      });
    }

    // Dosya sistemi (OPFS): ek hesap kendi alt klasörünü kök görür.
    if (kimlik && self.StorageManager) {
      degistir(StorageManager.prototype, 'getDirectory', (asil) => async function getDirectory() {
        const kok = await asil.call(this);
        return kok.getDirectoryHandle(`wc-${kimlik}`, { create: true });
      });
    }

    // BroadcastChannel
    if (kimlik && self.BroadcastChannel) {
      const Asil = self.BroadcastChannel;
      degistir(Asil.prototype, 'name', adGetir);
      self.BroadcastChannel = new Proxy(Asil, {
        construct: (h, [ad], yeni) => Reflect.construct(h, [disari(ad)], yeni),
      });
      Asil.prototype.constructor = self.BroadcastChannel;
    }

    return { onek, disari, iceri };
  };

  // Worker içindeysek kimlik Worker'ın adında gelir: "wc:<kimlik>:<asıl ad>".
  if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
    const m = /^wc:([a-z0-9]+):([\s\S]*)$/.exec(self.name);
    if (!m) throw new Error('WP LIFE: Worker adında hesap kimliği yok');
    self.__wcKur(m[1]);
    Object.defineProperty(self, 'name', { configurable: true, enumerable: true, get: () => m[2] });

    // v1 başlatıcısı kaynağı yükledikten sonra StartBundle(kaynak) çağırır.
    // Ayrım kurulduktan sonra asıl paketi buradan yükleyip çağrıyı ona devrediyoruz.
    if (typeof self.doImportScripts === 'function') {
      const vekil = function (kaynak, ...kalan) {
        self.doImportScripts(kaynak.url);
        if (self.StartBundle === vekil) throw new Error('WP LIFE: Worker paketi StartBundle tanımlamadı');
        return self.StartBundle(kaynak, ...kalan);
      };
      self.StartBundle = vekil;
    }
  }
})();
