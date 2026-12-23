// Yazı kutusunun üstündeki şerit (Konuş, Düzelt, Çevir, Öner) ve "/" ile hızlı yanıtlar.
(() => {
  'use strict';
  const { h, C } = WC;
  const kutu = () => document.querySelector('#main footer [contenteditable="true"]');
  WC.kutu = kutu;
  const kutuMetni = () => (kutu()?.innerText || '').replace(/\u200b/g, '').replace(/\n$/, '');

  // Metni yazı kutusuna koyar, asla göndermez. WhatsApp'ın düzenleyicisi (Lexical) yapıştırma olayını kendisi işler.
  WC.kutuyaYaz = async (metin, { degistir = false } = {}) => {
    const k = kutu();
    if (!k) throw new Error(C('Önce bir sohbet aç'));
    k.focus();
    if (degistir) { document.execCommand('selectAll'); await WC.bekle(30); }
    const once = k.innerText;
    const dt = new DataTransfer();
    dt.setData('text/plain', metin);
    k.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    await WC.bekle(120);
    if (k.innerText === once && metin.trim() !== once.trim()) document.execCommand('insertText', false, metin);
  };

  // Hızlı yanıttaki alanlar
  WC.doldur = (metin) => {
    const s = new Date();
    const ad = WC.etkin && !WC.etkin.grup && !/^[+\d]/.test(WC.etkin.ad) ? WC.etkin.ad.split(' ')[0] : '';
    return metin.replace(/\{(?:ad|name)\}/g, () => ad).replace(/\{(?:tarih|date)\}/g, () => s.toLocaleDateString(globalThis.wcDil.yerel(), { day: 'numeric', month: 'long' })).replace(/\{(?:saat|time)\}/g, () => WC.saat(s));
  };

  // ---- Komutlar ----
  WC.komut.ac = async ({ sohbet, mesaj }) => { await WC.kopru('ac', { sohbet, mesaj }); };
  WC.komut.yaz = async ({ sohbet, metin }) => {
    await WC.kopru('ac', { sohbet });
    for (let i = 0; i < 40 && !(kutu() && WC.etkin?.id === sohbet); i++) await WC.bekle(100);
    if (WC.etkin?.id !== sohbet) throw new Error(C('Sohbet açılamadı'));
    await WC.kutuyaYaz(metin);
  };

  // ---- Şerit ----
  let serit;
  let isYapan = null; // { ad, yazi, durdur }
  let kayit = null; // MediaRecorder

  function ciz() {
    if (!serit) return;
    const d = (ikon, metin, is, baslik) => h('button', { type: 'button', title: baslik, disabled: !!isYapan || (!!kayit && metin !== C('Bitir')), onclick: WC.dene(is) }, WC.ikon(ikon), metin);
    serit.wcKok.replaceChildren(h('div', { class: 'yazi-serit' },
      kayit ? h('button', { type: 'button', class: 'calisiyor', onclick: () => kayit.stop() }, WC.ikon('dur'), C('Bitir')) : d('mikrofon', C('Konuş'), konus, C('Söylediğini yazıya döker')),
      d('duzelt', C('Düzelt'), () => metinIsi('duzelt'), C('Yazım hatalarını düzeltir')),
      d('dil', C('Çevir'), () => metinIsi('cevir'), C('{0} diline çevirir', C(WC.hedefDil()))),
      d('oner', C('Öner'), () => WC.cevapOner(), C('Son mesaja cevap önerir')),
      isYapan ? h('span', { class: 'soluk kucuk' }, isYapan.yazi) : null,
      isYapan ? h('button', { type: 'button', onclick: () => isYapan?.durdur.abort() }, WC.ikon('kapat'), C('Durdur')) : null));
  }

  async function calistir(is) {
    const durdur = new AbortController();
    isYapan = { yazi: C('Hazırlanıyor'), durdur };
    ciz();
    try {
      return await is({ iptal: durdur.signal, ilerleme: (m) => { if (isYapan) { isYapan.yazi = WC.yapay.ilerlemeMetni(m); ciz(); } } });
    } catch (hata) {
      if (WC.vazgecildi(hata)) return null;
      throw hata;
    } finally { isYapan = null; ciz(); }
  }

  async function metinIsi(ad) {
    const once = kutuMetni();
    if (!once.trim()) throw new Error(C('Önce yazı kutusuna bir şey yaz'));
    const sohbet = WC.etkin?.id;
    const sonuc = await calistir((s) => (ad === 'cevir' ? WC.yapay.cevir(once, WC.hedefDil(), s) : WC.yapay.duzelt(once, s)));
    if (!sonuc) return;
    // Bu arada sohbet değiştiyse ya da yazı düzenlendiyse üstüne yazma.
    if (WC.etkin?.id !== sohbet || kutuMetni() !== once) { await WC.kopyala(sonuc); WC.tost(C('Yazı değiştiği için sonuç panoya kopyalandı')); return; }
    if (sonuc === once) { WC.tost(C('Düzeltilecek bir şey yok')); return; }
    await WC.kutuyaYaz(sonuc, { degistir: true });
  }

  async function konus() {
    const akis = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => { throw new Error(C('Mikrofon izni yok. Adres çubuğundaki simgeden izin ver.')); });
    const parca = [];
    const sohbet = WC.etkin?.id;
    const r = new MediaRecorder(akis);
    kayit = r;
    ciz();
    r.ondataavailable = (e) => parca.push(e.data);
    r.onstop = WC.dene(async () => {
      akis.getTracks().forEach((t) => t.stop());
      kayit = null;
      ciz();
      const metin = await calistir((s) => WC.yapay.dokum(new Blob(parca, { type: r.mimeType }), s));
      if (metin === null) return;
      if (!metin) { WC.tost(C('Konuşma duyulmadı')); return; }
      if (WC.etkin?.id !== sohbet) { await WC.kopyala(metin); WC.tost(C('Sohbet değiştiği için yazı panoya kopyalandı')); return; }
      await WC.kutuyaYaz(metin);
    });
    r.start();
  }

  function yerlestir() {
    const f = document.querySelector('#main footer');
    if (!f || f.previousElementSibling?.classList.contains('wc-serit') || !kutu()) return;
    serit = h('div', { class: 'wc-serit' });
    serit.wcKok = WC.golge(serit);
    f.before(serit);
    ciz();
  }

  // ---- "/" ile hızlı yanıt ----
  let menu = null;
  let uyanlar = [];
  let sira = 0;
  const menuKapat = () => { if (menu) { menu.remove(); menu = null; } };
  function hizliBak() {
    const m = /^\/([^\s/]*)$/.exec(kutuMetni().trim());
    const q = m && WC.kucult(m[1]);
    uyanlar = m ? WC.d.yanitlar.filter((y) => WC.kucult(y.kisa).startsWith(q)).slice(0, 8) : [];
    menuKapat();
    if (!uyanlar.length) return;
    sira = Math.min(sira, uyanlar.length - 1);
    const k = kutu().getBoundingClientRect();
    menu = h('div', { class: 'menu', role: 'listbox' }, uyanlar.map((y, i) => h('button', {
      type: 'button', role: 'option', class: i === sira ? 'secili' : '', onpointerdown: (e) => { e.preventDefault(); sec(y); },
    }, h('b', {}, `/${y.kisa}`), h('span', { class: 'soluk' }, y.metin.slice(0, 50)))));
    WC.kok.append(menu);
    menu.style.left = `${k.left}px`;
    menu.style.top = `${k.top - menu.offsetHeight - 12}px`;
  }
  const sec = WC.dene(async (y) => { menuKapat(); await WC.kutuyaYaz(WC.doldur(y.metin), { degistir: true }); });

  WC.kur(() => {
    let bekle = 0;
    new MutationObserver(() => { if (!bekle && WC.hazirMi) bekle = requestAnimationFrame(() => { bekle = 0; yerlestir(); }); })
      .observe(document.querySelector('#app') || document.body, { childList: true, subtree: true });
    WC.olay('hazir', yerlestir);
    WC.olay('etkin', menuKapat);
    WC.izle('ayar', ciz);
    document.addEventListener('input', (e) => { if (e.target === kutu()) { sira = 0; hizliBak(); } }, true);
    document.addEventListener('focusout', () => setTimeout(() => { if (document.activeElement !== kutu()) menuKapat(); }, 100), true);
    window.addEventListener('keydown', (e) => {
      if (!menu) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { sira = (sira + (e.key === 'ArrowDown' ? 1 : uyanlar.length - 1)) % uyanlar.length; hizliBak(); }
      else if (e.key === 'Enter' || e.key === 'Tab') sec(uyanlar[sira]);
      else if (e.key === 'Escape') menuKapat();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  });
})();
