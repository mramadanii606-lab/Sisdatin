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
import { buatKota, kelapa, ST } from './kota.js?v=99';
import { lalulintas, siapkanFerrari, warga, plaza } from './isi.js?v=99';
import { buatIkon } from './ikon.js?v=99';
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
const C = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .1, 4000);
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
S.fog = new THREE.FogExp2(0xbfd0de, .0011);

// ---- kamera: berjalan kaki menyusuri trotoar ke tujuan halaman yang dibuka, bisa melihat 360° ----
const TUJ = [
  { n: 'Kantor Dinas', m: [-22, 25], w: 20, a: .1, berdiri: [16, 33], lihat: [-6, 9, -4], ikon: { p: [0, 21.5, -8], s: 5.2 } }, // s0 Beranda
  { n: 'Isi Sendiri', m: [-86, 0], w: 24, a: .6 },          // s1
  { n: 'Aman', m: [86, -86], w: 24, a: -.7 },               // s2
  { n: 'Terhubung', m: [-86, 86], w: 34, a: .9 },           // s3
  { n: 'Panduan', m: [-22, 24], w: 18, a: .3, berdiri: [9, 34], lihat: [-22, 10, 24] }, // s4
  { n: 'Statistik', m: [86, 86], w: 24, a: -.6 },           // s5
];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const MATA = 1.7, LAJU = 26, BOB = .09;
// titik berdiri (kaki) dan titik yang dilihat untuk tiap tujuan
function tujuan(k) {
  const T = TUJ[k];
  if (T.berdiri) return { P: V3(T.berdiri[0], 0, T.berdiri[1]), L: V3(...T.lihat) };
  const d = T.w * 1.75, P = V3(T.m[0] + Math.sin(T.a) * d, 0, T.m[1] + Math.cos(T.a) * d);
  const cx = Math.round(T.m[0] / 86) * 86, cz = Math.round(T.m[1] / 86) * 86; // tetap di dalam taman, tidak di tengah jalan
  P.x = THREE.MathUtils.clamp(P.x, cx - 22, cx + 22); P.z = THREE.MathUtils.clamp(P.z, cz - 22, cz + 22);
  return { P, L: V3(T.m[0], T.w * .5, T.m[1]) };
}
const spot = k => { const T = TUJ[k], P = tujuan(k).P; const o = { x: T.m[0], z: T.m[1], w: T.w, yaw: Math.atan2(P.x - T.m[0], P.z - T.m[1]) };
  if (T.ikon) o.ikon = Object.assign({ yaw: Math.atan2(P.x - T.ikon.p[0], P.z - T.ikon.p[2]) }, T.ikon); return o; };
// rute menyusuri trotoar kota berpola kotak
const SW = 9.5, near = v => ST.reduce((b, s) => Math.abs(s - v) < Math.abs(b - v) ? s : b, ST[0]);
function rute(A, B) {
  if (A.distanceTo(B) < 4) return null;
  const rx = near(A.x), rz = near(B.z), ox = rx + Math.sign(A.x - rx || 1) * SW, oz = rz + Math.sign(B.z - rz || 1) * SW;
  const pts = [A.clone(), V3(ox, 0, A.z), V3(ox, 0, oz), V3(B.x, 0, oz), B.clone()];
  const out = [pts[0]]; for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(out[out.length - 1]) > 3) out.push(pts[i]);
  return out.length < 2 ? null : new THREE.CatmullRomCurve3(out, false, 'centripetal', .15);
}
// pandang 360°: geser layar dengan mouse/jari, atau panah kiri/kanan
let yawOff = 0, pitchOff = 0, drag = null, lastDrag = 0;
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yo: yawOff, po: pitchOff, id: e.pointerId, touch: e.pointerType === 'touch' }; cv.classList.add('drag'); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const k = 3.2 / innerWidth * Math.PI;
  yawOff = drag.yo + (e.clientX - drag.x) * k; if (!drag.touch) pitchOff = THREE.MathUtils.clamp(drag.po + (e.clientY - drag.y) * k * .7, -.6, .7); lastDrag = performance.now(); hint(false); });
