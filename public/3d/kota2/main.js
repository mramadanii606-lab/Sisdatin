// v9.6 Beranda kota nyata: langit HDR siang tropis, gedung/jalan/mobil/warga realistis,
// monumen ikon 3D per menu, kamera terbang ke tujuan halaman yang dibuka.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MUTU, TIER, PHONE, shadowPacer, governor, pacer } from '../mutu.js?v=92';
import { buatKota, kelapa } from './kota.js?v=96';
import { lalulintas, siapkanFerrari, warga, plaza } from './isi.js?v=96';
import { buatIkon } from './ikon.js?v=96';
import { book3D, GAYA } from '../hias.js?v=92';

const QS = new URLSearchParams(location.search);
const AO = QS.has('ao') ? QS.get('ao') !== '0' : TIER === 2;
const ldp = (v, m) => window.__ldp && window.__ldp(v, m);

// ---- renderer ----
const cv = document.getElementById('cv');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !AO && TIER > 0, powerPreference: 'high-performance', stencil: false });
R.setPixelRatio(MUTU.dpr); R.setSize(innerWidth, innerHeight);
R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const SP = shadowPacer(R, [3, 2, 2][TIER]);
const S = new THREE.Scene();
const C = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .5, 4000);
const sun = new THREE.DirectionalLight(0xfff1dc, 3.4); sun.castShadow = true; const SM = [1024, 2048, 4096][TIER]; sun.shadow.mapSize.set(SM, SM);
sun.shadow.bias = -.0004; sun.shadow.normalBias = .4; S.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x4a4030, .35); S.add(hemi);
if (window.__dp3) Object.assign(window.__dp3, { R, S });

// ---- post ----
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: AO || TIER === 0 ? 0 : 4 });
const CP = new EffectComposer(R, rt);
CP.addPass(new RenderPass(S, C));
if (AO) { const g = new GTAOPass(S, C, innerWidth, innerHeight); g.output = GTAOPass.OUTPUT.Default; g.blendIntensity = .85; g.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.5, thickness: 1.5, scale: 1, samples: 12 }); CP.addPass(g); }
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .12, .5, .95); bloom.enabled = TIER > 0; CP.addPass(bloom);
CP.addPass(new OutputPass());
function size() { R.setSize(innerWidth, innerHeight); CP.setPixelRatio(R.getPixelRatio()); CP.setSize(innerWidth, innerHeight); C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix(); }
addEventListener('resize', size); size();
const gov = governor({ R, resize: size, bloom: { get on() { return bloom.enabled; }, set(v) { bloom.enabled = v; } } });
const boleh = pacer();

// ---- suasana: Siang Tropis (langit foto HDR asli) ----
const rgbe = new RGBELoader(), pm = new THREE.PMREMGenerator(R);
const pHDR = rgbe.loadAsync('kota2/hdr/quarry_01_1k.hdr').then(t => { t.mapping = THREE.EquirectangularReflectionMapping; S.background = t; S.environment = pm.fromEquirectangular(t).texture; S.backgroundBlurriness = .02; });
R.toneMappingExposure = .82;
{ const el = THREE.MathUtils.degToRad(52), az = THREE.MathUtils.degToRad(35); sun.userData.dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); }
S.fog = new THREE.FogExp2(0xbfd0de, .0007);

// ---- kamera: terbang ke tujuan halaman yang dibuka ----
const TUJ = [
  { n: 'Kantor Dinas', l: [-2, 10, 4], a: .1, d: 88, h: 66, m: [-22, 25], w: 20, ikon: { p: [0, 21.5, -8], s: 5.2 } }, // s0 Beranda: monumen di kiri depan, logo melayang di atas atap kantor
  { n: 'Isi Sendiri', m: [-86, 0], w: 24, a: .6 },          // s1
  { n: 'Aman', m: [86, -86], w: 24, a: -.7 },               // s2
  { n: 'Terhubung', m: [-86, 86], w: 34, a: .9, el: .72 },  // s3
  { n: 'Panduan', m: [-22, 24], w: 18, a: .3 },             // s4
  { n: 'Statistik', m: [86, 86], w: 24, a: -.6 },           // s5
];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const pose = (k, da = 0) => { const T = TUJ[k], a = T.a + da;
  if (T.l) { const tegak = innerWidth <= innerHeight, b = tegak ? a - .5 : a; // HP: kamera dari kiri depan agar monumen ikut terlihat
    const L = V3(...T.l), P = V3(L.x + Math.sin(b) * T.d, T.h, L.z + Math.cos(b) * T.d);
    // layar lebar: kantor + monumen di kiri, kartu isi di kanan; layar tegak: naikkan ke atas
    const s0 = innerWidth > innerHeight ? V3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(12) : V3(-12, -12, 6);
    return { L: L.add(s0), P: P.add(s0) }; }
  const M = V3(T.m[0], T.w * .78, T.m[1]), D = 2.7 * T.w, el = T.el || .45, hor = D * Math.cos(el);
  const P = V3(M.x + Math.sin(a) * hor, M.y + D * Math.sin(el), M.z + Math.cos(a) * hor);
  // layar lebar: monumen digeser ke kiri; layar tegak (HP): monumen di tengah
  // layar tegak (HP): monumen di bagian atas layar, kartu isi di bawah
  const sh = innerWidth > innerHeight ? V3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(.17 * 1.295 * D) : V3(0, -T.w * .55, 0);
  return { L: M.clone().add(sh), P: P.add(sh) }; };
