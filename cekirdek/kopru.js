// WhatsApp'ın iç modüllerine açılan tek kapı (MAIN world).
// WhatsApp güncellemesinden sonra bir araç bozulursa ilk bakılacak dosya budur.
(() => {
  'use strict';
  const modul = (ad) => {
    try { return window.require(ad) || null; } catch { return null; }
  };
  const gerekli = (ad) => {
    const m = modul(ad);
    if (!m) throw new Error(`WhatsApp değişmiş olabilir. [${ad}]`);
    return m;
  };
  const kol = () => gerekli('WAWebCollections');
  const kimlik = (x) => (x ? x._serialized || x.$1 || String(x) : null);
  const olay = (ad, veri) => window.postMessage({ wc: 'olay', ad, veri }, location.origin);

  // ---- Modelleri sade nesneye çevirme ----
  const sohbetAdi = (c) => c.formattedTitle || c.name || c.contact?.formattedName || c.contact?.pushname || kimlik(c.id)?.split('@')[0] || '';
  const grupMu = (c) => /@g\.us$/.test(kimlik(c.id));
  // Görsel ve videoda body, küçük resmin base64'ü olabilir; metin yalnız caption'dadır.
  const metin = (m) => (m.type === 'chat' ? m.body : m.caption) || '';
  const BILDIRIM = new Set(['e2e_notification', 'notification', 'notification_template', 'gp2', 'call_log', 'protocol', 'ciphertext', 'revoked', 'pinned_message']);
  const gercekMesaj = (m) => m && !m.isNotification && !BILDIRIM.has(m.type);
  const gonderen = (m) => {
    if (m.id?.fromMe) return 'Ben';
    const k = m.senderObj;
    return k?.formattedName || k?.name || k?.pushname || m.notifyName || kimlik(m.author || m.from)?.split('@')[0] || '';
  };
  const mesajSade = (m) => ({
    id: kimlik(m.id), t: (m.t || 0) * 1000, benden: !!m.id?.fromMe, tur: m.type, metin: metin(m), kim: gonderen(m),
    sohbet: kimlik(m.id?.remote), dosyaAdi: m.filename || null, boyut: m.size || null, sure: m.duration ? Number(m.duration) : null, mime: m.mimetype || null,
  });
  const mesajDizisi = (c) => c.msgs?.getModelsArray?.() || [];
  const sonMesaj = (c) => mesajDizisi(c).filter(gercekMesaj).at(-1);
  const sohbetSade = (c) => {
    const s = sonMesaj(c);
    return {
      id: kimlik(c.id), ad: sohbetAdi(c), grup: grupMu(c), okunmamis: Math.max(0, c.unreadCount || 0), t: (c.t || 0) * 1000,
      arsiv: !!c.archive, sessiz: !!c.mute?.isMuted || (c.mute?.expiration ?? 0) !== 0, son: s ? mesajSade(s) : null,
    };
  };
  const sohbetler = () => kol().Chat.getModelsArray().filter((c) => /@(c\.us|lid|g\.us)$/.test(kimlik(c.id)));
  const sohbetBul = async (id) => {
    const { Chat } = kol();
    const wid = gerekli('WAWebWidFactory').createWid(id);
    const c = Chat.get(wid) || Chat.get(id) || (await gerekli('WAWebFindChatAction').findOrCreateLatestChat(wid))?.chat;
    if (!c) throw new Error('Sohbet bulunamadı');
    return c;
  };
  // data-id bazı sürümlerde tam anahtar, bazılarında yalnız mesaj kodudur.
  const mesajBul = async (id) => {
    const { Msg } = kol();
    const m = Msg.get(id) || Msg.getModelsArray().find((x) => x.id?.id === id) || (await Msg.getMessagesById?.([id]))?.messages?.[0];
    if (!m) throw new Error('Mesaj bulunamadı');
    return m;
  };

  // ---- Arayüzden gelen istekler ----
  const ISLER = {
    sohbetler: () => sohbetler().map(sohbetSade),

    async ac({ sohbet, mesaj }) {
      const c = await sohbetBul(sohbet);
      const { Cmd } = gerekli('WAWebCmd');
      if (mesaj) {
        try {
          const m = await mesajBul(mesaj);
          const msgContext = await gerekli('WAWebChatMessageSearch').getSearchContext(c, m.id);
          await Cmd.openChatAt({ chat: c, msgContext });
          return true;
        } catch { /* mesaj artık yoksa sohbetin sonunu aç */ }
      }
      await Cmd.openChatBottom({ chat: c });
      return true;
    },

    // Son mesajları döndürür. `sonra` verilirse o tarihten (ms) eskiye inmez.
    async mesajlar({ sohbet, sinir = 100, sonra = 0 }) {
      const c = await sohbetBul(sohbet);
      const yukle = gerekli('WAWebChatLoadMessages').loadEarlierMsgs;
      let l = mesajDizisi(c).filter(gercekMesaj);
      for (let i = 0; i < 60 && l.length < sinir && !(l[0] && l[0].t * 1000 < sonra); i++) {
        const gelen = await yukle({ chat: c });
        if (!gelen?.length) break;
        l = mesajDizisi(c).filter(gercekMesaj);
      }
      return l.map(mesajSade).filter((m) => m.t >= sonra).sort((a, b) => a.t - b.t).slice(-sinir);
    },

    mesaj: async ({ id }) => mesajSade(await mesajBul(id)),

    // Medyayı oynatmadan indirir; karşı tarafa "dinlendi" bilgisi gitmez.
    async medya({ id }) {
      const m = await mesajBul(id);
      if (!m.mediaData) throw new Error('Bu mesajda dosya yok');
      await m.downloadMedia({ downloadEvenIfExpensive: true, rmrReason: 1, isUserInitiated: true });
      const asama = String(m.mediaData.mediaStage || '');
      const blob = modul('WAWebMediaInMemoryBlobCache')?.InMemoryMediaBlobCache.get(m.mediaObject?.filehash)
        || m.mediaObject?.mediaBlob?.forceToBlob?.();
      if (!blob) throw new Error(asama.includes('ERROR') ? 'Dosya artık indirilemiyor. Telefonda duruyorsa WhatsApp içinden aç.' : 'Dosya indirilemedi');
      return { blob, ad: m.filename || null, mime: m.mimetype || blob.type };
    },

    async ara({ metin: q, sinir = 30 }) {
      const { Msg } = kol();
      if (!Msg.search) return [];
      const r = await Msg.search(q, 1, sinir, undefined);
      return (r?.messages || []).filter(gercekMesaj).map((m) => ({ ...mesajSade(m), sohbetAd: sohbetAdi(kol().Chat.get(m.id.remote) || { id: m.id.remote }) }));
    },

    // Rehbere kaydetmeden numarayla sohbet açar.
    async numara({ numara }) {
      const wid = gerekli('WAWebWidFactory').createWid(`${numara}@c.us`);
      const v = await gerekli('WAWebQueryExistsJob').queryWidExists(wid);
      if (!v?.wid) throw new Error('Bu numara WhatsApp kullanmıyor');
      return ISLER.ac({ sohbet: kimlik(v.wid) });
    },

    kurallar: (k) => { Object.assign(kural, k); kural.kilitli = new Map(k.kilitli || []); isaretle(); return true; },
  };

  window.addEventListener('message', async (e) => {
    if (e.source !== window) return;
    if (e.data?.wc === 'arayuz-hazir') { arayuz = true; if (hazir) baslat(); return; }
    if (e.data?.wc !== 'istek') return;
    const { no, is, veri } = e.data;
    try {
      if (!Object.hasOwn(ISLER, is)) throw new Error(`Bilinmeyen istek: ${is}`);
      window.postMessage({ wc: 'cevap', no, sonuc: await ISLER[is](veri || {}) }, location.origin);
    } catch (h) {
      window.postMessage({ wc: 'cevap', no, hata: h?.message || String(h) }, location.origin);
    }
  });

  // ---- Bildirim kuralları: sessiz saatler ve kilitli sohbetler ----
  // kilitli: sohbet kimliği -> ad
  const kural = { sessiz: false, istisna: [], kilitli: new Map(), yeniMesaj: 'WhatsApp' };
  const bildirimSuz = (baslik, secenek = {}) => {
    const ad = String(baslik);
    if (kural.sessiz && !kural.istisna.some((x) => x === ad)) return null;
    const kilitli = [...kural.kilitli].some(([id, a]) => a === ad || (secenek.tag && String(secenek.tag).includes(id)));
    if (kilitli) return ['WhatsApp', { ...secenek, body: kural.yeniMesaj, icon: undefined, image: undefined }];
    return [baslik, secenek];
  };
  if (window.Notification) {
    window.Notification = new Proxy(window.Notification, {
      construct(H, [baslik, secenek], yeni) {
        const s = bildirimSuz(baslik, secenek);
        if (s) return Reflect.construct(H, s, yeni);
        // Susturulan bildirimin yerine WhatsApp'ın kullanabileceği boş bir nesne
        return Object.assign(new EventTarget(), { close() {}, title: String(baslik), onclick: null, onclose: null, onshow: null, onerror: null });
      },
    });
  }
  if (window.ServiceWorkerRegistration?.prototype.showNotification) {
    const asil = ServiceWorkerRegistration.prototype.showNotification;
    ServiceWorkerRegistration.prototype.showNotification = function (baslik, secenek) {
      const s = bildirimSuz(baslik, secenek);
      return s ? asil.apply(this, s) : Promise.resolve();
    };
  }

  // ---- Listedeki satırları sohbet kimliğiyle işaretleme ----
  function satirSohbeti(el) {
    const ad = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
    // Satırın bileşen zincirinde yukarı ve aşağı doğru sohbet modelini ara.
    const modelden = (p) => {
      for (const a of [p?.chat, p?.data?.chat, p?.data?.data, p?.data, p?.model]) {
        const id = a?.id && kimlik(a.id);
        if (id && /@(c\.us|lid|g\.us)$/.test(id)) return id;
      }
      return null;
    };
    for (let f = ad && el[ad], i = 0; f && i < 12; f = f.return, i++) { const id = modelden(f.memoizedProps); if (id) return id; }
    for (let f = ad && el[ad].child, i = 0; f && i < 12; f = f.child, i++) { const id = modelden(f.memoizedProps); if (id) return id; }
    // Yedek yol: satırdaki ad tek bir sohbete karşılık geliyorsa onu kullan.
    const baslik = el.querySelector('span[title]')?.getAttribute('title');
    const uyan = baslik ? sohbetler().filter((c) => sohbetAdi(c) === baslik) : [];
    return uyan.length === 1 ? kimlik(uyan[0].id) : null;
  }
  function isaretle() {
    if (!hazir) return;
    for (const el of document.querySelectorAll('#pane-side [role="row"], #pane-side [role="listitem"]')) {
      const id = satirSohbeti(el);
      if (el.getAttribute('data-wc-sohbet') !== id) {
        if (id) el.setAttribute('data-wc-sohbet', id); else el.removeAttribute('data-wc-sohbet');
      }
      const kilitli = !!id && kural.kilitli.has(id);
      if (el.hasAttribute('data-wc-kilitli') !== kilitli) el.toggleAttribute('data-wc-kilitli', kilitli);
    }
  }

  // Sesli mesajları modelden tanıyıp işaretle; simge adları WhatsApp sürümüyle değişir.
  function sesleriIsaretle() {
    const c = kol().Chat.getActive?.();
    const l = document.querySelectorAll('#main [data-id]:not([data-wc-tur])');
    if (!c || !l.length) return;
    const tur = new Map();
    for (const m of mesajDizisi(c)) { tur.set(kimlik(m.id), m.type); tur.set(m.id?.id, m.type); }
    for (const el of l) { const t = tur.get(el.getAttribute('data-id')); if (t) el.setAttribute('data-wc-tur', t); }
  }

  // ---- Olaylar ----
  let hazir = false;
  let arayuz = false;
  let basladi = false;
  let sonEtkin;
  let sonSayi = -1;

  function etkinBak() {
    const { Chat } = kol();
    const c = Chat.getActive?.() || Chat.getModelsArray().find((x) => x.active);
    const id = c && document.querySelector('#main') ? kimlik(c.id) : null;
    if (id === sonEtkin) return;
    sonEtkin = id;
    olay('etkin', id ? { id, ad: sohbetAdi(c), grup: grupMu(c) } : null);
  }
  function sayiBak() {
    const n = sohbetler().filter((c) => c.unreadCount > 0 && !c.archive && !((c.mute?.expiration ?? 0) !== 0)).length;
    if (n !== sonSayi) { sonSayi = n; olay('okunmamis', n); }
  }

  function baslat() {
    if (basladi) return;
    basladi = true;
    const { Msg, Chat } = kol();
    Msg.on('add', (m) => {
      if (!m?.isNewMsg || !gercekMesaj(m)) return;
      olay('mesaj', mesajSade(m));
    });
    let z;
    const degisti = () => { clearTimeout(z); z = setTimeout(() => { sayiBak(); olay('sohbetler'); }, 400); };
    Chat.on('change:unreadCount add remove change:t', degisti);
    let cerceve = 0;
    new MutationObserver(() => {
      if (cerceve) return;
      cerceve = requestAnimationFrame(() => { cerceve = 0; isaretle(); sesleriIsaretle(); etkinBak(); });
    }).observe(document.querySelector('#app') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['title', 'data-id'] });
    olay('hazir');
    isaretle();
    sesleriIsaretle();
    etkinBak();
    sayiBak();
  }

  // Oturum açılıp sohbet listesi gelene kadar bekle. Giriş ekranında sohbet yoktur.
  const saat = setInterval(() => {
    if (!document.querySelector('#pane-side')) return;
    const c = modul('WAWebCollections');
    if (!c?.Chat?.getModelsArray || !c.Msg) return;
    clearInterval(saat);
    hazir = true;
    if (arayuz) baslat();
  }, 700);
})();
