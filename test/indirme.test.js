// Parçalı indirme: kopan bağlantı, devam etme, 404, önbellek. Sahte sunucuyla, node içinde.
const { pathToFileURL } = require('url'); const path = require('path');
const { bak, kotu } = require('./yardim');
const depolar = new Map();
globalThis.caches = { open: async (ad) => {
  if (!depolar.has(ad)) depolar.set(ad, new Map());
  const m = depolar.get(ad); const u = (r) => (typeof r === 'string' ? r : r.url);
  return { match: async (r) => m.get(u(r))?.clone(), put: async (r, y) => { m.set(u(r), new Response(await y.arrayBuffer(), { headers: y.headers })); }, keys: async () => [...m.keys()].map((url) => ({ url })), delete: async (r) => m.delete(u(r)) };
} };
(async () => {
  const { indiriciKur } = await import(pathToFileURL(path.join(__dirname, '..', 'motor', 'indirme.js')));
  const veri = Uint8Array.from({ length: 1050 }, (_, i) => (i * 7) % 256);
  const url = 'https://h.co/a/b/resolve/main/onnx/model_q4.onnx_data';
  let istek = 0; let mod = 'saglam';
  const getir = async (u, s) => {
    istek++;
    if (u.includes('yok')) return new Response(null, { status: 404 });
    const [a, b] = new Headers(s.headers).get('Range').match(/\d+/g).map(Number);
    if (b > 0) {
      if (mod === 'olu' && a >= 500) throw new TypeError('ağ koptu');
      if (mod === 'titrek' && istek % 3 === 0) throw new TypeError('ağ koptu');
      if (mod === 'titrek' && istek % 5 === 0) return new Response(veri.slice(a, b - 3), { status: 206 });
    }
    return new Response(veri.slice(a, b + 1), { status: 206, headers: { 'content-range': `bytes ${a}-${b}/${veri.length}` } });
  };
  const ilerle = [];
  const kur = () => indiriciKur({ getir, parcaBoyu: 100, bekleme: 1, ilerleme: (u, i, t) => ilerle.push([i, t]) });
  const esit = async (r) => Buffer.compare(Buffer.from(await r.arrayBuffer()), Buffer.from(veri)) === 0;
  const d = kur();
  mod = 'olu';
  bak('ağ ölünce anlaşılır hata', await d.fetch(url).then(() => false, (h) => /kaldığı yerden/.test(h.message)));
  bak('yarım model indirilmiş sayılmıyor', !(await d.indirildiMi('a/b')) && (await d.onbellek.match(url)) === undefined);
  mod = 'saglam'; istek = 0;
  bak('devam edince dosya birebir', await esit(await kur().fetch(url)));
  bak('yalnız eksik parçalar indi', istek < 12, `istek ${istek}`);
  bak('ilerleme toplamda bitiyor', ilerle.at(-1)[0] === 1050 && ilerle.at(-1)[1] === 1050);
  istek = 0;
  bak('önbellekten birebir ve ağsız', await esit(await d.onbellek.match(url)) && istek === 0);
  bak('indirildi görünüyor', await d.indirildiMi('a/b'));
  await d.modelSil('a/b');
  bak('silinince yok', !(await d.indirildiMi('a/b')));
  mod = 'titrek';
  bak('titrek ağda birebir', await esit(await kur().fetch(url)));
  bak('404 geçiyor', (await d.fetch('https://h.co/yok/onnx/x.onnx')).status === 404);
  console.log(kotu() ? `${kotu()} KALDI` : 'HEPSİ GEÇTİ'); process.exit(kotu() ? 1 : 0);
})();