const spot = k => { const T = TUJ[k], P = pose(k).P; const o = { x: T.m[0], z: T.m[1], w: T.w, yaw: Math.atan2(P.x - T.m[0], P.z - T.m[1]) };
  if (T.ikon) o.ikon = Object.assign({ yaw: Math.atan2(P.x - T.ikon.p[0], P.z - T.ikon.p[2]) }, T.ikon); return o; };
const camP = pose(0).P.clone().add(V3(0, 40, 60)), camL = pose(0).L.clone();
let sec = 0, tr = null, idleA = 0, kunci = 0;
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function mulai(k) { // satu lengkung halus, sedikit naik di tengah
  if (k === sec && tr) return; sec = k; idleA = 0;
  const from = { P: camP.clone(), L: camL.clone() }, to = pose(k), dist = from.P.distanceTo(to.P);
  const m = from.P.clone().lerp(to.P, .5); m.y += Math.min(160, dist * .25);
  tr = { s: performance.now(), dur: THREE.MathUtils.clamp(1.6 + dist / 260, 1.8, 3), path: new THREE.QuadraticBezierCurve3(from.P, m, to.P), fromL: from.L, toL: to.L };
}
function kamera(dt) {
  const s = window.UI ? Math.round(window.UI.stage()) : 0, k = Math.min(TUJ.length - 1, Math.max(0, s));
  if (k !== sec && performance.now() > kunci && kamera.want !== k) { clearTimeout(kamera.db); kamera.db = setTimeout(() => { kamera.want = -1; mulai(k); }, 220); kamera.want = k; }
  if (tr) {
    const x = Math.min(1, (performance.now() - tr.s) / 1000 / tr.dur), e = eio(x);
    camP.copy(tr.path.getPoint(e)); camL.lerpVectors(tr.fromL, tr.toL, e); if (x >= 1) tr = null;
  } else { idleA += dt * .02; const Q = pose(sec, Math.sin(idleA) * .08); camP.lerp(Q.P, 1 - Math.exp(-dt * 2)); camL.lerp(Q.L, 1 - Math.exp(-dt * 2)); }
  C.position.copy(camP); C.lookAt(camL); const fov = innerWidth < innerHeight ? 58 : 40; if (C.fov !== fov) { C.fov = fov; C.updateProjectionMatrix(); }
  sun.target.position.copy(camL); const r = Math.min(340, 80 + camP.distanceTo(camL) * .9);
  const sc = sun.shadow.camera; if (Math.abs(sc.right - r) > 20) { sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.near = 50; sc.far = 1100; sc.updateProjectionMatrix(); }
  sun.position.copy(camL).addScaledVector(sun.userData.dir, 480);
}
// klik menu: langsung terbang ke tujuan, abaikan bagian yang dilewati saat menggulir
const secIds = [...document.querySelectorAll('section')].map(x => x.id);
document.querySelectorAll('nav .lk a, [data-go]').forEach(a => a.addEventListener('click', () => { const id = (a.getAttribute('href') || a.getAttribute('data-go') || '').slice(1), k = secIds.indexOf(id); if (k >= 0) { kunci = performance.now() + 1400; clearTimeout(kamera.db); mulai(k); } }));

