// Sohbet dökümünü yazdırılabilir sayfa olarak gösterir. Veri yalnız oturum belleğinden okunur, diske yazılmaz.
(async () => {
  'use strict';
  const anahtar = `belge:${location.hash.slice(1)}`;
  const veri = (await chrome.storage.session.get(anahtar))[anahtar];
  const govde = document.getElementById('govde');
  const h = (e, metin, sinif) => { const x = document.createElement(e); x.textContent = metin; if (sinif) x.className = sinif; return x; };
  if (!veri) { govde.append(h('p', 'Bu dökümün süresi dolmuş. WhatsApp sekmesinden yeniden oluştur.')); return; }

  const tarih = (t) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
  document.title = `${veri.ad} sohbet dökümü`;
  govde.append(h('h1', veri.ad), h('div', `${veri.mesajlar.length} mesaj, döküm tarihi ${tarih(Date.now())}`, 'soluk'));
  const yazdir = h('button', 'PDF olarak kaydet');
  yazdir.onclick = () => window.print();
  govde.append(yazdir);

  let gun = '';
  for (const m of veri.mesajlar) {
    const g = tarih(m.t);
    if (g !== gun) { gun = g; govde.append(h('h2', g)); }
    const s = document.createElement('div');
    s.className = 'm';
    s.append(h('span', new Date(m.t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), 'soluk'), h('span', m.kim), h('span', m.metin, m.ses ? 'ses' : ''));
    govde.append(s);
  }
})();
