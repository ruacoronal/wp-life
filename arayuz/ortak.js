// Arayüz parçalarının ortak katmanı: depo, köprü, gölge DOM ve küçük yardımcılar.
(() => {
  'use strict';
  const WC = (globalThis.WC = {});
  const { wcDil } = globalThis;
  const { c: C } = wcDil;
  WC.C = C;

  // Sayfa tarafıyla (izole-sayfa.js) aynı kural.
  const p = new URLSearchParams(location.search).get('wc');
  const secilen = p !== null ? p : sessionStorage.getItem('wc:hesap') || '';
  WC.hesap = /^[a-z0-9]{0,16}$/.test(secilen) ? secilen : '';

  // ---- Arka plan ----
  let koptu = false;
  WC.arka = async (tur, veri = {}) => {
    if (!chrome.runtime?.id) {
      if (!koptu) { koptu = true; WC.tost(C('Eklenti yenilendi. Devam etmek için bu sayfayı da yenile.'), 12000); }
      throw new Error(C('Eklenti yenilendi, sayfayı da yenile.'));
    }
    const c = await chrome.runtime.sendMessage({ hedef: 'arka', tur, ...veri });
    if (c?.hata) throw new Error(wcDil.hata(c.hata));
    return c?.sonuc;
  };

  // ---- Depo: WC.d her zaman güncel kopyadır ----
  const BOS = { hesaplar: [{ id: '', ad: 'Hesap 1' }], gorevler: [], yanitlar: [], zamanli: [], beklenen: [], kartlar: {}, dokumler: {}, kilitli: {}, sifre: null, ayar: {} };
  WC.d = { ...BOS };
  const izleyen = new Map();
  WC.izle = (ad, fn) => { if (!izleyen.has(ad)) izleyen.set(ad, new Set()); izleyen.get(ad).add(fn); };
  WC.depo = (ad, islem, veri) => WC.arka('depo', { ad, islem, veri });
  WC.ayarla = (v) => WC.depo('ayar', 'birlestir', v);
  const yeniGelen = {};
  chrome.storage.onChanged.addListener((d, alan) => {
    if (alan !== 'local') return;
    for (const [k, { newValue }] of Object.entries(d)) WC.d[k] = yeniGelen[k] = newValue ?? BOS[k];
    const dilDegisti = 'ayar' in d && wcDil.sec(WC.d.ayar.dil);
    for (const k of [...Object.keys(d), ...(dilDegisti ? ['dil'] : [])]) for (const fn of izleyen.get(k) || []) fn(WC.d[k]);
  });
  const depoHazir = chrome.storage.local.get(null).then((v) => { Object.assign(WC.d, v, yeniGelen); wcDil.sec(WC.d.ayar.dil); });

  WC.anahtar = (sohbet, hesap = WC.hesap) => `${hesap}|${sohbet}`;

  // ---- Köprü (WhatsApp'ın iç modülleri, MAIN world) ----
  let no = 0;
  const bekleyen = new Map();
  const olaylar = new Map();
  WC.kopru = (is, veri = {}, sure = 30000) => new Promise((tamam, hata) => {
    const n = ++no;
    const z = setTimeout(() => { bekleyen.delete(n); hata(new Error(C('WhatsApp yanıt vermedi'))); }, sure);
    bekleyen.set(n, { tamam, hata, z });
    window.postMessage({ wc: 'istek', no: n, is, veri }, location.origin);
  });
  WC.olay = (ad, fn) => { if (!olaylar.has(ad)) olaylar.set(ad, []); olaylar.get(ad).push(fn); };
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data?.wc) return;
    const m = e.data;
    if (m.wc === 'cevap' && bekleyen.has(m.no)) {
      const b = bekleyen.get(m.no);
      bekleyen.delete(m.no);
      clearTimeout(b.z);
      if (m.hata) b.hata(new Error(wcDil.hata(m.hata))); else b.tamam(m.sonuc);
    } else if (m.wc === 'olay') {
      if (m.ad === 'etkin') WC.etkin = m.veri;
      if (m.ad === 'hazir') WC.hazirMi = true;
      for (const fn of olaylar.get(m.ad) || []) fn(m.veri);
    } else if (m.wc === 'hesap-silindi') {
      for (const fn of olaylar.get('hesap-silindi') || []) fn(m.kimlik);
    }
  });
  WC.etkin = null; // Açık sohbet: { id, ad, grup }
  WC.hazirMi = false; // WhatsApp oturumu açık ve modüller yüklü

  // ---- DOM ----
  WC.h = (etiket, oz, ...cocuk) => {
    const e = document.createElement(etiket);
    for (const [k, v] of Object.entries(oz || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v;
      else if (k in e && k !== 'list' && k !== 'style') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...cocuk.flat(3).filter((c) => c !== null && c !== undefined && c !== false));
    return e;
  };
  WC.ikon = (ad) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'i');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = globalThis.wcIkon[ad];
    return s;
  };
  WC.dugme = (metin, oz = {}, ikon) => WC.h('button', { class: 'd', type: 'button', ...oz }, ikon && WC.ikon(ikon), metin);
  WC.simge = (ikon, baslik, onclick, sinif = '') => WC.h('button', { class: `simge ${sinif}`, type: 'button', title: baslik, 'aria-label': baslik, onclick }, WC.ikon(ikon));

  const kokler = new Set();
  const koyuMu = () => document.body?.classList.contains('dark') || false;
  // Kendi gölge DOM'u olan bir kap üretir; tema değişince sınıfı güncellenir.
  WC.golge = (ev) => {
    const g = ev.attachShadow({ mode: 'open' });
    const s = document.createElement('style');
    s.textContent = globalThis.wcStil;
    const k = WC.h('div', { class: `k${koyuMu() ? ' koyu' : ''}` });
    g.append(s, k);
    // Yazarken WhatsApp'ın tuş dinleyicileri devreye girmesin.
    for (const t of ['keydown', 'keyup', 'keypress', 'paste', 'copy', 'cut']) k.addEventListener(t, (e) => e.stopPropagation());
    kokler.add(new WeakRef(k));
    return k;
  };
  const temaYenile = () => {
    for (const r of kokler) { const k = r.deref(); if (k) k.classList.toggle('koyu', koyuMu()); else kokler.delete(r); }
  };

  let tostZ;
  WC.tost = (metin, sure = 3500) => {
    if (!WC.kok) return;
    WC.kok.querySelector('.tost')?.remove();
    clearTimeout(tostZ);
    const t = WC.h('div', { class: 'tost', role: 'status' }, metin);
    WC.kok.append(t);
    tostZ = setTimeout(() => t.remove(), sure);
  };
  // Hata olursa sessizce yutmaz, kullanıcıya gösterir.
  WC.dene = (fn) => async (...a) => {
    try { return await fn(...a); } catch (h) { console.warn('[WP LIFE]', h); WC.tost(h.message || C('Bir şey ters gitti.')); return undefined; }
  };

  // Menü: ogeler = [{ ikon, metin, is }]
  WC.menuKapat = () => WC.kok?.querySelector('.menu')?.remove();
  WC.menu = (x, y, ogeler, { solda = false } = {}) => {
    WC.menuKapat();
    const m = WC.h('div', { class: 'menu', role: 'menu' }, ogeler.map((o) => WC.h('button', {
      type: 'button', role: 'menuitem', onclick: () => { WC.menuKapat(); WC.dene(o.is)(); },
    }, WC.ikon(o.ikon), o.metin)));
    WC.kok.append(m);
    const k = m.getBoundingClientRect();
    m.style.left = `${Math.max(6, Math.min(solda ? x - k.width - 6 : x, innerWidth - k.width - 6))}px`;
    m.style.top = `${Math.max(44, Math.min(y, innerHeight - k.height - 6))}px`;
    return m;
  };
  window.addEventListener('pointerdown', (e) => { if (!e.composedPath().some((n) => n.classList?.contains?.('menu'))) WC.menuKapat(); }, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') WC.menuKapat(); }, true);

  // Pencere: icerik(kapat) -> öğeler
  WC.pencere = (icerik, { dolu = false, kapanabilir = true } = {}) => {
    const alt = WC.h('div', { class: `pencere-alt${dolu ? ' dolu' : ''}`, role: 'dialog', 'aria-modal': 'true' });
    const kapat = () => alt.remove();
    alt.append(WC.h('div', { class: 'pencere' }, icerik(kapat)));
    if (kapanabilir) {
      alt.addEventListener('pointerdown', (e) => { if (e.target === alt) kapat(); });
      alt.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapat(); });
    }
    WC.kok.append(alt);
    alt.querySelector('input, textarea, button')?.focus();
    return kapat;
  };

  // ---- Yardımcılar ----
  WC.kimlik = () => crypto.randomUUID();
  WC.bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });
  WC.saat = (t) => new Date(t).toLocaleTimeString(wcDil.yerel(), { hour: '2-digit', minute: '2-digit' });
  WC.zaman = (t, saatli = true) => {
    const d = new Date(t);
    const gun = (n) => { const g = new Date(); g.setDate(g.getDate() + n); return g.toDateString() === d.toDateString(); };
    const ad = gun(0) ? C('bugün') : gun(1) ? C('yarın') : gun(-1) ? C('dün')
      : d.toLocaleDateString(wcDil.yerel(), { day: 'numeric', month: 'long', weekday: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
    return saatli ? `${ad} ${WC.saat(t)}` : ad;
  };
  WC.gecen = (t) => {
    const dk = Math.max(1, Math.round((Date.now() - t) / 60e3));
    return dk < 60 ? C('{0} dakika oldu', dk) : dk < 1440 ? C('{0} saat oldu', Math.round(dk / 60)) : C('{0} gün oldu', Math.round(dk / 1440));
  };
  WC.kim = (m) => (m.benden ? C('Ben') : m.kim);
  WC.kucult = (s) => (s || '').toLocaleLowerCase(wcDil.yerel());
  // Okunan dil arayüz dilidir; yazılanı çevirirken Ayarlar'daki dil kullanılır.
  WC.okumaDili = () => (wcDil.dil === 'tr' ? 'Türkçe' : 'İngilizce');
  WC.hedefDil = () => WC.d.ayar.ceviriDili || (wcDil.dil === 'tr' ? 'İngilizce' : 'İspanyolca');
  // datetime-local alanı için yerel saatli metin
  WC.girdiZamani = (t) => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16); };
  // WhatsApp'ın izin ilkesi panoya API ile yazmayı yasaklar; bu yüzden önce seçip kopyalama denenir.
  WC.kopyala = async (metin) => {
    const e = WC.h('textarea', { value: metin, style: 'position:fixed;opacity:0' });
    WC.kok.append(e);
    e.select();
    const oldu = document.execCommand('copy');
    e.remove();
    if (!oldu) await navigator.clipboard.writeText(metin);
    WC.tost(C('Kopyalandı'));
  };
  WC.gorevEkle = (g) => WC.depo('gorevler', 'ekle', { id: WC.kimlik(), hesap: WC.hesap, t: null, saatli: false, eklendi: Date.now(), ...g });

  // ---- Komutlar (arka plandan ve kısayollardan) ----
  WC.komut = {};
  WC.sorular = {};
  chrome.runtime.onMessage.addListener((m, g, cevap) => {
    if (m.tur === 'komut') {
      if (!WC.hazirMi || !WC.komut[m.is]) return false;
      Promise.resolve(WC.komut[m.is](m.veri)).then(() => cevap({ tamam: true }), () => cevap({ tamam: false }));
      return true;
    }
    if (m.tur === 'sor') {
      if (!WC.hazirMi || !WC.sorular[m.is]) return false;
      WC.sorular[m.is](m.veri).then(cevap, () => cevap([]));
      return true;
    }
    if (m.tur === 'hesap-durumu') for (const fn of olaylar.get('hesap-durumu') || []) fn(m.acik);
    return false;
  });

  // ---- Yazı tipleri: Rubik metin, Unbounded başlık ----
  const ARALIK = { latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212', 'latin-ext': 'U+0100-0130, U+0132-0151, U+0154-02BA, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C0' };
  const yaziTipleri = async () => {
    for (const [ad, v] of Object.entries(await WC.arka('yazitipi'))) {
      const [, aile, parca] = /^([a-z]+)-(.+)$/.exec(ad);
      const f = new FontFace(aile === 'rubik' ? 'WPL Rubik' : 'WPL Unbounded', Uint8Array.from(atob(v), (c) => c.charCodeAt(0)), { weight: aile === 'rubik' ? '300 900' : '200 900', unicodeRange: ARALIK[parca] });
      document.fonts.add(await f.load());
    }
  };

  // ---- Başlangıç ----
  const govdeHazir = new Promise((r) => {
    if (document.body) { r(); return; }
    const g = new MutationObserver(() => { if (document.body) { g.disconnect(); r(); } });
    g.observe(document, { childList: true, subtree: true });
  });
  const kurulacak = [];
  WC.kur = (fn) => kurulacak.push(fn);

  Promise.all([depoHazir, govdeHazir]).then(() => {
    const ev = WC.h('div', { id: 'wc-kok' });
    document.documentElement.append(ev);
    WC.kok = WC.golge(ev);
    new MutationObserver(temaYenile).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${globalThis.wcIkon.kilit}</svg>`;
    document.documentElement.style.setProperty('--wc-kilit', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    for (const fn of kurulacak) { try { fn(); } catch (h) { console.error('[WP LIFE]', h); } }
    yaziTipleri().catch((h) => console.warn('[WP LIFE]', h));
    window.postMessage({ wc: 'arayuz-hazir' }, location.origin);
  });
})();
