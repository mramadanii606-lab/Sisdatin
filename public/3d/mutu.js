// v9.2: mutu tampilan 3D otomatis per perangkat, supaya tetap lancar.
// Tingkat 0 = HP, 1 = laptop/PC dengan GPU bawaan (Intel, Radeon Graphics), 2 = GPU kuat (NVIDIA, Radeon RX, Apple M).
// Paksa tingkat untuk uji: tambahkan ?mutu=0|1|2 pada alamat, atau localStorage 'dp-mutu'.
export const PHONE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 820);

function gpuName() {
  try {
    let r = sessionStorage.getItem('dp-gpu'); if (r != null) return r;
    const c = document.createElement('canvas'), gl = c.getContext('webgl');
    const e = gl && gl.getExtension('WEBGL_debug_renderer_info');
    r = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : gl ? String(gl.getParameter(gl.RENDERER)) : '';
    const lc = gl && gl.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext();
    sessionStorage.setItem('dp-gpu', r); return r;
  } catch (e) { return ''; }
}
export const GPU = gpuName();
const STRONG = /NVIDIA|GeForce|RTX|GTX|Quadro|Radeon RX|Radeon Pro|Radeon R9|Arc\(TM\) A|Arc A\d|Apple M\d/i;

function pickTier() {
  try {
    const u = new URLSearchParams(location.search).get('mutu') ?? (parent !== window ? new URLSearchParams(parent.location.search).get('mutu') : null) ?? localStorage.getItem('dp-mutu');
    if (/^[012]$/.test(u || '')) return +u;
  } catch (e) {}
  if (PHONE) return 0;
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  if (STRONG.test(GPU) && cores > 4 && mem > 4) return 2;
  return 1;
}
export const TIER = pickTier(); window.__dp3 = { tier: TIER, gpu: GPU };
const dpr = devicePixelRatio || 1;
// pengaturan dasar per tingkat
export const MUTU = {
  tier: TIER,
  dpr: Math.min(dpr, [1, 1, 1.5][TIER]),
  shadow: [0, 1024, 2048][TIER],        // ukuran peta bayangan (0 = mati)
  shadowEvery: [0, 3, 2][TIER],          // bayangan diperbarui tiap N bingkai
  bloom: TIER === 2,                     // pendar cahaya hanya di GPU kuat
  aa: TIER === 1,                        // antialias bawaan kanvas (GPU kuat pakai MSAA di composer)
  fps: TIER === 0 ? 30 : 60
};

// bayangan tidak dihitung ulang tiap bingkai: hemat besar, gerak orang tetap terlihat halus
export function shadowPacer(R, every = MUTU.shadowEvery) {
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; let f = 0;
  const o = { every, tick() { if (!R.shadowMap.enabled) return; if (++f >= o.every) { f = 0; R.shadowMap.needsUpdate = true; } } };
  return o;
}

// tunggu semua shader selesai dikompilasi di latar (tidak membekukan halaman), maksimal ms
export function siap(R, S, C, ms = 3500) {
  const p = R.compileAsync ? R.compileAsync(S, C).catch(() => {}) : Promise.resolve();
  return Promise.race([p, new Promise(r => setTimeout(r, ms))]);
}
// kompilasi benda baru dulu sebelum dimasukkan ke adegan, supaya tidak tersendat saat muncul
export function siapBenda(R, obj, C, S, ms = 3000) {
  if (!R.compileAsync) return Promise.resolve();
  const hidden = []; obj.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  const p = R.compileAsync(obj, C, S).catch(() => {});
  hidden.forEach(o => o.visible = false);
  return Promise.race([p, new Promise(r => setTimeout(r, ms))]);
}

// penjaga kelancaran: bila rata-rata di bawah target, turunkan beban bertahap (pendar mati, lalu resolusi turun).
// bila lancar lama, resolusi dinaikkan lagi sedikit (tidak melebihi dasar).
export function governor({ R, resize, bloom = null, base = MUTU.dpr, min = TIER === 0 ? .6 : .7, onLow = null }) {
  const target = MUTU.fps === 30 ? 26 : 45;
  let acc = 0, n = 0, warm = 2.5, good = 0, ups = 0, lowDone = false;
  return dt => {
    if (warm > 0) { warm -= dt; return; }
    acc += dt; n++; if (acc < 1.6) return;
    const fps = n / acc; acc = 0; n = 0;
    if (fps < target) { good = 0;
      if (bloom && bloom.on) { bloom.set(false); return; }
      const d = R.getPixelRatio(); if (d > min + .01) { R.setPixelRatio(Math.max(min, d * .82)); resize(); return; }
      if (!lowDone && onLow) { lowDone = true; onLow(); }
    } else if (fps > target + 12 && ups < 2) { if (++good >= 4) { good = 0; const d = R.getPixelRatio(); if (d < base - .01) { ups++; R.setPixelRatio(Math.min(base, d * 1.12)); resize(); } } }
    else good = 0;
  };
}

// batasi laju bingkai (HP 30 fps) tanpa mengganggu jam animasi
export function pacer(fps = MUTU.fps) { const gap = 1000 / fps - 2; let last = 0; return () => { if (fps >= 60) return true; const now = performance.now(); if (now - last < gap) return false; last = now; return true; }; }