const lepas = () => { drag = null; cv.classList.remove('drag'); };
cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas);
addEventListener('keydown', e => { if (e.key === 'ArrowLeft') yawOff += .25; if (e.key === 'ArrowRight') yawOff -= .25; });
const HN = document.getElementById('h360'); let hintOff = false; function hint(on) { if (!on) hintOff = true; if (HN) HN.style.opacity = on && !hintOff ? 1 : 0; }
const pos = V3(30, 0, 70); let baseYaw = 0, basePitch = 0, sec = 0, tr = null, kunci = 0, jalanT = 0;
// layar lebar: pandangan sedikit ke kanan agar tujuan tampil di kiri (kartu isi di kanan)
const arahKe = (from, to) => { const d = to.clone().sub(from); return { yaw: Math.atan2(-d.x, -d.z) - (innerWidth > innerHeight ? .36 : 0), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; };
const angleLerp = (a, b, t) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
function mulai(k) {
  if (k === sec && tr) return; sec = k; hint(true);
  const to = tujuan(k), path = rute(pos, to.P); if (!path) { tr = null; return; }
  const len = path.getLength(); tr = { path, len, s: performance.now(), dur: THREE.MathUtils.clamp(len / LAJU, 2.4, 7.5), to };
}
const tmp = V3(0, 0, 0), tg = V3(0, 0, 0);
function kamera(dt) {
  const s = window.UI ? Math.round(window.UI.stage()) : 0, k = Math.min(TUJ.length - 1, Math.max(0, s));
  if (k !== sec && performance.now() > kunci && kamera.want !== k) { clearTimeout(kamera.db); kamera.db = setTimeout(() => { kamera.want = -1; mulai(k); }, 220); kamera.want = k; }
  let jalan = false;
  if (tr) {
    const x = Math.min(1, (performance.now() - tr.s) / 1000 / tr.dur), u = x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    tr.path.getPointAt(u, pos); tr.path.getTangentAt(Math.min(.999, u), tg); jalan = x < 1; jalanT += dt;
    // pandangan ikut arah jalan, lalu menoleh ke tujuan menjelang tiba
    const ke = arahKe(V3(pos.x, MATA, pos.z), tr.to.L), maju = Math.atan2(-tg.x, -tg.z), w = THREE.MathUtils.smoothstep(x, .72, 1);
    baseYaw = angleLerp(baseYaw, angleLerp(maju, ke.yaw, w), 1 - Math.exp(-dt * 6)); basePitch += (ke.pitch * w - basePitch) * (1 - Math.exp(-dt * 6));
    if (x >= 1) tr = null;
    if (performance.now() - lastDrag > 1200) { yawOff *= Math.exp(-dt * 1.5); pitchOff *= Math.exp(-dt * 1.5); } // tolehan kembali saat berjalan
  } else { const ke = arahKe(V3(pos.x, MATA, pos.z), tujuan(sec).L); baseYaw = angleLerp(baseYaw, ke.yaw, 1 - Math.exp(-dt * 2)); basePitch += (ke.pitch - basePitch) * (1 - Math.exp(-dt * 2)); }
  const yaw = baseYaw + yawOff, pitch = THREE.MathUtils.clamp(basePitch + pitchOff, -1.2, 1.2);
  const bob = jalan ? Math.sin(jalanT * 9) * BOB : 0, sway = jalan ? Math.cos(jalanT * 4.5) * BOB * .6 : 0;
  C.position.set(pos.x + sway * Math.cos(yaw), MATA + bob, pos.z - sway * Math.sin(yaw));
  C.lookAt(tmp.copy(C.position).add(V3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))));
  const fov = innerWidth < innerHeight ? 72 : 60; if (C.fov !== fov) { C.fov = fov; C.updateProjectionMatrix(); }
  sun.target.position.set(pos.x, 0, pos.z); const sc = sun.shadow.camera; if (sc.right !== 90) { sc.left = sc.bottom = -90; sc.right = sc.top = 90; sc.near = 50; sc.far = 1100; sc.updateProjectionMatrix(); }
  sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, 480);
}
// klik menu: langsung berjalan ke tujuan, abaikan bagian yang dilewati saat menggulir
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
  pos.copy(tujuan(0).P).add(V3(14, 0, 30)); mulai(0); kamera(0);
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
  ldp(100, 'Siap'); hint(true); try { parent.postMessage({ s90: 1, kotaTampil: 1 }, location.origin); } catch (e) {} }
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
