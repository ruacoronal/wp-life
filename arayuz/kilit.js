// Sohbet kilidi, ekran kilidi, sessiz saatler ve sohbet listesindeki sağ tık menüsü.
(() => {
  'use strict';
  const { h, C } = WC;
  const kok = document.documentElement;

  // ---- Şifre: kendisi değil, tuzlanmış özeti saklanır ----
  const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
  const coz = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function ozetle(sifre, tuz) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sifre), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: 310000 }, k, 256));
  }
  const dogruMu = async (s) => !!WC.d.sifre && (await ozetle(s, coz(WC.d.sifre.tuz))) === WC.d.sifre.ozet;

  const sifreAlani = (etiket) => h('input', { class: 'alan', type: 'password', autocomplete: 'off', placeholder: etiket, 'aria-label': etiket });

  // Şifre belirler ya da değiştirir. Belirlendiyse true döner.
  WC.sifreBelirle = () => new Promise((r) => {
    const eski = WC.d.sifre ? sifreAlani(C('Şimdiki şifre')) : null;
    const s1 = sifreAlani(C('Yeni şifre'));
    const s2 = sifreAlani(C('Yeni şifre, tekrar'));
    const uyari = h('p', { class: 'uyari', role: 'alert' });
    WC.pencere((kapat) => {
      const kaydet = async () => {
        if (eski && !(await dogruMu(eski.value))) { uyari.textContent = C('Şimdiki şifre yanlış.'); return; }
        if (s1.value.length < 4) { uyari.textContent = C('En az dört karakter olsun.'); return; }
        if (s1.value !== s2.value) { uyari.textContent = C('İki şifre aynı değil.'); return; }
        const tuz = crypto.getRandomValues(new Uint8Array(16));
        await WC.depo('sifre', 'yaz', { tuz: b64(tuz), ozet: await ozetle(s1.value, tuz) });
        kapat();
        WC.tost(C('Şifre kaydedildi'));
        r(true);
      };
      s2.addEventListener('keydown', (e) => { if (e.key === 'Enter') kaydet(); });
      return [
        h('h2', {}, WC.d.sifre ? C('Şifreyi değiştir') : C('Şifre belirle')), eski, s1, s2, uyari,
        h('p', { class: 'soluk kucuk' }, C('Hem ekran hem sohbet kilidi bu şifreyle açılır. Unutursan geri getirilemez.')),
        h('div', { class: 'dugmeler' }, WC.dugme(C('Kaydet'), { class: 'd ana', onclick: WC.dene(kaydet) }), WC.dugme(C('Vazgeç'), { onclick: () => { kapat(); r(false); } })),
      ];
    }, { kapanabilir: false });
  });

  // Şifre sorar; doğruysa true, vazgeçilirse false.
  let yanlis = 0;
  function sor(baslik, { ekran = false } = {}) {
    return new Promise((r) => {
      const s = sifreAlani(C('Şifre'));
      const uyari = h('p', { class: 'uyari', role: 'alert' });
      WC.pencere((kapat) => {
        let bakiyor = false;
        const bak = async () => {
          if (bakiyor) return;
          bakiyor = true;
          if (yanlis >= 5) { uyari.textContent = C('Biraz bekle'); await WC.bekle(Math.min(30, 2 ** (yanlis - 4)) * 1000); }
          if (await dogruMu(s.value)) { yanlis = 0; kapat(); r(true); return; }
          yanlis++;
          uyari.textContent = C('Şifre yanlış.');
          s.select();
          bakiyor = false;
        };
        s.addEventListener('keydown', (e) => { if (e.key === 'Enter') bak(); else if (e.key === 'Escape' && !ekran) { kapat(); r(false); } });
        return [h('h2', {}, baslik), s, uyari, h('div', { class: 'dugmeler' }, WC.dugme(C('Aç'), { class: 'd ana', onclick: bak }), ekran ? null : WC.dugme(C('Vazgeç'), { onclick: () => { kapat(); r(false); } }))];
      }, { dolu: ekran, kapanabilir: false });
    });
  }

  // ---- Ekran kilidi: bütün hesap sekmelerinde birlikte çalışır, yenileyince açılmaz ----
  let ekranda = false;
  async function ekranUygula() {
    const kilitli = !!WC.d.ayar.ekranKilitli && !!WC.d.sifre;
    kok.toggleAttribute('data-wc-ekran-kilitli', kilitli);
    if (!kilitli) {
      if (ekranda) { ekranda = false; WC.kok.querySelector('.pencere-alt.dolu')?.remove(); }
      return;
    }
    if (ekranda) return;
    ekranda = true;
    acilan = null;
    ortuBak();
    WC.menuKapat();
    for (const p of WC.kok.querySelectorAll('.pencere-alt')) p.remove();
    if (await sor(C('WhatsApp kilitli'), { ekran: true })) { sonHareket = Date.now(); await WC.ayarla({ ekranKilitli: false }); }
  }
  WC.komut.kilitle = WC.dene(async () => {
    if (!WC.d.sifre && !(await WC.sifreBelirle())) return;
    await WC.ayarla({ ekranKilitli: true });
  });
  // Kilitliyken tuşlar sayfaya ulaşmasın.
  for (const t of ['keydown', 'keypress', 'keyup']) {
    window.addEventListener(t, (e) => {
      if (!kok.hasAttribute('data-wc-ekran-kilitli') || e.composedPath().some((n) => n.id === 'wc-kok')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  }

  // Hareketsizlik bütün hesap sekmelerinde ortak sayılır.
  let sonHareket = Date.now();
  let sonHaber = 0;
  const kanal = new BroadcastChannel('wc-etkinlik');
  kanal.onmessage = () => { sonHareket = Date.now(); };
  const hareket = () => { sonHareket = Date.now(); if (sonHareket - sonHaber > 5000) { sonHaber = sonHareket; kanal.postMessage(1); } };
  for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel']) window.addEventListener(t, hareket, { capture: true, passive: true });

  // ---- Sohbet kilidi ----
  let acilan = null; // Şifresi girilmiş, şu an açık olan sohbet
  WC.kilitliMi = (sohbet) => !!WC.d.kilitli[WC.anahtar(sohbet)];
  WC.gizliMi = (sohbet) => WC.kilitliMi(sohbet) && acilan !== sohbet;

  WC.sohbetKilitle = async (sohbet, ad) => {
    if (!WC.d.sifre && !(await WC.sifreBelirle())) return;
    await WC.depo('kilitli', 'alan', { k: WC.anahtar(sohbet), v: { ad } });
    WC.tost(C('{0} kilitlendi', ad));
  };
  WC.sohbetKilidiKaldir = async (sohbet) => {
    if (acilan !== sohbet && !(await sor(C('Kilidi kaldır')))) return;
    await WC.depo('kilitli', 'alan', { k: WC.anahtar(sohbet), v: null });
  };
  let soruluyor = false;
  WC.kilitliAc = async (sohbet) => {
    if (soruluyor) return;
    soruluyor = true;
    try {
      if (!(await sor(C('Bu sohbet kilitli')))) return;
      acilan = sohbet;
      if (WC.etkin?.id !== sohbet) await WC.kopru('ac', { sohbet });
      ortuBak();
    } finally { soruluyor = false; }
  };

  // Kilitli sohbet başka bir yoldan (bildirim, arama, klavye) açılırsa içeriği örtülür.
  let ortu = null;
  function ortuBak() {
    const s = WC.etkin?.id;
    const gerek = !!s && WC.gizliMi(s);
    kok.toggleAttribute('data-wc-ortu', gerek);
    ortu?.remove();
    ortu = null;
    if (!gerek) return;
    const k = document.querySelector('#main')?.getBoundingClientRect();
    ortu = h('div', { class: 'ortu' }, WC.ikon('kilit'), h('div', {}, C('Bu sohbet kilitli')), WC.dugme(C('Şifreyle aç'), { class: 'd ana', onclick: WC.dene(() => WC.kilitliAc(s)) }));
    if (k) Object.assign(ortu.style, { left: `${k.left}px`, top: `${k.top}px`, width: `${k.width}px`, height: `${k.height}px` });
    WC.kok.append(ortu);
  }
  const satir = (e) => e.target.closest?.('#pane-side [data-wc-sohbet]');
  for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'touchstart']) {
    window.addEventListener(t, (e) => {
      const s = satir(e);
      if (!s || e.button === 2) return;
      const id = s.getAttribute('data-wc-sohbet');
      if (!WC.gizliMi(id)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (t === 'click') WC.dene(() => WC.kilitliAc(id))();
    }, { capture: true, passive: false });
  }

  // ---- Sağ tık: WhatsApp'ın menüsü sağda açılır, bizimki imlecin soluna ----
  window.addEventListener('contextmenu', (e) => {
    const s = satir(e);
    if (!s || kok.hasAttribute('data-wc-ekran-kilitli')) return;
    const id = s.getAttribute('data-wc-sohbet');
    const kilitli = WC.kilitliMi(id);
    if (WC.gizliMi(id)) { e.preventDefault(); e.stopImmediatePropagation(); }
    const ad = WC.d.kilitli[WC.anahtar(id)]?.ad || s.querySelector('span[title]')?.getAttribute('title') || C('Sohbet');
    const ogeler = [
      kilitli
        ? { ikon: 'kilitAcik', metin: C('Kilidi kaldır'), is: () => WC.sohbetKilidiKaldir(id) }
        : { ikon: 'kilit', metin: C('Sohbeti kilitle'), is: () => WC.sohbetKilitle(id, ad) },
    ];
    if (!WC.gizliMi(id)) {
      ogeler.push(
        { ikon: 'zil', metin: C('Cevap gelmezse hatırlat'), is: () => WC.beklePenceresi(id, ad) },
        { ikon: 'gorev', metin: C('Görev ekle'), is: () => WC.gorevPenceresi({ metin: `${ad}: `, sohbet: id, sohbetAd: ad }) },
        { ikon: 'sohbet', metin: C('Sohbet notları'), is: async () => { await WC.kopru('ac', { sohbet: id }); WC.panelAc('sohbet'); } },
      );
    }
    WC.menu(e.clientX, e.clientY, ogeler, { solda: true });
  }, true);

  // ---- Cevap gelmezse hatırlat ----
  WC.beklePenceresi = (sohbet, ad) => {
    const kur = (t, kapat) => WC.dene(async () => {
      await WC.depo('beklenen', 'ekle', { id: `${WC.hesap}|${sohbet}`, hesap: WC.hesap, sohbet, sohbetAd: WC.kilitliMi(sohbet) ? C('Kilitli sohbet') : ad, kurulus: Date.now(), t, bildirildi: false });
      kapat();
      WC.tost(C('Cevap gelmezse {0} hatırlatırım', WC.zaman(t)));
    });
    const yarin = new Date(); yarin.setDate(yarin.getDate() + 1); yarin.setHours(10, 0, 0, 0);
    WC.pencere((kapat) => [
      h('h2', {}, C('{0} cevap vermezse', ad)),
      h('div', { class: 'dugmeler' },
        WC.dugme(C('2 saat sonra'), { onclick: kur(Date.now() + 2 * 3600e3, kapat) }),
        WC.dugme(C('Yarın {0}', WC.saat(yarin)), { onclick: kur(+yarin, kapat) }),
        WC.dugme(C('3 gün sonra'), { onclick: kur(Date.now() + 3 * 86400e3, kapat) })),
      h('p', { class: 'soluk kucuk' }, C('Bu arada cevap gelirse hatırlatma kendiliğinden silinir.')),
      h('div', { class: 'dugmeler' }, WC.dugme(C('Vazgeç'), { onclick: kapat })),
    ]);
  };
  const cevapGeldi = (sohbet) => {
    const b = WC.d.beklenen.find((x) => x.hesap === WC.hesap && x.sohbet === sohbet);
    if (b) WC.depo('beklenen', 'cikar', b.id).catch(() => {});
  };

  // ---- Sessiz saatler ----
  WC.sessizMi = (d = new Date()) => {
    const a = WC.d.ayar;
    if (!a.sessizAcik) return false;
    const s = d.toTimeString().slice(0, 5);
    return a.sessizBas <= a.sessizSon ? s >= a.sessizBas && s < a.sessizSon : s >= a.sessizBas || s < a.sessizSon;
  };
  let sonKural = '';
  let sonSessiz = null;
  function kuralYolla() {
    if (!WC.hazirMi) return;
    const kilitli = Object.entries(WC.d.kilitli).filter(([k]) => k.startsWith(`${WC.hesap}|`)).map(([k, v]) => [k.slice(WC.hesap.length + 1), v.ad]);
    const k = { sessiz: WC.sessizMi(), istisna: WC.d.ayar.sessizIstisna || [], kilitli, yeniMesaj: C('Yeni mesaj') };
    const j = JSON.stringify(k);
    if (j !== sonKural) { sonKural = j; WC.kopru('kurallar', k).catch(() => { sonKural = ''; }); }
    // Sekmenin sesine yalnız sessiz saate girerken ve çıkarken dokunulur, kullanıcının kendi susturması ezilmez.
    if (sonSessiz === null ? k.sessiz : sonSessiz !== k.sessiz) WC.arka('sustur', { deger: k.sessiz }).catch(() => {});
    sonSessiz = k.sessiz;
  }

  WC.kur(() => {
    ekranUygula();
    WC.izle('ayar', () => { ekranUygula(); kuralYolla(); });
    WC.izle('kilitli', () => { kuralYolla(); ortuBak(); });
    WC.izle('dil', ortuBak);
    WC.olay('etkin', (e) => { if (acilan && e?.id !== acilan) acilan = null; ortuBak(); });
    WC.olay('mesaj', (m) => { if (!m.benden) cevapGeldi(m.sohbet); });
    WC.olay('hazir', async () => {
      kuralYolla();
      // Sekme kapalıyken gelen cevaplar için de hatırlatmayı düşür.
      const l = await WC.kopru('sohbetler').catch(() => []);
      for (const b of WC.d.beklenen) if (b.hesap === WC.hesap && l.some((s) => s.id === b.sohbet && s.son && !s.son.benden && s.son.t > b.kurulus)) cevapGeldi(b.sohbet);
    });
    WC.olay('okunmamis', (sayi) => WC.arka('okunmamis', { sayi }).catch(() => {}));
    window.addEventListener('resize', ortuBak);
    setInterval(() => {
      if (!chrome.runtime?.id) return;
      kuralYolla();
      const dk = Number(WC.d.ayar.kilitDakika) || 0;
      if (dk && WC.d.sifre && !WC.d.ayar.ekranKilitli && Date.now() - sonHareket > dk * 60e3) WC.ayarla({ ekranKilitli: true }).catch(() => {});
    }, 10000);
  });
})();
