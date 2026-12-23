// Üstteki hesap çubuğu, sekme başlığı ve klavye kısayolları.
(() => {
  'use strict';
  const { h, C } = WC;
  const kok = document.documentElement;
  let acik = {};
  let el;

  // Adı değiştirilmemiş hesap ("Hesap 2", "Account 2") arayüz diliyle görünür.
  const gorunenAd = (ad) => { const m = /^(?:Hesap|Account) (\d+)$/.exec(ad || ''); return m ? C('Hesap {0}', m[1]) : ad || C('Hesap'); };
  const hesapAdi = (id = WC.hesap) => gorunenAd(WC.d.hesaplar.find((x) => x.id === id)?.ad);
  WC.hesapAdi = hesapAdi;

  function ciz() {
    if (!el) return;
    const { ayar } = WC.d;
    const logo = h('span', { class: 'logo', role: 'img', 'aria-label': 'WP LIFE' });
    logo.innerHTML = globalThis.wcLogo;
    el.replaceChildren(
      logo,
      ...WC.d.hesaplar.map((x, i) => {
        const secili = x.id === WC.hesap;
        const sayi = acik[x.id]?.okunmamis;
        return h('button', {
          type: 'button', class: `hesap${secili ? ' secili' : ''}`, 'aria-current': secili ? 'page' : null,
          title: `${hesapAdi(x.id)}${i < 9 ? ` (Alt+${i + 1})` : ''}`,
          onclick: () => { if (!secili) WC.dene(() => WC.arka('hesapAc', { id: x.id }))(); },
          ondblclick: () => { if (secili) duzenle(); },
        }, h('span', { class: 'ad' }, hesapAdi(x.id)), sayi ? h('span', { class: 'sayi', title: C('Okunmamış sohbet') }, String(sayi)) : null);
      }),
      WC.simge('kalem', C('Bu hesabı düzenle'), duzenle),
      WC.simge('arti', C('Yeni hesap'), WC.dene(() => WC.arka('yeniHesap'))),
      h('div', { class: 'bosluk' }),
      WC.simge(ayar.gizlilik ? 'gozKapali' : 'goz', C('Gizlilik modu (Alt+G)'), () => WC.komut.gizlilik(), ayar.gizlilik ? 'acik' : ''),
      WC.simge('kilit', C('Ekranı kilitle (Alt+L)'), () => WC.komut.kilitle()),
      WC.simge('panel', C('Araçlar (Alt+B)'), () => WC.komut.panel(), kok.hasAttribute('data-wc-panel') ? 'acik' : ''),
    );
  }
  WC.cubukCiz = ciz;

  function duzenle() {
    WC.pencere((kapat) => {
      const ad = h('input', { class: 'alan', value: hesapAdi(), maxLength: 30, 'aria-label': C('Hesap adı') });
      const kaydet = WC.dene(async () => {
        const v = ad.value.trim();
        if (v) await WC.depo('hesaplar', 'ekle', { id: WC.hesap, ad: v });
        kapat();
      });
      ad.addEventListener('keydown', (e) => { if (e.key === 'Enter') kaydet(); });
      const digerleri = WC.d.hesaplar.filter((x) => x.id && x.id !== WC.hesap);
      return [
        h('h2', {}, C('Hesabı düzenle')), ad,
        h('div', { class: 'dugmeler' }, WC.dugme(C('Kaydet'), { class: 'd ana', onclick: kaydet }), WC.dugme(C('Vazgeç'), { onclick: kapat })),
        digerleri.length ? h('h3', {}, C('Diğer hesaplar')) : null,
        digerleri.map((x) => h('div', { class: 'satir' },
          h('div', { class: 'ic' }, hesapAdi(x.id)), WC.simge('cop', C('{0} hesabını kaldır', hesapAdi(x.id)), () => { kapat(); kaldir(x); }))),
        WC.hesap ? h('p', { class: 'soluk kucuk' }, C('Bu hesabı kaldırmak için başka bir hesabın sekmesine geç.')) : null,
      ];
    });
  }

  function kaldir(x) {
    const ad = hesapAdi(x.id);
    WC.pencere((kapat) => [
      h('h2', {}, C('{0} kaldırılsın mı?', ad)),
      h('p', {}, C('Bu hesabın bu bilgisayardaki oturumu ve mesaj kopyası silinir. Geri alınamaz.')),
      h('p', { class: 'soluk' }, C('Telefondaki mesajlara dokunulmaz. Telefonda Bağlı cihazlar listesinden de çıkar.')),
      h('div', { class: 'dugmeler' },
        WC.dugme(C('Kaldır'), {
          class: 'd ana',
          onclick: WC.dene(async () => {
            kapat();
            await WC.arka('hesapKapat', { id: x.id });
            await WC.bekle(800); // sekme kapanınca veritabanları serbest kalır
            await new Promise((tamam, hata) => {
              WC.olay('hesap-silindi', (id) => { if (id === x.id) tamam(); });
              window.postMessage({ wc: 'hesap-sil', kimlik: x.id }, location.origin);
              setTimeout(() => hata(new Error(C('Hesap verisi silinemedi, tekrar dene.'))), 15000);
            });
            await WC.depo('hesaplar', 'cikar', x.id);
            WC.tost(C('{0} kaldırıldı', ad));
          }),
        }),
        WC.dugme(C('Vazgeç'), { onclick: kapat })),
    ]);
  }

  // "(3) WhatsApp" -> "(3) İş – WhatsApp"
  function baslik() {
    if (WC.d.hesaplar.length < 2) return;
    const yeni = document.title.replace(/^(\(\d+\) )?(?:.* – )?WhatsApp.*$/, (m, s) => `${s || ''}${hesapAdi()} – WhatsApp`);
    if (yeni !== document.title) document.title = yeni;
  }

  WC.komut.gizlilik = WC.dene(() => WC.ayarla({ gizlilik: !WC.d.ayar.gizlilik }));
  const gizlilikUygula = () => kok.toggleAttribute('data-wc-gizlilik', !!WC.d.ayar.gizlilik);

  WC.kur(() => {
    el = h('nav', { class: 'cubuk', 'aria-label': C('Hesaplar') });
    WC.kok.append(el);
    ciz();
    kok.setAttribute('data-wc-hazir', '');
    gizlilikUygula();
    WC.izle('hesaplar', () => { ciz(); baslik(); });
    WC.izle('ayar', () => { ciz(); gizlilikUygula(); });
    WC.izle('dil', () => { el.setAttribute('aria-label', C('Hesaplar')); baslik(); });
    WC.olay('hesap-durumu', (a) => { acik = a; ciz(); });
    WC.arka('merhaba', { hesap: WC.hesap }).catch(() => {});

    new MutationObserver(baslik).observe(document.head, { childList: true, subtree: true, characterData: true });
    baslik();
    // Ayrım çekirdeği bir sorun bildirirse göster.
    const sorun = () => { const s = kok.getAttribute('data-wc-sorun'); if (s) WC.tost(globalThis.wcDil.hata(s), 60000); };
    new MutationObserver(sorun).observe(kok, { attributes: true, attributeFilter: ['data-wc-sorun'] });
    sorun();
  });

  const TUS = {
    KeyB: ['panel', 'bugun'], KeyT: ['panel', 'gorevler'], KeyS: ['panel', 'sohbet'], KeyY: ['panel', 'yanitlar'], KeyA: ['panel', 'ara'],
    KeyG: ['gizlilik'], KeyL: ['kilitle'],
  };
  window.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || WC.d.ayar.kisayollar === false) return;
    if (kok.hasAttribute('data-wc-ekran-kilitli')) return;
    const rakam = /^Digit([1-9])$/.exec(e.code);
    const hedef = rakam && WC.d.hesaplar[rakam[1] - 1];
    const k = TUS[e.code];
    if (!hedef && !k) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (hedef) WC.dene(() => WC.arka('hesapAc', { id: hedef.id }))();
    else WC.komut[k[0]](k[1]);
  }, true);
})();
