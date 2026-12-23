// Mesajların üstündeki araçlar: sesin altında "Yazıya dök", mesajın yanında artı menüsü.
(() => {
  'use strict';
  const { h } = WC;
  const calisan = new Map(); // mesaj kimliği -> { yazi, durdur }

  const mesajKimligi = (el) => el.getAttribute('data-id');
  const sesMi = (el) => ['ptt', 'audio'].includes(el.getAttribute('data-wc-tur')); // köprü işaretler

  // ---- Ses dökümü ----
  // Döküm depoda tam mesaj kimliğiyle tutulur; data-id bazı sürümlerde kısa koddur.
  const dokumBul = (id) => WC.d.dokumler[id] || Object.entries(WC.d.dokumler).find(([k]) => k.endsWith(`_${id}`) || k.includes(`_${id}_`))?.[1];

  WC.sesiDok = async (id, secenek = {}) => {
    const { blob } = await WC.kopru('medya', { id }, 120000);
    const metin = await WC.yapay.dokum(blob, secenek);
    const m = await WC.kopru('mesaj', { id });
    await WC.depo('dokumler', 'alan', { k: m.id, v: { metin, t: Date.now(), sohbet: m.sohbet, hesap: WC.hesap } });
    return metin;
  };

  function dokumCiz(kap, id) {
    const is = calisan.get(id);
    const kayit = dokumBul(id);
    const k = kap.wcKok;
    if (is) {
      k.replaceChildren(h('div', { class: 'dokum' },
        is.metin ? h('div', { class: 'metin' }, is.metin) : null,
        h('div', { class: 'alt' }, h('span', { class: 'soluk' }, is.yazi), h('button', { type: 'button', class: 'bag', onclick: () => is.durdur.abort() }, 'Durdur'))));
    } else if (kayit) {
      k.replaceChildren(h('div', { class: 'dokum' },
        h('div', { class: kayit.metin ? 'metin' : 'metin soluk' }, kayit.metin || 'Bu seste konuşma bulunamadı.'),
        h('div', { class: 'alt' },
          kayit.metin ? h('button', { type: 'button', class: 'bag', onclick: WC.dene(() => WC.kopyala(kayit.metin)) }, 'Kopyala') : null,
          kayit.metin ? h('button', { type: 'button', class: 'bag', onclick: WC.dene(() => goreveCevir(kayit.metin, id)) }, 'Görev yap') : null,
          h('button', { type: 'button', class: 'bag', onclick: () => dok(id) }, 'Yeniden dök'))));
    } else {
      k.replaceChildren(h('div', { class: 'dokum' }, h('div', { class: 'alt' }, h('button', { type: 'button', class: 'bag', onclick: () => dok(id) }, 'Yazıya dök'))));
    }
  }
  const tazele = (id) => { for (const e of document.querySelectorAll('#main .wc-dokum')) if (!id || e.wcId === id) dokumCiz(e, e.wcId); };

  async function dok(id) {
    if (calisan.has(id)) return;
    const is = { yazi: 'Ses alınıyor', metin: '', durdur: new AbortController() };
    calisan.set(id, is);
    tazele(id);
    try {
      await WC.sesiDok(id, {
        iptal: is.durdur.signal,
        ilerleme: (m) => { is.yazi = WC.yapay.ilerlemeMetni(m); tazele(id); },
        parca: (t) => { is.metin = t; tazele(id); },
      });
    } catch (hata) {
      if (!WC.vazgecildi(hata)) WC.tost(hata.message, 6000);
    } finally { calisan.delete(id); tazele(id); }
  }

  // ---- Görev ----
  // Metindeki tarihi bulur ("yarın 9'da", "cuma") ve kaydetmeden önce gösterir.
  async function goreveCevir(metin, id) {
    const m = await WC.kopru('mesaj', { id }).catch(() => null);
    WC.gorevPenceresi({ metin: metin.slice(0, 300), sohbet: WC.etkin?.id, sohbetAd: WC.etkin?.ad, mesaj: m?.id });
  }
  WC.gorevPenceresi = (g) => {
    const bulunan = globalThis.wcTarihBul(g.metin, Date.now());
    WC.pencere((kapat) => {
      const metin = h('textarea', { class: 'alan', value: g.metin, 'aria-label': 'Görev' });
      const zaman = h('input', { class: 'alan', type: 'datetime-local', value: bulunan ? WC.girdiZamani(bulunan.t) : '', 'aria-label': 'Ne zaman' });
      return [
        h('h2', {}, 'Görev ekle'), metin, zaman,
        h('p', { class: 'soluk kucuk' }, bulunan ? 'Tarihi mesajdan aldım, istersen değiştir.' : 'Tarih boş kalabilir. Doluysa o saatte bildirim gelir.'),
        h('div', { class: 'dugmeler' },
          WC.dugme('Kaydet', {
            class: 'd ana',
            onclick: WC.dene(async () => {
              const t = zaman.value ? new Date(zaman.value).getTime() : null;
              if (!metin.value.trim()) return;
              await WC.gorevEkle({ ...g, metin: metin.value.trim(), t, saatli: !!t });
              kapat();
              WC.tost(t ? `Eklendi, ${WC.zaman(t)}` : 'Görev eklendi');
            }),
          }),
          WC.dugme('Vazgeç', { onclick: kapat })),
      ];
    });
  };

  // ---- Sonuç penceresi (çeviri, öneri) ----
  WC.uretPenceresi = (baslik, calis, ciz) => {
    const durdur = new AbortController();
    const govde = h('div', {}, h('p', { class: 'soluk' }, 'Hazırlanıyor'));
    const kapat = WC.pencere((k) => [h('h2', {}, baslik), govde, h('div', { class: 'dugmeler' }, WC.dugme('Kapat', { onclick: () => { durdur.abort(); k(); } }))]);
    const yaz = (...x) => govde.replaceChildren(...x);
    calis({
      iptal: durdur.signal,
      ilerleme: (m) => { if (m.asama !== 'calis') yaz(h('p', { class: 'soluk' }, WC.yapay.ilerlemeMetni(m)), h('div', { class: 'ilerleme' }, h('i', { style: `width:${m.toplam ? (m.inen / m.toplam) * 100 : 100}%` }))); },
      parca: (t) => yaz(h('div', { class: 'sonuc' }, t)),
    }).then((s) => yaz(...[ciz(s, kapat)].flat()), (hata) => { if (WC.vazgecildi(hata)) kapat(); else yaz(h('p', { class: 'uyari' }, hata.message)); });
  };

  function menuAc(el, x, y) {
    const id = mesajKimligi(el);
    const metinAl = async () => (await WC.kopru('mesaj', { id })).metin || dokumBul(id)?.metin || '';
    const dil = WC.d.ayar.ceviriDili || 'İngilizce';
    WC.menu(x, y, [
      { ikon: 'gorev', metin: 'Görev ekle', is: async () => goreveCevir((await metinAl()) || `${WC.etkin?.ad || 'Sohbet'} mesajına bak`, id) },
      {
        ikon: 'dil', metin: 'Türkçeye çevir',
        is: async () => {
          const m = await metinAl();
          if (!m) throw new Error('Bu mesajda çevrilecek metin yok');
          WC.uretPenceresi('Çeviri', (s) => WC.yapay.cevir(m, 'Türkçe', s), (s) => [h('div', { class: 'sonuc' }, s), h('div', { class: 'dugmeler' }, WC.dugme('Kopyala', { onclick: WC.dene(() => WC.kopyala(s)) }, 'kopyala'))]);
        },
      },
      {
        ikon: 'dil', metin: `${dil} diline çevir`,
        is: async () => {
          const m = await metinAl();
          if (!m) throw new Error('Bu mesajda çevrilecek metin yok');
          WC.uretPenceresi('Çeviri', (s) => WC.yapay.cevir(m, dil, s), (s) => [h('div', { class: 'sonuc' }, s), h('div', { class: 'dugmeler' }, WC.dugme('Kopyala', { onclick: WC.dene(() => WC.kopyala(s)) }, 'kopyala'))]);
        },
      },
      { ikon: 'oner', metin: 'Cevap öner', is: () => WC.cevapOner(id) },
    ]);
  }

  // Seçilen öneri yalnız yazı kutusuna konur, gönderilmez.
  WC.cevapOner = async (id) => {
    const sohbet = WC.etkin?.id;
    if (!sohbet) throw new Error('Önce bir sohbet aç');
    let l = await WC.kopru('mesajlar', { sohbet, sinir: 30 });
    if (id) { const i = l.findIndex((m) => m.id === id || m.id.includes(`_${id}`)); if (i >= 0) l = l.slice(0, i + 1); }
    WC.uretPenceresi('Cevap önerileri', (s) => WC.yapay.oner(l.slice(-12), s), (s, kapat) => s.map((x) => h('button', {
      type: 'button', class: 'satir', onclick: () => { kapat(); WC.dene(() => WC.kutuyaYaz(x))(); },
    }, h('span', { class: 'ic' }, x))));
  };

  // ---- Yerleştirme ----
  function sesleriIsle() {
    for (const el of document.querySelectorAll('#main [data-id]')) {
      const id = mesajKimligi(el);
      const var_ = el.querySelector(':scope .wc-dokum');
      if (var_) { if (var_.wcId !== id) { var_.wcId = id; dokumCiz(var_, id); } continue; }
      if (!sesMi(el)) continue;
      const kap = h('div', { class: 'wc-dokum' });
      kap.wcId = id;
      kap.wcKok = WC.golge(kap);
      // Balonun hemen altına, balonla aynı hizaya
      const balon = el.querySelector('.message-in, .message-out') || el.firstElementChild || el;
      (balon.firstElementChild || balon).append(kap);
      dokumCiz(kap, id);
    }
  }

  WC.kur(() => {
    const arti = h('button', { type: 'button', class: 'arti-dugme', title: 'Mesaj araçları', 'aria-label': 'Mesaj araçları', hidden: true }, WC.ikon('arti'));
    arti.style.display = 'none';
    WC.kok.append(arti);
    let uzerinde = null;
    const gizle = () => { arti.style.display = 'none'; uzerinde = null; };
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest?.('#wc-kok')) return; // düğmenin kendisine geçiş
      const el = e.target.closest?.('#main [data-id]');
      if (!el) { gizle(); return; }
      if (el === uzerinde) return;
      uzerinde = el;
      const balon = (el.querySelector('.message-in, .message-out') || el).firstElementChild?.getBoundingClientRect?.() || el.getBoundingClientRect();
      const ana = document.querySelector('#main').getBoundingClientRect();
      const benden = !!el.querySelector('.message-out');
      const x = benden ? balon.left - 34 : balon.right + 8;
      Object.assign(arti.style, { display: 'flex', left: `${Math.min(Math.max(x, ana.left + 4), ana.right - 34)}px`, top: `${Math.max(balon.top + 2, 104)}px` });
    }, true);
    document.addEventListener('scroll', gizle, true);
    arti.addEventListener('click', () => { if (!uzerinde) return; const k = arti.getBoundingClientRect(); menuAc(uzerinde, k.left, k.bottom + 4); });

    let bekle = 0;
    new MutationObserver(() => { if (!bekle && WC.hazirMi) bekle = requestAnimationFrame(() => { bekle = 0; sesleriIsle(); }); })
      .observe(document.querySelector('#app') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-id', 'data-wc-tur'] });
    WC.olay('hazir', sesleriIsle);
    WC.izle('dokumler', () => { tazele(); gizle(); });
    WC.olay('etkin', gizle);
  });
})();
