// Model dosyalarını parça parça indirip saklar. Bağlantı koparsa inen parçalar kalır, eksikler tamamlanır.
// Kitaplığa hem "fetch" hem "önbellek" olarak verilir; böylece diskte ikinci bir tam kopya oluşmaz.
const DEPO = 'wc-model';
const PARCA = 16 * 1024 * 1024;
const ES_ZAMANLI = 4;
const DENEME = 8;

const buyukMu = (url) => /\/onnx\/[^/]+\.onnx(_data(_\d+)?)?$/.test(url);
const bilgiAdresi = (url) => `${url}?wc-bilgi`;
const parcaAdresi = (url, i) => `${url}?wc-parca=${i}`;
const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });

export function indiriciKur({ getir = (...a) => fetch(...a), parcaBoyu = PARCA, bekleme = 1000, ilerleme = () => {} } = {}) {
  const ac = () => caches.open(DEPO);

  async function dene(is) {
    for (let i = 0; ; i++) {
      try { return await is(); } catch (h) {
        if (h.kalici || i >= DENEME - 1) throw h;
        await bekle(Math.min(bekleme * 2 ** i, bekleme * 20));
      }
    }
  }
  function hataVer(r) {
    const h = new Error(`Model sunucusu hata verdi. [${r.status}]`);
    h.kalici = r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429;
    throw h;
  }
  const bilgiOku = async (c, url) => (await c.match(bilgiAdresi(url)))?.json();

  // Parçaları sırayla okuyan yanıt; bellekte aynı anda tek parça durur.
  function birlestir(c, url, { boyut, parca }) {
    const adet = Math.ceil(boyut / parca);
    let i = 0;
    return new Response(new ReadableStream({
      async pull(d) {
        if (i >= adet) { d.close(); return; }
        const p = await c.match(parcaAdresi(url, i++));
        if (!p) { d.error(new Error('Model dosyasının bir parçası eksik')); return; }
        d.enqueue(new Uint8Array(await p.arrayBuffer()));
      },
    }, { highWaterMark: 0 }), { status: 200, headers: { 'content-length': String(boyut), 'content-type': 'application/octet-stream' } });
  }

  async function parcaliIndir(url) {
    const c = await ac();
    const uzak = await dene(async () => {
      const r = await getir(url, { headers: { Range: 'bytes=0-0' }, cache: 'no-store' });
      if (r.status === 404) return null;
      if (r.status !== 206) hataVer(r);
      await r.arrayBuffer();
      return { boyut: Number(r.headers.get('content-range')?.split('/')[1]), etag: r.headers.get('etag') };
    });
    if (!uzak) return new Response(null, { status: 404 });
    if (!uzak.boyut) throw new Error('Model dosyasının boyutu öğrenilemedi');

    let bilgi = await bilgiOku(c, url);
    if (!bilgi || bilgi.boyut !== uzak.boyut || bilgi.parca !== parcaBoyu) {
      await sil(c, url);
      bilgi = { boyut: uzak.boyut, parca: parcaBoyu, tamam: false };
      await c.put(bilgiAdresi(url), Response.json(bilgi));
    }
    const adet = Math.ceil(bilgi.boyut / parcaBoyu);
    const uzunluk = (i) => Math.min(parcaBoyu, bilgi.boyut - i * parcaBoyu);
    const inen = new Set((await c.keys()).map((r) => r.url));
    const eksik = [];
    let tamam = 0;
    for (let i = 0; i < adet; i++) { if (inen.has(parcaAdresi(url, i))) tamam += uzunluk(i); else eksik.push(i); }
    ilerleme(url, tamam, bilgi.boyut);

    let hata = null;
    await Promise.all(Array.from({ length: ES_ZAMANLI }, async () => {
      while (eksik.length && !hata) {
        const i = eksik.shift();
        try {
          await dene(async () => {
            const bas = i * parcaBoyu;
            const r = await getir(url, { headers: { Range: `bytes=${bas}-${bas + uzunluk(i) - 1}` }, cache: 'no-store' });
            if (r.status !== 206) hataVer(r);
            const v = await r.arrayBuffer();
            if (v.byteLength !== uzunluk(i)) throw new Error('Parça yarım kaldı');
            await c.put(parcaAdresi(url, i), new Response(v));
          });
          tamam += uzunluk(i);
          ilerleme(url, tamam, bilgi.boyut);
        } catch (h) { hata ??= h; }
      }
    }));
    if (hata) throw new Error(`İndirme yarıda kaldı. Tekrar denersen kaldığı yerden sürer. [${hata.message.replace(/[[\]]/g, '')}]`);
    bilgi.tamam = true;
    await c.put(bilgiAdresi(url), Response.json(bilgi));
    return birlestir(c, url, bilgi);
  }

  async function sil(c, url) {
    for (const r of await c.keys()) if (r.url.startsWith(`${url}?wc-`)) await c.delete(r);
  }

  return {
    fetch: (url, secenek = {}) => {
      const u = String(url);
      const aralikli = new Headers(secenek.headers).has('Range');
      return buyukMu(u) && !aralikli ? parcaliIndir(u) : dene(() => getir(u, secenek));
    },
    onbellek: {
      async match(istek) {
        const u = typeof istek === 'string' ? istek : istek.url;
        if (!/^https?:/.test(u)) return undefined;
        const c = await ac();
        if (!buyukMu(u)) return c.match(u);
        const b = await bilgiOku(c, u);
        return b?.tamam ? birlestir(c, u, b) : undefined;
      },
      async put(istek, yanit) {
        const u = typeof istek === 'string' ? istek : istek.url;
        if (buyukMu(u) || !/^https?:/.test(u)) { await yanit.body?.cancel(); return; } // parçalar zaten saklı
        await (await ac()).put(u, yanit);
      },
    },
    // Bu modelin ağırlıklarından en az biri tam ve hiçbiri yarım değilse indirilmiş sayılır.
    async indirildiMi(model) {
      const c = await ac();
      const l = (await c.keys()).filter((r) => r.url.includes(`/${model}/`) && r.url.endsWith('?wc-bilgi'));
      if (!l.length) return false;
      const b = await Promise.all(l.map(async (r) => (await c.match(r)).json()));
      return b.every((x) => x.tamam);
    },
    async modelSil(model) {
      const c = await ac();
      for (const r of await c.keys()) if (r.url.includes(`/${model}/`)) await c.delete(r);
    },
  };
}
