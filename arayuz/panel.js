// Sağdaki araç paneli: Bugün, Görevler, Sohbet, Yanıtlar, Ara, Ayarlar.
(() => {
  'use strict';
  const { h, C } = WC;
  const kok = document.documentElement;
  const SEKMELER = () => [
    ['bugun', 'gun', C('Bugün')], ['gorevler', 'gorev', C('Görevler')], ['sohbet', 'sohbet', C('Bu sohbet')],
    ['yanitlar', 'yanit', C('Hızlı yanıtlar')], ['ara', 'ara', C('Ara')], ['ayarlar', 'ayar', C('Ayarlar')],
  ];
  let acik = null;
  let el;
  let govde;
  let cizim = 0; // Geç gelen eski çizimi atmak için

  const ac = WC.dene(async ({ hesap = WC.hesap, sohbet, mesaj }) => {
    if (hesap !== WC.hesap) { await WC.arka('ilet', { hesap, is: 'ac', veri: { sohbet, mesaj } }); return; }
    if (WC.gizliMi(sohbet)) await WC.kilitliAc(sohbet); else await WC.kopru('ac', { sohbet, mesaj });
  });

  // ---- Bugün ----
  const GUN = 86400e3;
  async function bekleyenler() {
    const l = await WC.kopru('sohbetler');
    const simdi = Date.now();
    return l.filter((s) => !s.grup && !s.arsiv && s.son && !s.son.benden && s.son.t < simdi - 3600e3 && s.son.t > simdi - 14 * GUN
      && !WC.kilitliMi(s.id) && WC.d.kartlar[WC.anahtar(s.id)]?.gecildi !== s.son.t)
      .sort((a, b) => a.son.t - b.son.t)
      .map((s) => ({ sohbet: s.id, ad: s.ad, t: s.son.t, metin: s.son.metin, hesap: WC.hesap }));
  }
  WC.sorular.bekleyenler = bekleyenler;

  function gorevSatiri(g) {
    const gecti = !g.bitti && g.t && g.t < Date.now();
    return h('div', { class: `satir${g.bitti ? ' bitti' : ''}` },
      h('input', { type: 'checkbox', checked: !!g.bitti, 'aria-label': C('{0} tamamlandı', g.metin), onchange: WC.dene((e) => WC.depo('gorevler', 'ekle', { id: g.id, bitti: e.target.checked ? Date.now() : null })) }),
      h('div', { class: 'ic' }, h('div', {}, g.metin),
        g.t || g.sohbetAd ? h('span', { class: `kucuk ${gecti ? 'uyari' : 'soluk'}` }, [g.t && WC.zaman(g.t, g.saatli !== false), g.sohbetAd].filter(Boolean).join(', ')) : null),
      g.sohbet ? WC.simge('git', C('Sohbete git'), () => ac(g)) : null,
      WC.simge('cop', C('Görevi sil'), WC.dene(() => WC.depo('gorevler', 'cikar', g.id))));
  }

  async function bugun(yaz) {
    const son = new Date().setHours(23, 59, 59, 999);
    const isler = WC.d.gorevler.filter((g) => !g.bitti && g.t && g.t <= son).sort((a, b) => a.t - b.t);
    const no = h('input', { class: 'alan', type: 'tel', placeholder: C('0532 123 45 67'), 'aria-label': C('Telefon numarası') });
    const numaraAc = WC.dene(async () => {
      let n = no.value.replace(/\D/g, '');
      if (no.value.trim().startsWith('+')) { /* ülke kodu yazılmış */ } else if (n.startsWith('00')) n = n.slice(2);
      else if (globalThis.wcDil.dil !== 'tr') throw new Error(C('Ülke koduyla yaz, örneğin +44')); // yanlış ülkeye yazılmasın
      else if (/^0\d{10}$/.test(n)) n = `9${n}`; else if (/^5\d{9}$/.test(n)) n = `90${n}`;
      if (n.length < 8) throw new Error(C('Numara eksik görünüyor'));
      await WC.kopru('numara', { numara: n });
      no.value = '';
    });
    no.addEventListener('keydown', (e) => { if (e.key === 'Enter') numaraAc(); });

    const cevap = h('div', {}, h('p', { class: 'soluk' }, C('Bakılıyor')));
    const kacan = h('div', {}, h('p', { class: 'soluk' }, C('Bakılıyor')));
    yaz(
      h('h2', {}, new Date().toLocaleDateString(globalThis.wcDil.yerel(), { day: 'numeric', month: 'long', weekday: 'long' })),
      isler.length ? isler.map(gorevSatiri) : h('p', { class: 'soluk' }, C('Bugüne görev yok.')),
      h('h3', {}, C('Cevap bekleyenler')), cevap,
      h('h3', {}, C('Okunmamış')), kacan,
      h('h3', {}, C('Kaydetmeden yaz')), no, h('div', { class: 'dugmeler' }, WC.dugme(C('Sohbeti aç'), { onclick: numaraAc })),
    );
    if (!WC.hazirMi) { for (const k of [cevap, kacan]) k.replaceChildren(h('p', { class: 'soluk' }, C('WhatsApp oturumu açılınca burada görünür.'))); return; }
    const [b, l] = await Promise.all([WC.arka('hepsineSor', { is: 'bekleyenler' }), WC.kopru('sohbetler')]);
    const hepsi = b.flatMap((x) => x.sonuc);
    cevap.replaceChildren(...(hepsi.length ? hepsi.slice(0, 20).map((s) => h('div', { class: 'satir' },
      h('div', { class: 'ic' }, h('button', { type: 'button', class: 'bag', onclick: () => ac(s) }, s.ad),
        h('div', { class: 'kucuk soluk' }, `${WC.gecen(s.t)}${s.hesap !== WC.hesap ? `, ${WC.hesapAdi(s.hesap)}` : ''}${s.metin ? `: ${s.metin.slice(0, 80)}` : ''}`)),
      WC.simge('tamam', C('Cevap gerekmiyor'), WC.dene(() => WC.depo('kartlar', 'alanBirlestir', { k: WC.anahtar(s.sohbet, s.hesap), v: { gecildi: s.t } })))))
      : [h('p', { class: 'soluk' }, C('Kimse senden cevap beklemiyor.'))]));
    const ok = l.filter((s) => s.okunmamis && !s.arsiv && !s.sessiz).sort((x, y) => y.t - x.t);
    kacan.replaceChildren(...(ok.length ? ok.slice(0, 20).map((s) => h('button', { type: 'button', class: 'satir', onclick: () => ac({ sohbet: s.id }) },
      h('span', { class: 'ic' }, WC.gizliMi(s.id) ? C('Kilitli sohbet') : s.ad), h('span', { class: 'soluk kucuk' }, C('{0} mesaj', s.okunmamis))))
      : [h('p', { class: 'soluk' }, C('Okunmamış mesaj yok.'))]));
  }

  // ---- Görevler ve takvim ----
  let ay = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let gunSecili = null;
  function gorevler(yaz) {
    const metin = h('input', { class: 'alan', placeholder: C('Yeni görev, örneğin: yarın 9’da Ali’yi ara'), 'aria-label': C('Yeni görev') });
    metin.addEventListener('keydown', WC.dene(async (e) => {
      if (e.key !== 'Enter' || !metin.value.trim()) return;
      const b = globalThis.wcTarihBul(metin.value, Date.now());
      const t = b?.t ?? (gunSecili ? new Date(gunSecili).setHours(9, 0, 0, 0) : null);
      await WC.gorevEkle({ metin: metin.value.trim(), t, saatli: b ? b.saatli : false });
    }));
    const ilk = new Date(ay);
    ilk.setDate(1 - ((ay.getDay() + 6) % 7)); // hafta pazartesi başlar
    const dolu = new Set(WC.d.gorevler.filter((g) => g.t && !g.bitti).map((g) => new Date(g.t).toDateString()));
    const gunler = Array.from({ length: 42 }, (_, i) => new Date(ilk.getFullYear(), ilk.getMonth(), ilk.getDate() + i));
    const kaydir = (n) => () => { ay = new Date(ay.getFullYear(), ay.getMonth() + n, 1); ciz(); };
    const takvim = h('div', { class: 'takvim' },
      [C('Pt'), C('Sa'), C('Ça'), C('Pe'), C('Cu'), C('Ct'), C('Pz')].map((g) => h('span', {}, g)),
      gunler.map((d) => {
        const k = d.toDateString();
        const sinif = [d.getMonth() !== ay.getMonth() && 'baska', k === new Date().toDateString() && 'bugun', k === gunSecili && 'secili', dolu.has(k) && 'var'].filter(Boolean).join(' ');
        return h('button', { type: 'button', class: sinif, 'aria-pressed': String(k === gunSecili), 'aria-label': d.toLocaleDateString(globalThis.wcDil.yerel(), { day: 'numeric', month: 'long' }), onclick: () => { gunSecili = gunSecili === k ? null : k; ciz(); } }, String(d.getDate()));
      }));
    const suz = (g) => !gunSecili || (g.t && new Date(g.t).toDateString() === gunSecili);
    const acikGorev = WC.d.gorevler.filter((g) => !g.bitti && suz(g)).sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity));
    const biten = WC.d.gorevler.filter((g) => g.bitti && suz(g)).sort((a, b) => b.bitti - a.bitti).slice(0, 15);
    yaz(
      h('h2', {}, gunSecili ? new Date(gunSecili).toLocaleDateString(globalThis.wcDil.yerel(), { day: 'numeric', month: 'long', weekday: 'long' }) : C('Görevler')),
      metin,
      acikGorev.length ? acikGorev.map(gorevSatiri) : h('p', { class: 'soluk' }, gunSecili ? C('Bu güne görev yok.') : C('Açık görev yok.')),
      h('div', { style: 'display:flex;align-items:center;margin-top:18px' },
        h('h3', { style: 'margin:0;flex:1' }, ay.toLocaleDateString(globalThis.wcDil.yerel(), { month: 'long', year: 'numeric' })),
        WC.simge('sol', C('Önceki ay'), kaydir(-1)), WC.simge('sag', C('Sonraki ay'), kaydir(1))),
      takvim,
      biten.length ? [h('h3', {}, C('Tamamlananlar')), biten.map(gorevSatiri)] : null,
    );
  }

  // ---- Bu sohbet ----
  let ozet = { sohbet: null, metin: '' };
  let toplu = null; // { yazi, durdur }
  function sohbet(yaz) {
    const e = WC.etkin;
    if (!e) { yaz(h('h2', {}, C('Bu sohbet')), h('p', { class: 'soluk' }, C('Soldan bir sohbet açınca notların ve araçları burada görünür.'))); return; }
    if (WC.gizliMi(e.id)) { yaz(h('h2', {}, C('Kilitli sohbet')), h('p', { class: 'soluk' }, C('Şifreyi girince görünür.'))); return; }
    const k = WC.anahtar(e.id);
    const kart = WC.d.kartlar[k] || {};
    const kaydet = (v) => WC.dene(() => WC.depo('kartlar', 'alanBirlestir', { k, v }))();
    const not = h('textarea', { class: 'alan', placeholder: C('Bu kişi ya da grup için not'), value: kart.not || '', 'aria-label': C('Not'), onchange: (x) => kaydet({ not: x.target.value, ad: e.ad }) });
    const etiket = h('input', { class: 'alan', placeholder: C('Etiketler, virgülle ayır'), value: (kart.etiket || []).join(', '), 'aria-label': C('Etiketler'), onchange: (x) => kaydet({ etiket: x.target.value.split(',').map((s) => s.trim()).filter(Boolean), ad: e.ad }) });

    const ozetYeri = h('div', {}, ozet.sohbet === e.id && ozet.metin ? h('div', { class: 'sonuc' }, ozet.metin) : null);
    const kac = h('select', { class: 'alan', 'aria-label': C('Kaç mesaj') }, [50, 200, 1000].map((v) => h('option', { value: String(v) }, C('Son {0} mesaj', v))));
    const ozetle = WC.dene(async () => {
      ozetYeri.replaceChildren(h('p', { class: 'soluk' }, C('Mesajlar okunuyor')));
      try {
        // Uzun konuşma küçük modelin dikkatini dağıtır; özet en son 200 mesajla sınırlı.
        const l = await WC.kopru('mesajlar', { sohbet: e.id, sinir: Math.min(200, Number(kac.value)) }, 90000);
        const s = await WC.yapay.ozet(l, {
          ilerleme: (m) => ozetYeri.replaceChildren(h('p', { class: 'soluk' }, WC.yapay.ilerlemeMetni(m))),
          parca: (t) => ozetYeri.replaceChildren(h('div', { class: 'sonuc' }, t)),
        });
        ozet = { sohbet: e.id, metin: s };
        ozetYeri.replaceChildren(h('div', { class: 'sonuc' }, s));
      } catch (hata) { ozetYeri.replaceChildren(); if (!WC.vazgecildi(hata)) throw hata; }
    });
    const pdf = WC.dene(async () => {
      WC.tost(C('Mesajlar okunuyor'));
      const l = await WC.kopru('mesajlar', { sohbet: e.id, sinir: Number(kac.value) }, 180000);
      const TUR = { image: C('Fotoğraf'), video: C('Video'), sticker: C('Çıkartma'), location: C('Konum'), vcard: C('Kişi kartı'), poll_creation: C('Anket') };
      await WC.arka('belge', { veri: { ad: e.ad, mesajlar: l.map((m) => {
        const d = WC.d.dokumler[m.id]?.metin;
        const ses = m.tur === 'ptt' || m.tur === 'audio';
        return { t: m.t, kim: WC.kim(m), ses, metin: ses ? (d ? C('Sesli mesaj: {0}', d) : C('Sesli mesaj')) : m.metin || m.dosyaAdi || TUR[m.tur] || C('Mesaj') };
      }) } });
    });

    const topluYeri = h('div', {});
    const topluCiz = () => topluYeri.replaceChildren(...(toplu
      ? [h('p', { class: 'soluk' }, toplu.yazi, ' ', h('button', { type: 'button', class: 'bag', onclick: () => toplu.durdur.abort() }, C('Durdur')))]
      : [h('div', { class: 'dugmeler' }, WC.dugme(C('Son sesleri yazıya dök'), { onclick: WC.dene(topluDok) }, 'ses'))]));
    async function topluDok() {
      toplu = { yazi: C('Sesler aranıyor'), durdur: new AbortController() };
      topluCiz();
      let biten = 0;
      let atlanan = 0;
      try {
        const l = (await WC.kopru('mesajlar', { sohbet: e.id, sinir: Number(kac.value) }, 180000)).filter((m) => (m.tur === 'ptt' || m.tur === 'audio') && !WC.d.dokumler[m.id]);
        if (!l.length) { WC.tost(C('Dökülmemiş ses yok')); return; }
        for (const m of l) {
          if (toplu.durdur.signal.aborted) break;
          toplu.yazi = C('{0} / {1} dökülüyor', biten + atlanan + 1, l.length);
          topluCiz();
          try {
            await WC.sesiDok(m.id, { iptal: toplu.durdur.signal, ilerleme: (i) => { if (i.asama === 'indir') { toplu.yazi = WC.yapay.ilerlemeMetni(i); topluCiz(); } } });
            biten++;
          } catch (hata) { if (WC.vazgecildi(hata)) break; atlanan++; }
        }
        WC.tost(atlanan ? C('{0} ses yazıya döküldü, {1} tanesi alınamadı', biten, atlanan) : C('{0} ses yazıya döküldü', biten));
      } finally { toplu = null; topluCiz(); }
    }
    topluCiz();

    const dosyaYeri = h('div', {}, h('div', { class: 'dugmeler' }, WC.dugme(C('Dosyaları göster'), { onclick: WC.dene(async () => {
      dosyaYeri.replaceChildren(h('p', { class: 'soluk' }, C('Bakılıyor')));
      const l = (await WC.kopru('mesajlar', { sohbet: e.id, sinir: Number(kac.value) }, 180000)).filter((m) => m.tur === 'document').reverse();
      dosyaYeri.replaceChildren(...(l.length ? l.map((m) => h('div', { class: 'satir' },
        h('div', { class: 'ic' }, h('div', {}, m.dosyaAdi || C('Dosya')), h('span', { class: 'soluk kucuk' }, `${WC.kim(m)}, ${WC.zaman(m.t)}`)),
        WC.simge('git', C('Mesaja git'), () => ac({ sohbet: e.id, mesaj: m.id })),
        WC.simge('indir', C('İndir'), WC.dene(async () => {
          const d = await WC.kopru('medya', { id: m.id }, 180000);
          const u = URL.createObjectURL(d.blob);
          h('a', { href: u, download: d.ad || C('dosya') }).click();
          setTimeout(() => URL.revokeObjectURL(u), 30000);
        })))) : [h('p', { class: 'soluk' }, C('Bu aralıkta dosya yok.'))]));
    }) }, 'dosya')));

    const zMetin = h('textarea', { class: 'alan', placeholder: C('Sonra göndereceğin mesaj'), 'aria-label': C('Zamanlı mesaj') });
    const zT = h('input', { class: 'alan', type: 'datetime-local', 'aria-label': C('Ne zaman') });
    const bekleyen = WC.d.zamanli.filter((z) => z.hesap === WC.hesap && z.sohbet === e.id);
    const beklenen = WC.d.beklenen.find((b) => b.hesap === WC.hesap && b.sohbet === e.id);

    yaz(
      h('h2', {}, e.ad), not, etiket,
      h('div', { class: 'dugmeler' },
        beklenen ? WC.dugme(C('Hatırlatmayı kaldır'), { onclick: WC.dene(() => WC.depo('beklenen', 'cikar', beklenen.id)) }, 'zil') : WC.dugme(C('Cevap gelmezse hatırlat'), { onclick: () => WC.beklePenceresi(e.id, e.ad) }, 'zil'),
        WC.kilitliMi(e.id) ? WC.dugme(C('Kilidi kaldır'), { onclick: WC.dene(() => WC.sohbetKilidiKaldir(e.id)) }, 'kilitAcik') : WC.dugme(C('Kilitle'), { onclick: WC.dene(() => WC.sohbetKilitle(e.id, e.ad)) }, 'kilit')),
      beklenen ? h('p', { class: 'soluk kucuk' }, C('Cevap gelmezse {0} hatırlatılacak.', WC.zaman(beklenen.t))) : null,
      h('h3', {}, C('Mesajlarla')), kac,
      h('div', { class: 'dugmeler' }, WC.dugme(C('Özetle'), { onclick: ozetle }, 'oner'), WC.dugme(C('PDF yap'), { onclick: pdf }, 'yazdir')),
      ozetYeri, topluYeri, dosyaYeri,
      h('h3', {}, C('Sonra yaz')), zMetin, zT,
      h('p', { class: 'soluk kucuk' }, C('Saati gelince bildirim gelir, tıklayınca mesaj kutuya yazılmış olarak açılır. Göndermek sende.')),
      h('div', { class: 'dugmeler' }, WC.dugme(C('Zamanla'), { onclick: WC.dene(async () => {
        const t = new Date(zT.value).getTime();
        if (!zMetin.value.trim()) throw new Error(C('Mesaj boş'));
        if (!(t > Date.now())) throw new Error(C('İleri bir zaman seç'));
        await WC.depo('zamanli', 'ekle', { id: WC.kimlik(), hesap: WC.hesap, sohbet: e.id, sohbetAd: WC.kilitliMi(e.id) ? C('Kilitli sohbet') : e.ad, metin: zMetin.value.trim(), t });
      }) }, 'saat')),
      bekleyen.map((z) => h('div', { class: 'satir' }, h('div', { class: 'ic' }, h('div', {}, z.metin), h('span', { class: 'soluk kucuk' }, WC.zaman(z.t))), WC.simge('cop', C('Sil'), WC.dene(() => WC.depo('zamanli', 'cikar', z.id))))),
    );
  }

  // ---- Hızlı yanıtlar ----
  let duzenlenen = null;
  function yanitlar(yaz) {
    const y = WC.d.yanitlar.find((x) => x.id === duzenlenen);
    const kisa = h('input', { class: 'alan', placeholder: C('Kısayol, örneğin: adres'), value: y?.kisa || '', maxLength: 20, 'aria-label': C('Kısayol') });
    const metin = h('textarea', { class: 'alan', placeholder: C('Yazılacak metin'), value: y?.metin || '', 'aria-label': C('Metin') });
    const kaydet = WC.dene(async () => {
      const k = kisa.value.trim().replace(/^\//, '').replace(/[\s/]+/g, '-');
      if (!k || !metin.value.trim()) throw new Error(C('Kısayol ve metin gerekli'));
      if (WC.d.yanitlar.some((x) => x.kisa === k && x.id !== y?.id)) throw new Error(C('Bu kısayol zaten var'));
      const id = y?.id || WC.kimlik();
      duzenlenen = null;
      await WC.depo('yanitlar', 'ekle', { id, kisa: k, metin: metin.value.trim() });
    });
    yaz(
      h('h2', {}, C('Hızlı yanıtlar')),
      h('p', { class: 'soluk' }, C('Mesaj kutusuna / yazıp kısayolu seç.')),
      WC.d.yanitlar.map((x) => h('div', { class: 'satir' },
        h('div', { class: 'ic' }, h('b', {}, `/${x.kisa}`), h('div', {}, x.metin)),
        WC.simge('gonder', C('Kutuya yaz'), WC.dene(() => WC.kutuyaYaz(WC.doldur(x.metin)))),
        WC.simge('kalem', C('Düzenle'), () => { duzenlenen = x.id; ciz(); }),
        WC.simge('cop', C('Sil'), WC.dene(() => WC.depo('yanitlar', 'cikar', x.id))))),
      h('h3', {}, y ? C('Düzenle') : C('Yeni')), kisa, metin,
      h('p', { class: 'soluk kucuk' }, C('{ad} kişinin adını, {tarih} bugünü, {saat} şu anki saati yazar.')),
      h('div', { class: 'dugmeler' }, WC.dugme(C('Kaydet'), { class: 'd ana', onclick: kaydet }), y ? WC.dugme(C('Vazgeç'), { onclick: () => { duzenlenen = null; ciz(); } }) : null),
    );
  }

  // ---- Ara: mesajlar, ses dökümleri, notlar ----
  let aranan = '';
  function ara(yaz) {
    const q = h('input', { class: 'alan', type: 'search', placeholder: C('Mesaj, ses dökümü ya da not'), value: aranan, 'aria-label': C('Ara') });
    const yer = h('div', {});
    let no = 0;
    const { kucult } = WC;
    const calis = WC.dene(async () => {
      const n = ++no;
      aranan = q.value.trim();
      if (aranan.length < 2) { yer.replaceChildren(); return; }
      const k = kucult(aranan);
      const gorunur = (anahtar) => { const i = anahtar.indexOf('|'); return !(WC.d.kilitli[anahtar] && !(anahtar.slice(0, i) === WC.hesap && !WC.gizliMi(anahtar.slice(i + 1)))); };
      const bol = (anahtar) => { const i = anahtar.indexOf('|'); return { hesap: anahtar.slice(0, i), sohbet: anahtar.slice(i + 1) }; };
      const notlar = Object.entries(WC.d.kartlar).filter(([a, v]) => gorunur(a) && (kucult(v.not).includes(k) || (v.etiket || []).some((e) => kucult(e).includes(k))));
      const sesler = Object.entries(WC.d.dokumler).filter(([, v]) => v.sohbet && kucult(v.metin).includes(k) && gorunur(`${v.hesap}|${v.sohbet}`)).slice(-20).reverse();
      const satir = (baslik, alt, hedef) => h('button', { type: 'button', class: 'satir', onclick: () => ac(hedef) }, h('span', { class: 'ic' }, h('b', {}, baslik), h('div', { class: 'kucuk soluk' }, alt)));
      const bolum = (ad, l) => (l.length ? [h('h3', {}, ad), ...l] : []);
      const yerel = [
        ...bolum(C('Notlar'), notlar.map(([a, v]) => satir(v.ad || C('Sohbet'), [v.not, (v.etiket || []).join(', ')].filter(Boolean).join('\n'), bol(a)))),
        ...bolum(C('Ses dökümleri'), sesler.map(([id, v]) => satir(WC.zaman(v.t), v.metin.slice(0, 160), { hesap: v.hesap, sohbet: v.sohbet, mesaj: id }))),
      ];
      yer.replaceChildren(...yerel, h('p', { class: 'soluk' }, C('Mesajlarda aranıyor')));
      const m = WC.hazirMi ? (await WC.kopru('ara', { metin: aranan }).catch(() => [])).filter((x) => !WC.gizliMi(x.sohbet)) : [];
      if (n !== no) return;
      const mesaj = bolum(C('Mesajlar'), m.map((x) => satir(x.sohbetAd, `${WC.kim(x)}, ${WC.zaman(x.t)}: ${x.metin.slice(0, 140)}`, { sohbet: x.sohbet, mesaj: x.id })));
      yer.replaceChildren(...yerel, ...mesaj, ...(yerel.length || mesaj.length ? [] : [h('p', { class: 'soluk' }, C('Bir şey bulunamadı.'))]));
    });
    let z;
    q.addEventListener('input', () => { clearTimeout(z); z = setTimeout(calis, 300); });
    yaz(h('h2', {}, C('Ara')), q, yer);
    q.focus();
    if (aranan) calis();
  }

  // ---- Ayarlar ----
  function ayarlar(yaz) {
    const { DILLER, otomatik } = globalThis.wcDil;
    const a = WC.d.ayar;
    const koy = (k) => WC.dene((e) => WC.ayarla({ [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
    const kutu = (k, metin) => h('label', { class: 'ay' }, h('span', {}, metin), h('input', { type: 'checkbox', checked: k === 'kisayollar' ? a[k] !== false : !!a[k], onchange: koy(k) }));
    const alan = (k, metin, tur) => h('label', { class: 'ay' }, h('span', {}, metin), h('input', { class: 'alan', type: tur, value: a[k] ?? '', onchange: koy(k) }));
    const secim = (k, metin, l) => h('label', { class: 'ay' }, h('span', {}, metin), h('select', { class: 'alan', onchange: koy(k) }, l.map(([v, m]) => h('option', { value: String(v), selected: String(a[k] ?? '') === String(v) }, m))));
    const model = h('div', {}, h('p', { class: 'soluk' }, C('Bakılıyor')));
    const kilitliler = Object.entries(WC.d.kilitli).filter(([k]) => k.startsWith(`${WC.hesap}|`));
    yaz(
      h('h2', {}, C('Ayarlar')),
      h('h3', {}, C('Gizlilik')),
      kutu('gizlilik', C('Sohbetleri bulanık göster')),
      secim('kilitDakika', C('Kendiliğinden kilitle'), [[0, C('Kapalı')], [5, C('5 dakika sonra')], [15, C('15 dakika sonra')], [60, C('1 saat sonra')]]),
      h('div', { class: 'dugmeler' }, WC.dugme(WC.d.sifre ? C('Şifreyi değiştir') : C('Şifre belirle'), { onclick: WC.dene(WC.sifreBelirle) }, 'kilit')),
      kilitliler.length ? h('p', { class: 'soluk kucuk' }, C('Bu hesapta {0} kilitli sohbet var. Kaldırmak için sohbete sağ tıkla.', kilitliler.length)) : null,
      h('p', { class: 'soluk kucuk' }, C('Kilit, ekrana bakanlara karşı bir perdedir. Bilgisayarındaki WhatsApp verisini şifrelemez.')),
      h('h3', {}, C('Sessiz saatler')),
      kutu('sessizAcik', C('Bildirimleri ve sesi kapat')),
      alan('sessizBas', C('Başlangıç'), 'time'), alan('sessizSon', C('Bitiş'), 'time'),
      h('input', { class: 'alan', placeholder: C('Bildirimi gelsin: adlar, virgülle ayır'), value: (a.sessizIstisna || []).join(', '), 'aria-label': C('İstisnalar'), onchange: WC.dene((e) => WC.ayarla({ sessizIstisna: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })) }),
      h('h3', {}, C('Sabah özeti')),
      kutu('sabahOzeti', C('Görevleri ve bekleyenleri bildir')), alan('sabahSaati', C('Saat'), 'time'),
      h('h3', {}, C('Dil')),
      secim('dil', C('Arayüz dili'), [['', C('Otomatik ({0})', DILLER[otomatik()])], ...Object.entries(DILLER)]),
      secim('sesDili', C('Seslerin dili'), [['', C('Kendisi anlasın')], ['turkish', C('Türkçe')], ['english', C('İngilizce')], ['german', C('Almanca')], ['french', C('Fransızca')], ['spanish', C('İspanyolca')], ['arabic', C('Arapça')], ['russian', C('Rusça')]]),
      secim('ceviriDili', C('Çeviri dili'), ['İngilizce', 'Almanca', 'Fransızca', 'İspanyolca', 'Arapça', 'Rusça', 'Türkçe'].map((x) => [x, C(x)])),
      h('h3', {}, C('Yapay zekâ modelleri')), model,
      h('h3', {}, C('Klavye')),
      kutu('kisayollar', C('Kısayolları kullan')),
      h('p', { class: 'soluk kucuk' }, C('Alt+1 ile 9 arası hesaplar, Alt+B bugün, Alt+T görevler, Alt+S sohbet, Alt+Y yanıtlar, Alt+A ara, Alt+G gizlilik, Alt+L kilit.')),
    );
    const modelCiz = WC.dene(async () => {
      const d = await WC.yapay.durum().catch((hata) => { model.replaceChildren(h('p', { class: 'uyari' }, hata.message)); throw hata; });
      const satir = (ad, k, boyut) => h('div', { class: 'satir' }, h('div', { class: 'ic' }, ad, h('div', { class: 'soluk kucuk' }, d[k] ? C('Bu bilgisayarda, {0}', boyut) : C('İlk kullanımda iner, {0}', boyut))),
        d[k] ? WC.simge('cop', C('{0} modelini sil', ad), WC.dene(async () => { await WC.yapay.modelSil(k); await modelCiz(); })) : null);
      model.replaceChildren(satir(C('Sesi yazıya dökme'), 'dokum', d.kart ? '564 MB' : '77 MB'), d.kart ? satir(C('Metin araçları'), 'metin', C('3,1 GB')) : h('p', { class: 'soluk' }, C('Ekran kartı hızlandırması kapalı olduğu için metin araçları çalışmaz, ses dökümü küçük modelle çalışır.')));
    });
    modelCiz();
  }

  // ---- Çatı ----
  const CIZ = { bugun, gorevler, sohbet, yanitlar, ara, ayarlar };
  function ciz() {
    if (!acik) return;
    const n = ++cizim;
    el.querySelector('.sekmeler').replaceChildren(...SEKMELER().map(([k, ikon, ad]) => h('button', {
      type: 'button', role: 'tab', title: ad, 'aria-label': ad, 'aria-selected': String(k === acik), class: k === acik ? 'secili' : '', onclick: () => WC.panelAc(k),
    }, WC.ikon(ikon))));
    const y = govde.scrollTop;
    Promise.resolve(CIZ[acik]((...x) => { if (n === cizim) { govde.replaceChildren(...x.flat(3).filter(Boolean)); govde.scrollTop = y; } }))
      .catch((hata) => { if (n === cizim) WC.tost(hata.message); });
  }
  // Kullanıcı bir alana yazarken depo değişikliği yüzünden yeniden çizme; yazdığı silinir.
  const tazele = (...hangi) => { if (hangi.includes(acik) && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.getRootNode().activeElement?.tagName || '') ) ciz(); };

  WC.panelAc = (ad) => {
    if (acik !== ad) govde.scrollTop = 0;
    acik = ad;
    el.style.display = '';
    kok.setAttribute('data-wc-panel', '');
    ciz();
    WC.cubukCiz();
  };
  WC.panelKapat = () => { acik = null; el.style.display = 'none'; kok.removeAttribute('data-wc-panel'); WC.cubukCiz(); };
  let sonAcik = 'bugun';
  WC.komut.panel = async (ad) => {
    if (acik && (!ad || ad === acik)) { sonAcik = acik; WC.panelKapat(); } else WC.panelAc(ad || sonAcik);
  };

  WC.kur(() => {
    govde = h('div', { class: 'govde' });
    el = h('aside', { class: 'panel', 'aria-label': C('Araçlar'), style: 'display:none' }, h('div', { class: 'sekmeler', role: 'tablist' }), govde);
    WC.kok.append(el);
    WC.izle('gorevler', () => { if (acik === 'gorevler') { const yazdi = el.getRootNode().activeElement?.getAttribute('aria-label') === C('Yeni görev'); ciz(); if (yazdi) govde.querySelector(`[aria-label="${C('Yeni görev')}"]`)?.focus(); } else tazele('bugun'); });
    WC.izle('kartlar', () => tazele('bugun'));
    WC.izle('yanitlar', () => { if (acik === 'yanitlar') ciz(); });
    for (const ad of ['zamanli', 'beklenen', 'kilitli']) WC.izle(ad, () => { if (acik === 'sohbet') ciz(); });
    WC.izle('sifre', () => tazele('ayarlar'));
    WC.izle('dil', () => { el.setAttribute('aria-label', C('Araçlar')); if (acik) ciz(); });
    WC.olay('etkin', () => { if (acik === 'sohbet') ciz(); });
    WC.olay('sohbetler', () => tazele('bugun'));
    WC.olay('hazir', () => { if (acik) ciz(); });
  });
})();