// ---- muat & bangun ----
const gl = new GLTFLoader(), tl = new THREE.TextureLoader();
const statP = new Promise(r => { if (window.STAT) return r(window.STAT); addEventListener('stat', () => r(window.STAT), { once: true }); setTimeout(() => r(window.STAT || null), 2500); });
ldp(10, 'Memuat langit asli');
const pMich = gl.loadAsync('kota2/models/Michelle.glb');
const pBot = gl.loadAsync('models/xbot.glb');
const pFer = gl.loadAsync('kota2/models/ferrari.glb').catch(() => null);
const pLogo = tl.loadAsync('img/logo-tjb.webp').catch(() => null);
const pGrass = tl.loadAsync('kota2/rumput.webp').catch(() => null);
const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 200 }) : setTimeout(r, 30)));
let K = null, TR = null, PZ = null, PP = null, PB = null, BOOK = null;
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
cv.addEventListener('pointerdown', e => { if (!BOOK || sec !== 4) return; pt.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(pt, C); if (ray.intersectObject(BOOK, true).length) BOOK.next(clk.elapsedTime); });
(async () => {
  await pHDR; ldp(30, 'Membangun gedung & jalan'); await idle();
  K = buatKota(S, { lite: PHONE, grassTex: await pGrass }); await idle();
  K.night.forEach(mt => mt.emissiveIntensity = 0); K.headM.emissiveIntensity = 0; K.pools.material.opacity = 0;
  kelapa(S, [[-30, -26], [30, -26], [-12, 12], [12, 12], [-30, 8], [30, 8]]);
  const logoT = await pLogo; PZ = plaza(S, logoT); PZ.kaca.emissiveIntensity = 0;
  ldp(46, 'Memasang ikon 3D');
  const st = await statP; const angka = st ? [String(st.total), String(st.kec), st.verif + '%'] : null;
  PB = await buatIkon(S, TUJ.map((_, k) => spot(k)), logoT, angka); await idle();
  // Panduan: buku 3D asli berisi halaman Buku Panduan, halaman dibalik otomatis (ketuk buku = halaman berikut)
  ldp(52, 'Menyusun buku panduan');
  try { const B = await book3D({ W: 3.2, g: GAYA.b }); B.children[1].visible = false; B.update(0, 1, true); PB.pasang(4, B, { sc: .6, y: 1.4 }); BOOK = B; } catch (e) { console.error(e); }
  ldp(58, 'Menghadirkan kendaraan');
  const fer = await pFer; TR = lalulintas(S, fer ? siapkanFerrari(fer) : null, [40, 80, 110][TIER]); TR.M.lamp.emissiveIntensity = .3; TR.M.tail.emissiveIntensity = .24; await idle();
  ldp(70, 'Menghadirkan warga kota');
  const [mi, bot] = await Promise.all([pMich, pBot]);
  PP = warga(S, mi, bot.animations, [24, 50, 70][TIER]); await idle();
  ldp(84, 'Menyiapkan cahaya');
  kamera(0); mulai(0);
  try { await Promise.race([R.compileAsync(S, C), new Promise(r => setTimeout(r, 5000))]); } catch (e) {}
  ldp(94, 'Hampir siap');
  start();
})().catch(e => { console.error(e); ldp(100, 'Siap'); start(); });

// ---- putaran ----
const clk = new THREE.Clock(); let frames = 0, shown = false, smooth = 0, last = 0, t0 = 0, started = false;
let visible = !document.hidden, paused = false;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible && !paused && started) { clk.getDelta(); loop(); } });
addEventListener('message', e => { if (e.origin !== location.origin || !e.data || !e.data.s90 || !('pause' in e.data)) return; const was = paused; paused = !!e.data.pause; if (was && !paused && visible && started) { clk.getDelta(); loop(); } });
function start() { if (started) return; started = true; t0 = last = performance.now(); clk.getDelta(); loop(); }
function reveal() { if (shown) return; shown = true; window.__dpRev = Math.round(performance.now());
  const LD = document.getElementById('ld95');
  window.__ldDone = () => { window.__ldDone = null; setTimeout(() => { if (LD) LD.classList.add('out'); cv.classList.add('on'); setTimeout(() => LD && LD.remove(), 1700); }, 250); };
  ldp(100, 'Siap'); try { parent.postMessage({ s90: 1, kotaTampil: 1 }, location.origin); } catch (e) {} }
function loop() {
  if (!visible || paused) return;
  requestAnimationFrame(loop);
  if (!boleh()) return;
  const dt = Math.min(clk.getDelta(), .1), t = clk.elapsedTime;
  if (TR) TR.update(dt); if (PP) PP.update(dt); if (PZ) PZ.update(t);
  kamera(dt); if (PB) PB.update(sec, dt, t);
  SP.tick(); CP.render();
  if (shown) gov(dt);
  else { const n = performance.now(), d = n - last; last = n; smooth = d < 50 ? smooth + 1 : 0; if (++frames > 3 && (smooth >= 12 || n - t0 > (PHONE ? 8000 : 6000))) reveal(); }
}
