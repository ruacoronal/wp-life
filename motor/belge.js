// Sohbet dökümünü yazdırılabilir sayfa olarak gösterir. Veri yalnız oturum belleğinden okunur, diske yazılmaz.
(async () => {
  'use strict';
  const { wcDil } = globalThis;
  const { c: C } = wcDil;
  wcDil.sec((await chrome.storage.local.get('ayar')).ayar?.dil);
  document.documentElement.lang = wcDil.dil;
  document.title = C('Sohbet dökümü');
  const anahtar = `belge:${location.hash.slice(1)}`;
  const veri = (await chrome.storage.session.get(anahtar))[anahtar];
  const govde = document.getElementById('govde');
  const h = (e, metin, sinif) => { const x = document.createElement(e); x.textContent = metin; if (sinif) x.className = sinif; return x; };
  if (!veri) { govde.append(h('p', C('Bu dökümün süresi dolmuş. WhatsApp sekmesinden yeniden oluştur.'))); return; }

  const tarih = (t) => new Date(t).toLocaleDateString(wcDil.yerel(), { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
  document.title = C('{0} sohbet dökümü', veri.ad);
  govde.append(h('h1', veri.ad), h('div', C('{0} mesaj, döküm tarihi {1}', veri.mesajlar.length, tarih(Date.now())), 'soluk'));
  const yazdir = h('button', C('PDF olarak kaydet'));
  yazdir.onclick = () => window.print();
  govde.append(yazdir);

  let gun = '';
  for (const m of veri.mesajlar) {
    const g = tarih(m.t);
    if (g !== gun) { gun = g; govde.append(h('h2', g)); }
    const s = document.createElement('div');
    s.className = 'm';
    s.append(h('span', new Date(m.t).toLocaleTimeString(wcDil.yerel(), { hour: '2-digit', minute: '2-digit' }), 'soluk'), h('span', m.kim), h('span', m.metin, m.ses ? 'ses' : ''));
    govde.append(s);
  }
})();
