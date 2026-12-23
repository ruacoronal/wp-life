// Yerel yapay zekâ (görünmez sayfa). Ses ve metin buradan dışarı çıkmaz; ağdan yalnız model dosyaları iner.
import { indiriciKur } from './indirme.js';

const DOKUM = { gpu: 'onnx-community/whisper-large-v3-turbo', cpu: 'onnx-community/whisper-base' };
const METIN = 'onnx-community/gemma-4-E2B-it-ONNX';
const BOSTA = 10 * 60e3;

let bildir = () => {}; // Çalışan işin ilerleme alıcısı
const dosyalar = new Map();
const indirici = indiriciKur({
  ilerleme(url, inen, toplam) {
    dosyalar.set(url, { inen, toplam });
    let i = 0;
    let t = 0;
    for (const d of dosyalar.values()) { i += d.inen; t += d.toplam; }
    bildir({ tur: 'ilerleme', asama: i < t ? 'indir' : 'yukle', inen: i, toplam: t });
  },
});

let kitaplik = null;
const kitaplikAl = () => (kitaplik ??= (async () => {
  const k = await import('../kitaplik/transformers.min.js');
  const yol = (u) => chrome.runtime.getURL(`kitaplik/ort-wasm-simd-threaded.asyncify.${u}`);
  k.env.backends.onnx.wasm.wasmPaths = { mjs: yol('mjs'), wasm: yol('wasm') };
  k.env.useWasmCache = false; // blob: ile yükleme eklenti güvenlik ilkesine takılır
  k.env.allowLocalModels = false;
  k.env.useBrowserCache = false;
  k.env.useCustomCache = true;
  k.env.customCache = indirici.onbellek;
  k.env.fetch = indirici.fetch;
  return k;
})().catch((h) => { kitaplik = null; throw h; }));

let kart = null;
const kartBak = () => (kart ??= (async () => {
  const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  return { var: !!a, f16: !!a?.features.has('shader-f16') };
})());

// ---- Modeller: istenince yüklenir, on dakika kullanılmazsa bellekten atılır ----
const yuklu = {};
const zamanlayici = {};
async function model(ad, yukle) {
  clearTimeout(zamanlayici[ad]);
  if (!yuklu[ad]) { dosyalar.clear(); yuklu[ad] = await yukle(); }
  return yuklu[ad];
}
const bosaltmaKur = (ad) => {
  clearTimeout(zamanlayici[ad]);
  zamanlayici[ad] = setTimeout(() => bosalt(ad), BOSTA);
};
async function bosalt(ad) {
  const m = yuklu[ad];
  delete yuklu[ad];
  await (m?.dispose?.() ?? m?.model?.dispose?.());
}
const dokumModeli = () => model('dokum', async () => {
  const k = await kitaplikAl();
  const g = await kartBak();
  return g.var
    ? k.pipeline('automatic-speech-recognition', DOKUM.gpu, { device: 'webgpu', dtype: g.f16 ? 'q4f16' : 'q4' })
    : k.pipeline('automatic-speech-recognition', DOKUM.cpu, { device: 'wasm', dtype: 'q8' });
});
const metinModeli = () => model('metin', async () => {
  const k = await kitaplikAl();
  const g = await kartBak();
  if (!g.var) throw new Error('Metin araçları ekran kartı hızlandırması ister, bu bilgisayarda kapalı görünüyor.');
  const tokenizer = await k.AutoTokenizer.from_pretrained(METIN);
  const m = await k.Gemma4ForCausalLM.from_pretrained(METIN, { device: 'webgpu', dtype: g.f16 ? 'q4f16' : 'q4' });
  return { tokenizer, model: m };
});

// Whisper'ın sessizlikte uydurduğu, eğitim verisinden kalma altyazı imzaları
const UYDURMA = /^\s*(altyaz[ıi]\s*[:.]?\s*m\.?\s*k\.?|izlediğiniz için teşekkür(ler| ederim| ederiz)?|abone olmayı unutmayın|thanks for watching)[\s.!]*$/i;
export const dokumTemizle = (m) => {
  const t = m.replace(/\s+/g, ' ').trim().replace(/\s*altyaz[ıi]\s+m\.?\s*k\.?\s*$/i, '').trim();
  return UYDURMA.test(t) ? '' : t;
};

