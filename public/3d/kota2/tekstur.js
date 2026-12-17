// Tekstur prosedural (canvas) untuk fasad gedung, jalan, trotoar, daun.
import * as THREE from 'three';

const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export const R = rnd;
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true, rep = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; return t;
}
function noise(g, w, h, a, n = 9000) { for (let i = 0; i < n; i++) { const v = rnd() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${a * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }

// Satu ubin = 8 panel x 8 lantai. kind: kaca | beton | hunian | toko
export function fasad(kind) {
  const P = 8, F = 8, pw = 64, fh = 64, W = P * pw, H = F * fh;
  const [c, g] = cv(W, H), [cr, gr] = cv(W, H), [ce, ge] = cv(W, H), [cm, gm] = cv(W, H);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  if (kind === 'kaca') {
    const hue = 195 + rnd() * 20;
    for (let f = 0; f < F; f++) for (let p = 0; p < P; p++) {
      const x = p * pw, y = f * fh, l = 18 + rnd() * 10;
      const gr2 = g.createLinearGradient(x, y, x + pw, y + fh); gr2.addColorStop(0, `hsl(${hue},28%,${l + 8}%)`); gr2.addColorStop(1, `hsl(${hue},32%,${l}%)`);
      g.fillStyle = gr2; g.fillRect(x, y, pw, fh);
      g.fillStyle = `hsl(${hue},12%,30%)`; g.fillRect(x, y + fh - 12, pw, 12); // spandrel
      gr.fillStyle = '#202020'; gr.fillRect(x, y, pw, fh); gr.fillStyle = '#9a9a9a'; gr.fillRect(x, y + fh - 12, pw, 12);
      gm.fillStyle = '#e6e6e6'; gm.fillRect(x, y, pw, fh); gm.fillStyle = '#404040'; gm.fillRect(x, y + fh - 12, pw, 12);
      if (rnd() < .45) { const k = 50 + rnd() * 30; ge.fillStyle = `hsl(${38 + rnd() * 14},70%,${k}%)`; ge.fillRect(x + 3, y + 3, pw - 6, fh - 17); }
      if (rnd() < .3) { g.fillStyle = 'rgba(230,240,255,.08)'; g.fillRect(x + 3, y + 3, pw - 6, fh - 17); } // tirai
    }
    // mullion
    g.fillStyle = '#c9ced6'; gr.fillStyle = '#8a8a8a'; gm.fillStyle = '#ffffff';
    for (let p = 0; p <= P; p++) { [g, gr, gm].forEach(k => k.fillRect(p * pw - 2, 0, 4, H)); }
    for (let f = 0; f <= F; f++) { [g, gr, gm].forEach(k => k.fillRect(0, f * fh - 2, W, 3)); }
  } else if (kind === 'beton' || kind === 'hunian') {
    const base = kind === 'beton' ? [222, 216, 204] : [rnd() < .5 ? 236 : 214, 226, 208 + rnd() * 20 | 0];
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, W, H); noise(g, W, H, .07, 14000);
    gr.fillStyle = '#d0d0d0'; gr.fillRect(0, 0, W, H); gm.fillStyle = '#000'; gm.fillRect(0, 0, W, H);
    for (let f = 0; f < F; f++) for (let p = 0; p < P; p++) {
      const x = p * pw, y = f * fh;
      const ww = kind === 'beton' ? pw - 18 : pw - 26, wh = kind === 'beton' ? fh - 24 : fh - 28, ox = x + (pw - ww) / 2, oy = y + 10;
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(ox - 3, oy - 3, ww + 6, wh + 7); // kusen bayangan
      const l = 14 + rnd() * 14; g.fillStyle = `hsl(210,18%,${l}%)`; g.fillRect(ox, oy, ww, wh);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(ox, oy, ww, wh * .35);
      g.fillStyle = '#e9e6df'; g.fillRect(ox + ww / 2 - 1, oy, 2, wh); g.fillRect(ox - 2, oy + wh, ww + 4, 3);
      gr.fillStyle = '#1a1a1a'; gr.fillRect(ox, oy, ww, wh); gm.fillStyle = '#b0b0b0'; gm.fillRect(ox, oy, ww, wh);
      if (rnd() < .5) { ge.fillStyle = `hsl(${34 + rnd() * 16},75%,${45 + rnd() * 25}%)`; ge.fillRect(ox, oy, ww, wh); }
      if (kind === 'hunian') { // balkon + AC
        g.fillStyle = 'rgba(60,60,60,.55)'; g.fillRect(x + 6, y + fh - 14, pw - 12, 3);
        for (let k = 0; k < 6; k++) g.fillRect(x + 8 + k * ((pw - 16) / 5), y + fh - 14, 1.5, 10);
        if (rnd() < .4) { g.fillStyle = '#f2f2f2'; g.fillRect(x + pw - 18, y + fh - 26, 12, 9); g.fillStyle = '#999'; g.fillRect(x + pw - 16, y + fh - 24, 8, 1); }
      }
    }
    // noda hujan
    for (let i = 0; i < 40; i++) { const x = rnd() * W, y = rnd() * H, gg = g.createLinearGradient(0, y, 0, y + 60); gg.addColorStop(0, 'rgba(70,60,50,.10)'); gg.addColorStop(1, 'rgba(70,60,50,0)'); g.fillStyle = gg; g.fillRect(x, y, 3 + rnd() * 6, 60); }
  } else { // toko (lantai dasar)
    g.fillStyle = '#3b3f46'; g.fillRect(0, 0, W, H); gr.fillStyle = '#909090'; gr.fillRect(0, 0, W, H); gm.fillStyle = '#000'; gm.fillRect(0, 0, W, H);
    const sign = ['#c0392b', '#1f6fb2', '#f0b429', '#2e8b57', '#ffffff', '#7b3fa0', '#e67e22'];
    for (let f = 0; f < F; f++) for (let p = 0; p < P; p += 2) {
      const x = p * pw, y = f * fh, w = pw * 2;
      g.fillStyle = sign[rnd() * sign.length | 0]; g.fillRect(x + 2, y + 2, w - 4, 14);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + 14, y + 6, w * .5, 5);
      ge.fillStyle = 'rgba(255,240,210,.9)'; ge.fillRect(x + 2, y + 2, w - 4, 14);
      const gl = g.createLinearGradient(0, y + 18, 0, y + fh); gl.addColorStop(0, '#6d7f8c'); gl.addColorStop(1, '#2a3238'); g.fillStyle = gl; g.fillRect(x + 4, y + 18, w - 8, fh - 20);
      g.fillStyle = 'rgba(255,230,190,.35)'; for (let k = 0; k < 4; k++) g.fillRect(x + 10 + rnd() * (w - 30), y + 34 + rnd() * 16, 8 + rnd() * 10, 12);
      gr.fillStyle = '#151515'; gr.fillRect(x + 4, y + 18, w - 8, fh - 20); gm.fillStyle = '#a0a0a0'; gm.fillRect(x + 4, y + 18, w - 8, fh - 20);
      ge.fillStyle = `rgba(255,${200 + rnd() * 40 | 0},150,.8)`; ge.fillRect(x + 4, y + 18, w - 8, fh - 20);
      g.fillStyle = '#9aa0a6'; g.fillRect(x + w / 2 - 2, y + 18, 4, fh - 20);
    }
  }
  return { map: tex(c), rough: tex(cr, false), emis: tex(ce), metal: tex(cm, false) };
}

