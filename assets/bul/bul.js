// Fotoğraftan saat bulma. Fotoğraf telefondan çıkmaz: model (goz.onnx, MobileNetV2) tarayıcıda çalışır.
// Dizin (dizin.json + dizin.bin) .github/scripts/bul.mjs ile üretilir.
const BOY = 1280;
ort.env.wasm.wasmPaths = '/assets/bul/';
ort.env.wasm.numThreads = 1;
let model;
const modelAl = () => model ||= ort.InferenceSession.create('/assets/bul/goz.onnx', { executionProviders: ['wasm'] });

function tuval(n) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [c, x]; }

// (cx, cy) merkezli, genişliğin s katı kenarlı kareyi alır; büyük fotoğrafı iki adımda küçültür
function kare(img, cx, cy, s) {
  const w = img.naturalWidth, h = img.naturalHeight, k = s * w, [c, x] = tuval(640);
  x.fillStyle = '#ccc'; x.fillRect(0, 0, 640, 640);
  const o = 640 / k; x.drawImage(img, 320 - cx * w * o, 320 - cy * h * o, w * o, h * o);
  return c;
}
async function vektor(c, olcek = 1, aci = 0) {
  const [a, x] = tuval(224);
  x.fillStyle = '#ccc'; x.fillRect(0, 0, 224, 224);
  x.translate(112, 112); x.rotate(aci * Math.PI / 180); const n = 224 / olcek; x.drawImage(c, -n / 2, -n / 2, n, n);
  const d = x.getImageData(0, 0, 224, 224).data, t = new Float32Array(3 * 224 * 224), O = [.485, .456, .406], S = [.229, .224, .225];
  for (let i = 0; i < 224 * 224; i++) for (let j = 0; j < 3; j++) t[j * 224 * 224 + i] = (d[i * 4 + j] / 255 - O[j]) / S[j];
  const v = Object.values(await (await modelAl()).run({ input: new ort.Tensor('float32', t, [1, 3, 224, 224]) }))[0].data;
  const b = Math.hypot(...v); return v.map((e) => e / b);
}
const resim = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Fotoğraf açılamadı')); i.src = src; });

// Her saatin puanı: her görünüş için en iyi eşleşme, sonra görünüşlerin ortalaması
async function ara(c, D, ilerle = () => {}) {
  const N = D.saat.length, G = D.gorunus, en = new Float32Array(N * G).fill(-1); let n = 0;
  for (const s of [1, .75, .55]) for (const a of [0, -15, 15]) {
    const q = await vektor(c, s, a);
    for (let i = 0; i < N * G; i++) { let t = 0; for (let j = 0, o = i * BOY; j < BOY; j++) t += q[j] * D.bin[o + j]; t /= D.boy[i]; if (t > en[i]) en[i] = t; }
    ilerle(++n / 9); await new Promise((r) => setTimeout(r));
  }
  return D.saat.map((id, i) => { let t = 0; for (let g = 0; g < G; g++) t += en[i * G + g]; return [id, t / G]; }).sort((a, b) => b[1] - a[1]);
}
async function dizinAl() {
  const [j, b] = await Promise.all(['json', 'bin'].map(async (u) => { const r = await fetch('/assets/bul/dizin.' + u); if (!r.ok) throw new Error('Dizin yüklenemedi'); return u === 'json' ? r.json() : r.arrayBuffer(); }));
  const bin = new Int8Array(b), boy = []; for (let i = 0; i < bin.length / BOY; i++) boy.push(Math.hypot(...bin.subarray(i * BOY, (i + 1) * BOY)));
  return { ...j, bin, boy };
}