let durdurucu = null;
const ISLER = {
  async durum() {
    const g = await kartBak();
    return { kart: g.var, dokum: await indirici.indirildiMi(g.var ? DOKUM.gpu : DOKUM.cpu), metin: await indirici.indirildiMi(METIN) };
  },
  async dokum({ dil }, ses) {
    const i16 = new Int16Array(ses.buffer, ses.byteOffset, ses.byteLength >> 1);
    const f = new Float32Array(i16.length);
    let tepe = 0;
    for (let i = 0; i < f.length; i++) { f[i] = i16[i] / 32768; tepe = Math.max(tepe, Math.abs(f[i])); }
    if (f.length < 1600 || tepe < 0.003) return '';
    const p = await dokumModeli();
    const k = await kitaplikAl();
    bildir({ tur: 'ilerleme', asama: 'calis' });
    let ara = '';
    const uzun = f.length > 30 * 16000;
    const r = await p(f, {
      language: dil || null, task: 'transcribe', ...(uzun ? { chunk_length_s: 30, stride_length_s: 5 } : {}),
      streamer: new k.WhisperTextStreamer(p.tokenizer, { skip_prompt: true, callback_function: (t) => { ara += t; bildir({ tur: 'parca', metin: ara }); } }),
    });
    bosaltmaKur('dokum');
    return dokumTemizle(r.text);
  },
  async uret({ sistem, metin, enFazla = 512 }) {
    const { tokenizer, model: m } = await metinModeli();
    const k = await kitaplikAl();
    bildir({ tur: 'ilerleme', asama: 'calis' });
    const girdi = tokenizer.apply_chat_template([{ role: 'system', content: sistem }, { role: 'user', content: metin }],
      { add_generation_prompt: true, enable_thinking: false, return_dict: true });
    durdurucu = new k.InterruptableStoppingCriteria();
    let ara = '';
    const cikti = await m.generate({
      ...girdi, max_new_tokens: enFazla, do_sample: false, stopping_criteria: durdurucu,
      streamer: new k.TextStreamer(tokenizer, { skip_prompt: true, skip_special_tokens: true, callback_function: (t) => { ara += t; bildir({ tur: 'parca', metin: ara }); } }),
    });
    bosaltmaKur('metin');
    const n = girdi.input_ids.dims.at(-1);
    return tokenizer.batch_decode(cikti.slice(null, [n, null]), { skip_special_tokens: true })[0].trim();
  },
  async modelSil({ ad }) {
    if (yuklu[ad]) await bosalt(ad);
    for (const m of ad === 'metin' ? [METIN] : Object.values(DOKUM)) await indirici.modelSil(m);
    return true;
  },
};

// ---- Bağlantılar: ağır işler tek sırada, "durum" beklemeden ----
let sira = Promise.resolve();
const coz = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'motor' || port.sender?.id !== chrome.runtime.id) return;
  let acik = true;
  let calisan = false;
  const parcalar = [];
  const yolla = (m) => { if (acik) port.postMessage(m); };
  port.onDisconnect.addListener(() => { acik = false; if (calisan) durdurucu?.interrupt(); });
  port.onMessage.addListener((m) => {
    if (m.is === 'ses') { parcalar.push(coz(m.veri)); return; }
    if (!Object.hasOwn(ISLER, m.is)) { yolla({ tur: 'hata', hata: `Bilinmeyen iş: ${m.is}` }); return; }
    const calis = async () => {
      if (!acik) return;
      calisan = true;
      if (m.is !== 'durum') bildir = yolla;
      try {
        let ses;
        if (parcalar.length) {
          ses = new Uint8Array(parcalar.reduce((t, p) => t + p.length, 0));
          let y = 0;
          for (const p of parcalar) { ses.set(p, y); y += p.length; }
        }
        yolla({ tur: 'son', sonuc: await ISLER[m.is](m, ses) });
      } catch (h) {
        console.error(h);
        // Ekran kartı bağlantısı koptuysa eldeki model ölüdür; bir sonraki deneme baştan yüklesin.
        const ad = { dokum: 'dokum', uret: 'metin' }[m.is];
        if (ad) await bosalt(ad).catch(() => {});
        yolla({ tur: 'hata', hata: h?.message || String(h) });
      } finally { calisan = false; }
    };
    if (m.is === 'durum') calis(); else sira = sira.then(calis);
  });
});