export function aspal() {
  const [c, g] = cv(512, 512); g.fillStyle = '#3a3b3d'; g.fillRect(0, 0, 512, 512); noise(g, 512, 512, .25, 60000);
  for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(20,20,20,.5)'; g.lineWidth = 1; g.beginPath(); let x = rnd() * 512, y = rnd() * 512; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 40; y += (rnd() - .5) * 40; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 10; i++) { const r = 20 + rnd() * 60, x = rnd() * 512, y = rnd() * 512, gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, 'rgba(10,10,10,.25)'); gg.addColorStop(1, 'rgba(10,10,10,0)'); g.fillStyle = gg; g.fillRect(x - r, y - r, r * 2, r * 2); }
  return tex(c);
}
export function paving() {
  const [c, g] = cv(256, 256); g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 170 + rnd() * 30 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
  noise(g, 256, 256, .12, 6000); return tex(c);
}
export function daun(palm = false) {
  const [c, g] = cv(256, 256); g.clearRect(0, 0, 256, 256);
  if (palm) { // pelepah kelapa: tulang + anak daun
    g.strokeStyle = '#6b5a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 0); g.stroke();
    for (let y = 8; y < 250; y += 6) { const L = 110 * Math.sin(Math.PI * (1 - y / 256)) + 10; for (const s of [-1, 1]) { g.strokeStyle = `hsl(${85 + rnd() * 20},${45 + rnd() * 15}%,${22 + rnd() * 14}%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * L * .5, y - 6, 128 + s * L, y + 14); g.stroke(); } }
  } else { // gerombol daun
    for (let i = 0; i < 520; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
      g.fillStyle = `hsl(${88 + rnd() * 30},${38 + rnd() * 25}%,${16 + rnd() * 22 + (y < 110 ? 8 : 0)}%)`; g.beginPath(); g.ellipse(x, y, 5 + rnd() * 5, 2.5 + rnd() * 2.5, rnd() * 6.28, 0, 6.28); g.fill(); }
  }
  const t = tex(c, true, false); return t;
}
export function genangan() { // kolam cahaya lampu di jalan (malam)
  const [c, g] = cv(128, 128), gg = g.createRadialGradient(64, 64, 0, 64, 64, 64); gg.addColorStop(0, 'rgba(255,214,150,.75)'); gg.addColorStop(.5, 'rgba(255,190,120,.22)'); gg.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = gg; g.fillRect(0, 0, 128, 128); return tex(c, true, false);
}
