// v9.1: hiasan 3D tambahan untuk landing (logo timbul, lampu malam, buku panduan, podium statistik, ikon fitur, gaya bahan)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Q, text3D } from './kota.js?v=92';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ease = x => x * x * (3 - 2 * x);
const backOut = x => { const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const clamp01 = x => Math.max(0, Math.min(1, x));

// ---------- gaya bahan: A Kristal Lavender, B Emas Dinas, C Akrilik Neon ----------
export const GAYA = {
  a: { face1: 0xf3eeff, side1: 0x5a45a8, face2: 0xffe7b0, side2: 0x7a5a20, rim: 0xd9cbff, rimM: .9, glow: 0xc4b5fd, accent: 0xa78bfa, bar1: 0x8b6cf0, bar2: 0xe9c56b },
  b: { face1: 0xffe3a0, side1: 0x14214a, face2: 0xf2c766, side2: 0x0f1a3a, rim: 0xe8b84f, rimM: 1, glow: 0xffd27a, accent: 0xe9b949, bar1: 0x2b4aa0, bar2: 0xf2c55c, metalFace: true },
  c: { face1: 0xe9fdff, side1: 0x3b18c9, face2: 0xffe1f6, side2: 0xb0129a, rim: 0x7df3ff, rimM: .6, glow: 0x6ff0ff, accent: 0xff5ccf, bar1: 0x3fd8ff, bar2: 0xff5ccf, neon: true }
};
export function mats(g, which) {
  const face = which === 2 ? g.face2 : g.face1, side = which === 2 ? g.side2 : g.side1;
  if (g.metalFace) return [new THREE.MeshPhysicalMaterial({ color: face, metalness: .75, roughness: .38, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .55, emissive: face, emissiveIntensity: .1 }),
    new THREE.MeshPhysicalMaterial({ color: side, metalness: .6, roughness: .3, clearcoat: 1, envMapIntensity: 1 })];
  if (g.neon) return [new THREE.MeshPhysicalMaterial({ color: face, roughness: .1, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, emissive: face, emissiveIntensity: .25, envMapIntensity: 1 }),
    new THREE.MeshPhysicalMaterial({ color: side, roughness: .2, metalness: .1, clearcoat: 1, emissive: side, emissiveIntensity: .9 })];
  return [new THREE.MeshPhysicalMaterial({ color: face, roughness: .28, metalness: .05, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .9, emissive: face, emissiveIntensity: .12 }),
    new THREE.MeshPhysicalMaterial({ color: side, roughness: .35, metalness: .55, clearcoat: .6, envMapIntensity: 1 })];
}
// cahaya malam pada huruf: tambah emisi wajah huruf saat malam
export function nightMats(list, k) { list.forEach(m => { const b = m.userData.e0 ?? (m.userData.e0 = m.emissiveIntensity); m.emissiveIntensity = b + k * .35; }); }

// tekstur gradien bulat (untuk kolam cahaya lampu dan cahaya lentera)
function radial(inner = 'rgba(255,220,160,1)', outer = 'rgba(255,200,120,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(.35, inner.replace(/[\d.]+\)$/, '.45)')); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- 1. Logo Kabupaten Tanjung Jabung Barat timbul 3D ----------
export async function logo3D({ h = 6, g = GAYA.a } = {}) {
  const TL = new THREE.TextureLoader();
  const [map, nrm, hgt, shp] = await Promise.all([TL.loadAsync('img/logo-tjb.webp'), TL.loadAsync('img/logo-n.webp'), TL.loadAsync('img/logo-h.png'), fetch('img/logo-shape.json').then(r => r.json())]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const w = h * shp.aspect, G = new THREE.Group(), body = new THREE.Group(); G.add(body);
  // pelat belakang mengikuti bentuk perisai, tepinya miring (bevel) dari logam
  const sh = new THREE.Shape(shp.pts.map(([x, y]) => new THREE.Vector2(x * w * 1.0, y * h * 1.0)));
  const depth = h * .07, bt = h * .025;
  const pg = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: h * .022, bevelSegments: Q.weak ? 3 : 6, curveSegments: 6 }); pg.translate(0, 0, -depth - bt - .01);
  const rimM = new THREE.MeshPhysicalMaterial({ color: g.rim, metalness: g.rimM, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.5, emissive: g.rim, emissiveIntensity: g.neon ? .5 : 0 });
  const plate = new THREE.Mesh(pg, rimM); plate.castShadow = true; body.add(plate);
  // muka logo: bidang rapat yang dinaikkan sesuai peta tinggi (bingkai kuning paling tinggi, lambang di tengah timbul)
  const seg = Q.weak ? 140 : 260;
  const fg = new THREE.PlaneGeometry(w, h, seg, Math.round(seg / shp.aspect));
  const faceM = new THREE.MeshPhysicalMaterial({ map, normalMap: nrm, normalScale: new THREE.Vector2(1.2, 1.2), displacementMap: hgt, displacementScale: h * .06, alphaTest: .5, roughness: .45, metalness: 0, clearcoat: .6, clearcoatRoughness: .3, envMapIntensity: .5, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .32 });
  const face = new THREE.Mesh(fg, faceM); face.castShadow = true; body.add(face);
  // kilau cahaya yang menyapu permukaan logo
  const sweepM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: map }, t: { value: -1 }, c: { value: new THREE.Color(g.glow) } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D map;uniform float t;uniform vec3 c;varying vec2 vU;void main(){float a=texture2D(map,vU).a;float d=abs((vU.x+vU.y*.6)-t);float k=smoothstep(.06,0.,d)*a*.35;gl_FragColor=vec4(c*k,k);}' });
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sweepM); sweep.position.z = h * .066; body.add(sweep);
  // cincin cahaya di belakang logo
  const halo = new THREE.Mesh(new THREE.RingGeometry(h * .56, h * .6, 96), new THREE.MeshBasicMaterial({ color: g.glow, transparent: true, opacity: .0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.z = -depth - bt - .2; halo.visible = false; body.add(halo);
  const haloB = new THREE.Mesh(new THREE.CircleGeometry(h * .75, 64), new THREE.MeshBasicMaterial({ map: radial('rgba(255,236,190,.9)', 'rgba(255,220,160,0)'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  haloB.position.z = -depth - bt - .4; body.add(haloB);
  G.userData = { show: 0, t0: -9, w, h };
  const mats = [rimM, faceM];
  G.update = (t, dt, show, night, mx = 0, my = 0) => {
    const u = G.userData; if (show !== u.tg) { u.tg = show; u.t0 = t; }
    const k = clamp01((t - u.t0) / 1.9), e = show ? backOut(k) : 1 - ease(k);
    const vis = show ? e : (1 - k);
    body.scale.setScalar(Math.max(.001, vis)); G.visible = vis > .01;
    body.rotation.y = (show ? (1 - ease(k)) * -Math.PI * 2 : 0) + Math.sin(t * .55) * .22 + mx * .5;
    body.rotation.x = Math.sin(t * .4) * .05 + my * .25;
    body.position.y = Math.sin(t * .9) * .18 + (1 - vis) * -3;
    sweepM.uniforms.t.value = ((t * .35) % 1.6) * 1.6 - .3;
    halo.material.opacity = .35 + night * .3; halo.rotation.z = t * .2;
    haloB.material.opacity = .05 + night * .2;
    faceM.emissiveIntensity = .32 + night * .2; rimM.emissiveIntensity = (g.neon ? .5 : 0) + night * .15;
  };
  return G;
}

// ---------- 2. Lampu taman malam: lentera berukir, kolam cahaya, lampu untai, lampu sorot monumen ----------
export function nightLights(S, { posts, strands = [], spots = [], g = GAYA.a }) {
  const grp = new THREE.Group(); S.add(grp);
  const metal = new THREE.MeshStandardMaterial({ color: 0x24212c, metalness: .85, roughness: .35 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: .2, roughness: .2, transparent: true, opacity: .92 });
  const poolT = radial('rgba(255,214,150,1)', 'rgba(255,190,110,0)'), glowT = radial('rgba(255,236,200,1)', 'rgba(255,220,160,0)');
  const pools = [], glows = [], lights = [];
  // v9.2: lampu titik sungguhan mahal (dihitung di setiap piksel); kolam cahaya di lantai sudah meniru sinarnya
  const nLight = [0, 0, 3][Q.tier];
  // v9.2: semua tiang lampu digabung jadi 2 benda (logam + kaca lentera), bukan 6 benda per tiang
  const metalG = [], glassG = [];
  posts.forEach(([x, z], i) => {
    const P = new THREE.Group(); P.position.set(x, 0, z); grp.add(P);
    const at = (g, y, rx = 0) => { if (rx) g.rotateX(rx); return g.translate(x, y, z).toNonIndexed(); };
    metalG.push(at(new THREE.CylinderGeometry(.32, .42, .6, 12), .3), at(new THREE.CylinderGeometry(.09, .13, 5.2, 10), 3.1), at(new THREE.TorusGeometry(.18, .04, 6, 16), 2, Math.PI / 2),
      at(new THREE.ConeGeometry(.55, .5, 8), 6.75), at(new THREE.SphereGeometry(.09, 8, 6), 7.05));
    glassG.push(at(new THREE.CylinderGeometry(.38, .26, .9, 8), 6.1));
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffe0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.setScalar(3.2); gl.position.y = 6.1; P.add(gl); glows.push(gl);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(7.5, 40), new THREE.MeshBasicMaterial({ map: poolT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = .06; P.add(pool); pools.push(pool);
    if (i < nLight) { const L = new THREE.PointLight(0xffc98a, 0, 34, 1.6); L.position.y = 5.8; P.add(L); lights.push(L); }
  });
  if (metalG.length) { const mm = new THREE.Mesh(mergeGeometries(metalG), metal); mm.castShadow = Q.tier === 2; grp.add(mm); grp.add(new THREE.Mesh(mergeGeometries(glassG), glassM)); }
  // lampu untai (festoon) melengkung di antara tiang
  const bulbs = []; const bulbG = new THREE.SphereGeometry(.11, 8, 6), bulbM = new THREE.MeshBasicMaterial({ color: 0xfff0cf });
  const wireM = new THREE.LineBasicMaterial({ color: 0x1a1720 });
  strands.forEach(([a, b]) => { const A = new THREE.Vector3(a[0], 6.6, a[1]), B = new THREE.Vector3(b[0], 6.6, b[1]);
    const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24, p = A.clone().lerp(B, k); p.y -= Math.sin(k * Math.PI) * 1.6; pts.push(p); }
    grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM));
    for (let i = 1; i < 24; i += 2) bulbs.push(pts[i].clone().add(new THREE.Vector3(0, -.12, 0))); });
  const IB = new THREE.InstancedMesh(bulbG, bulbM, Math.max(1, bulbs.length)); const m4 = new THREE.Matrix4();
  bulbs.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); IB.setMatrixAt(i, m4); }); IB.count = bulbs.length; grp.add(IB);
  // lampu sorot dari lantai ke monumen dan logo
  if (Q.tier < 2 && spots.length > 1) spots = spots.slice(-1); // GPU bawaan/HP: cukup satu lampu sorot (ke logo)
  const spotL = spots.map(([from, to, col, pow]) => { const L = new THREE.SpotLight(col || 0xfff1dc, 0, 60, .42, .6, 1.2); L.position.set(...from); L.target.position.set(...to); S.add(L, L.target);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(.35, .45, .5, 12), metal); can.position.set(from[0], .25, from[2]); grp.add(can);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.3, 16), new THREE.MeshBasicMaterial({ color: 0xfff6e8 })); lens.rotation.x = -Math.PI / 2; lens.position.set(from[0], .51, from[2]); grp.add(lens);
    L.userData.p = pow || 400; return L; });
  // cahaya isi lembut dari arah kamera agar wajah orang dan huruf tetap terbaca saat malam
  const fill = new THREE.DirectionalLight(0xb8c4ff, 0); fill.position.set(-10, 25, 60); S.add(fill);
  return {
    set(k, t = 0) {
      lights.forEach((L, i) => L.intensity = k * 95 * (1 + Math.sin(t * 7 + i) * .015));
      pools.forEach(p => p.material.opacity = k * (lights.length ? .3 : .42)); glows.forEach(s => s.material.opacity = k * .38);
      glassM.emissiveIntensity = .2 + k * 2.6; bulbM.color.setRGB(.55 + k * .45, .52 + k * .42, .45 + k * .36);
      IB.visible = true; spotL.forEach(L => L.intensity = k * L.userData.p); fill.intensity = k * .9;
    }
  };
}

// ---------- 3. Buku panduan 3D (halaman lentur yang dibalik) ----------
const PW = 768, PH2 = 1056;
function loadImg(src) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
function wrap(x, txt, X, Y, maxW, lh) { const words = txt.split(' '); let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { x.fillText(line, X, Y); Y += lh; line = w; } else line = t; } if (line) x.fillText(line, X, Y); return Y + lh; }
function rr(x, X, Y, W, H, r) { x.beginPath(); x.roundRect(X, Y, W, H, r); }
async function pages(g) {
  const [logo, sLogin, sDash, sProf, sDok, sStat] = await Promise.all(['img/logo-sm.png', 'img/s-login.webp', 'img/s-dash.webp', 'img/s-profil.webp', 'img/s-dokumen.webp', 'img/s-status.webp'].map(loadImg));
  const ink = '#1d1640', acc = g === GAYA.b ? '#a87a12' : g === GAYA.c ? '#7a2bd6' : '#6d4fd8';
  const paper = (draw, n) => { const c = document.createElement('canvas'); c.width = PW; c.height = PH2; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, PW, 0); gr.addColorStop(0, '#f6f1e6'); gr.addColorStop(1, '#fffdf8'); x.fillStyle = gr; x.fillRect(0, 0, PW, PH2);
    for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(120,100,70,' + Math.random() * .035 + ')'; x.fillRect(Math.random() * PW, Math.random() * PH2, 2, 2); }
    x.fillStyle = ink; x.textBaseline = 'alphabetic'; draw(x);
    if (n) { x.font = '600 20px Archivo, Arial'; x.fillStyle = '#8a82a6'; x.textAlign = 'center'; x.fillText(String(n), PW / 2, PH2 - 34); x.textAlign = 'left'; }
    return c; };
  const step = (no, title, img, pts) => x => {
    x.fillStyle = acc; rr(x, 56, 60, 112, 112, 26); x.fill(); x.fillStyle = '#fff'; x.font = '900 62px Archivo, Arial'; x.textAlign = 'center'; x.fillText(no, 112, 138); x.textAlign = 'left';
    x.fillStyle = '#8a82a6'; x.font = '800 22px Archivo, Arial'; x.fillText('LANGKAH ' + no, 190, 92);
    x.fillStyle = ink; x.font = '900 44px Archivo, Arial'; wrap(x, title, 190, 140, 520, 48);
    if (img) { const W = PW - 112, H = W * img.height / img.width; x.save(); x.shadowColor = 'rgba(30,20,60,.25)'; x.shadowBlur = 24; x.shadowOffsetY = 10; rr(x, 56, 210, W, Math.min(H, 430), 18); x.fillStyle = '#fff'; x.fill(); x.restore();
      x.save(); rr(x, 56, 210, W, Math.min(H, 430), 18); x.clip(); x.drawImage(img, 56, 210, W, H); x.restore(); }
    let Y = 700; x.font = '500 26px Archivo, Arial';
    pts.forEach(p => { x.fillStyle = acc; x.beginPath(); x.arc(70, Y - 9, 8, 0, 7); x.fill(); x.fillStyle = ink; Y = wrap(x, p, 92, Y, PW - 150, 34) + 12; });
  };
  const cover = (() => { const c = document.createElement('canvas'); c.width = PW; c.height = PH2; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, PW, PH2); gr.addColorStop(0, g === GAYA.c ? '#1b0b3d' : '#16204a'); gr.addColorStop(1, g === GAYA.c ? '#3a0e5e' : '#0b1230'); x.fillStyle = gr; x.fillRect(0, 0, PW, PH2);
    const gold = g === GAYA.c ? '#7df3ff' : '#e8c46a'; x.strokeStyle = gold; x.lineWidth = 6; x.strokeRect(34, 34, PW - 68, PH2 - 68); x.lineWidth = 2; x.strokeRect(50, 50, PW - 100, PH2 - 100);
    if (logo) { const h = 300, w = h * logo.width / logo.height; x.drawImage(logo, (PW - w) / 2, 120, w, h); }
    x.textAlign = 'center'; x.fillStyle = gold; x.font = '800 26px Archivo, Arial'; x.fillText('DINAS TENAGA KERJA', PW / 2, 486); x.font = '600 22px Archivo, Arial'; x.fillText('KABUPATEN TANJUNG JABUNG BARAT', PW / 2, 520);
    x.fillStyle = '#fff'; x.font = '900 84px Archivo, Arial'; x.fillText('BUKU', PW / 2, 650); x.fillText('PANDUAN', PW / 2, 740);
    x.fillStyle = gold; x.font = '900 40px Archivo, Arial'; x.fillText('DISNAKER · PERUSAHAAN', PW / 2, 812);
    x.fillStyle = '#cfd6f5'; x.font = '600 24px Archivo, Arial'; x.fillText('Versi 9 · Tampilan 3D baru', PW / 2, 870); x.fillText('Data Penerapan Tata Kelola Kerja yang Layak', PW / 2, 960);
    return c; })();
  const P = [cover,
    paper(x => { x.font = '900 52px Archivo, Arial'; x.fillText('Daftar Isi', 56, 130); x.fillStyle = acc; x.fillRect(56, 150, 90, 8);
      [['1', 'Masuk dengan Google', 2], ['2', 'Beranda meja kerja 3D', 3], ['3', 'Lengkapi profil perusahaan', 4], ['4', 'Unggah 6 dokumen', 5], ['5', 'Pantau status sampai LAYAK', 6], ['', 'Syarat LAYAK', 7], ['', 'Bantuan', 8]].forEach((r, i) => {
        const Y = 250 + i * 92; x.fillStyle = ink; x.font = '800 30px Archivo, Arial'; x.fillText((r[0] ? r[0] + '.  ' : '') + r[1], 56, Y); x.fillStyle = '#8a82a6'; x.textAlign = 'right'; x.fillText(String(r[2]), PW - 56, Y); x.textAlign = 'left';
        x.strokeStyle = '#ddd5c4'; x.lineWidth = 2; x.setLineDash([4, 8]); x.beginPath(); x.moveTo(56, Y + 26); x.lineTo(PW - 56, Y + 26); x.stroke(); x.setLineDash([]); }); }, 1),
    paper(step('1', 'Masuk dengan Google', sLogin, ['Buka situs Disnaker, tekan MASUK.', 'Pilih akun Google perusahaan. Akun dibuat otomatis.', 'Admin Dinas masuk dengan email dan kata sandi.']), 2),
    paper(step('2', 'Beranda meja kerja 3D', sDash, ['Ketuk benda di meja untuk membuka menu.', 'Map = Profil, Brankas = Dokumen, Meteran = Status.', 'Ringkasan jumlah dokumen tampil di atas.']), 3),
    paper(step('3', 'Lengkapi profil perusahaan', sProf, ['Isi nama, alamat berjenjang, bidang usaha.', 'Isi jumlah tenaga kerja (TKI dan TKA).', 'Tekan Simpan agar tidak hilang.']), 4),
    paper(step('4', 'Unggah dokumen', sDok, ['PP atau PKB, LKS Bipartit, Struktur Skala Upah, BPJS Ketenagakerjaan, WLKP.', 'Isi nomor dan tanggal, lalu unggah berkas (PDF/JPG).', 'Tekan Kirim jika semua sudah lengkap.']), 5),
    paper(step('5', 'Pantau status', sStat, ['Status tiap dokumen: Menunggu, Terverifikasi, atau Ditolak.', 'Jika ditolak, baca catatan admin lalu perbaiki.']), 6),
    paper(x => { x.font = '900 52px Archivo, Arial'; x.fillText('Syarat LAYAK', 56, 130); x.fillStyle = acc; x.fillRect(56, 150, 90, 8);
      x.font = '500 26px Archivo, Arial'; x.fillStyle = ink; wrap(x, 'Perusahaan berstatus LAYAK bila 5 syarat ini sudah terverifikasi petugas Dinas:', 56, 220, PW - 112, 36);
      ['PP atau PKB (cukup salah satu)', 'LKS Bipartit', 'Struktur dan Skala Upah', 'BPJS Ketenagakerjaan', 'Wajib Lapor Ketenagakerjaan (WLKP)'].forEach((s, i) => { const Y = 330 + i * 110;
        x.fillStyle = '#f0ebff'; rr(x, 56, Y, PW - 112, 86, 20); x.fill(); x.fillStyle = acc; x.beginPath(); x.arc(106, Y + 43, 24, 0, 7); x.fill();
        x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(94, Y + 44); x.lineTo(103, Y + 53); x.lineTo(120, Y + 34); x.stroke(); x.fillStyle = ink; x.font = '800 28px Archivo, Arial'; x.fillText(s, 150, Y + 53); }); }, 7),
    paper(x => { x.font = '900 52px Archivo, Arial'; x.fillText('Bantuan', 56, 130); x.fillStyle = acc; x.fillRect(56, 150, 90, 8);
      x.font = '500 26px Archivo, Arial'; x.fillStyle = ink; let Y = wrap(x, 'Ada kendala saat masuk, mengisi profil, atau mengunggah dokumen? Hubungi petugas Dinas Tenaga Kerja Kabupaten Tanjung Jabung Barat pada jam kerja.', 56, 230, PW - 112, 38);
      x.fillStyle = '#f0ebff'; rr(x, 56, Y + 20, PW - 112, 200, 24); x.fill(); x.fillStyle = ink; x.font = '800 30px Archivo, Arial'; x.fillText('Senin - Jumat', 90, Y + 90); x.fillText('08.00 - 17.00 WIB', 90, Y + 140);
      x.font = '500 24px Archivo, Arial'; x.fillStyle = '#6a6388'; wrap(x, 'Tombol "Hubungi Kami" juga ada di menu samping setelah masuk.', 56, Y + 300, PW - 112, 34); }, 8),
    (() => { const c = document.createElement('canvas'); c.width = PW; c.height = PH2; const x = c.getContext('2d'); x.drawImage(cover, 0, 0); x.fillStyle = 'rgba(10,14,40,.82)'; x.fillRect(0, 0, PW, PH2);
      const gold = g === GAYA.c ? '#7df3ff' : '#e8c46a'; x.textAlign = 'center'; x.fillStyle = gold; x.font = '900 46px Archivo, Arial'; x.fillText('BUKU PANDUAN', PW / 2, PH2 / 2); x.font = '600 22px Archivo, Arial'; x.fillStyle = '#cfd6f5'; x.fillText('Disnaker Kab. Tanjung Jabung Barat', PW / 2, PH2 / 2 + 46); return c; })()
  ];
  return P;
}
export async function book3D({ W = 3.2, g = GAYA.a } = {}) {
  const H = W * PH2 / PW, SEG = 28, P = await pages(g), NL = P.length / 2;
  const G = new THREE.Group(), B = new THREE.Group(); G.add(B);
  const tex = (c, flip) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (flip) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; } return t; };
  const leaves = [];
  for (let i = 0; i < NL; i++) {
    const geo = new THREE.PlaneGeometry(W, H, SEG, 1); geo.translate(W / 2, 0, 0); const base = geo.attributes.position.array.slice();
    const isCover = i === 0 || i === NL - 1;
    const fM = new THREE.MeshStandardMaterial({ map: tex(P[i * 2]), roughness: isCover ? .35 : .85, metalness: isCover ? .2 : 0, side: THREE.FrontSide });
    const bM = new THREE.MeshStandardMaterial({ map: tex(P[i * 2 + 1], true), roughness: isCover ? .35 : .85, metalness: isCover ? .2 : 0, side: THREE.BackSide });
    const f = new THREE.Mesh(geo, fM), b = new THREE.Mesh(geo, bM); f.castShadow = true; f.receiveShadow = b.receiveShadow = true;
    const L = new THREE.Group(); L.add(f, b); B.add(L); leaves.push({ L, geo, base, a: 0, from: 0, to: 0, t0: -9, cur: -1 });
  }
  // tebal kertas di tepi (blok halaman krem) dan sampul keras
  const edgeM = new THREE.MeshStandardMaterial({ color: 0xefe6d2, roughness: .9 });
  const boardM = new THREE.MeshPhysicalMaterial({ color: g === GAYA.c ? 0x2a0f55 : 0x16204a, roughness: .4, clearcoat: .6, metalness: .2 });
  const goldM = new THREE.MeshStandardMaterial({ color: g === GAYA.c ? 0x7df3ff : 0xe8c46a, metalness: 1, roughness: .3, emissive: g === GAYA.c ? 0x2ad0ff : 0x000000, emissiveIntensity: .4 });
  const boardR = new THREE.Mesh(new RoundedBoxGeometry(W + .14, H + .16, .1, 2, .03), boardM); boardR.position.set(W / 2, 0, -.09); B.add(boardR);
  const boardL = boardR.clone(); boardL.position.x = -W / 2; B.add(boardL);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, H + .16, 16, 1, true, Math.PI, Math.PI), boardM); spine.position.z = -.09; B.add(spine);
  const blockR = new THREE.Mesh(new THREE.BoxGeometry(W - .04, H - .02, .1), edgeM); blockR.position.set(W / 2, 0, -.03); B.add(blockR);
  const blockL = blockR.clone(); blockL.position.x = -W / 2; B.add(blockL);
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(.12, 1.4), new THREE.MeshStandardMaterial({ color: 0xc0283c, roughness: .6, side: THREE.DoubleSide })); ribbon.position.set(.25, -H / 2 - .55, .02); B.add(ribbon);
  // alas melayang bercahaya + partikel debu emas
  const ped = new THREE.Group(); G.add(ped); ped.position.set(0, -H / 2 - 1.6, -.6);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, .35, 64), new THREE.MeshPhysicalMaterial({ color: 0x241a46, metalness: .6, roughness: .25, clearcoat: 1 })); ped.add(disc);
  const ringM = new THREE.MeshBasicMaterial({ color: g.glow, transparent: true, opacity: .8, blending: THREE.AdditiveBlending });
  const ringG = new THREE.Mesh(new THREE.TorusGeometry(2.75, .045, 8, 96), ringM); ringG.rotation.x = Math.PI / 2; ringG.position.y = .2; ped.add(ringG);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 5.5, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(g.glow) } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 vU;void main(){gl_FragColor=vec4(c,pow(1.-vU.y,2.)*.28);}' }));
  beam.position.y = 2.95; ped.add(beam);
  const NP = Q.weak ? 60 : 140, pp = new Float32Array(NP * 3), sp = []; for (let i = 0; i < NP; i++) { sp.push([Math.random() * 6.28, 1 + Math.random() * 2.2, Math.random() * 6, .4 + Math.random()]); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: g.glow, size: .07, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); ped.add(dust);
  // v9.2: lampu sorot khusus buku dihapus (bikin silau dan memicu kompilasi ulang saat buku muncul); halaman diberi cahaya sendiri yang lembut
  leaves.forEach(l => l.L.children.forEach(m => { m.material.emissive = new THREE.Color(0xffffff); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = .22; }));

  function shape(l, a) { // lengkung halaman: ujung tertinggal saat dibalik
    const c = -.9 * Math.sin(a), arr = l.geo.attributes.position.array, b = l.base;
    for (let i = 0; i < arr.length; i += 3) { const s = b[i]; let x, z; if (Math.abs(c) < 1e-3) { x = s * Math.cos(a); z = s * Math.sin(a); } else { const k = c / W; x = (Math.sin(a + k * s) - Math.sin(a)) / k; z = (Math.cos(a) - Math.cos(a + k * s)) / k; } arr[i] = x; arr[i + 2] = z; }
    l.geo.attributes.position.needsUpdate = true; l.geo.computeVertexNormals();
  }
  let turned = 0, timer = 0, closing = false, show = 0;
  const flip = (i, dir, t) => { const l = leaves[i]; l.from = l.a; l.to = dir > 0 ? Math.PI - .04 - i * .004 : .04 + (NL - i) * .004; l.t0 = t; l.dur = closing ? .7 : 1.25; };
  leaves.forEach((l, i) => { l.a = .04 + (NL - i) * .004; l.from = l.to = l.a; shape(l, l.a); });
  G.next = t => { if (closing) return; if (turned < NL - 1) { flip(turned, 1, t); turned++; } else { closing = true; } timer = 0; };
  G.userData.leaves = leaves; window.__book = G;
  G.update = (t, dt, on) => {
    show += ((on ? 1 : 0) - show) * Math.min(1, dt * 3);
    G.scale.setScalar(.001 + ease(show) * .999); G.visible = show > .01;
    B.position.y = Math.sin(t * 1.1) * .12; B.rotation.z = Math.sin(t * .6) * .02;
    if (on) { timer += dt; if (!closing && timer > 3) G.next(t); if (closing && timer > .35) { timer = 0; if (turned > 0) { turned--; flip(turned, -1, t); } else closing = false; } }
    leaves.forEach((l, i) => { const k = clamp01((t - l.t0) / (l.dur || 1)); const e = k < 1 ? ease(k) : 1; const a = l.from + (l.to - l.from) * e;
      if (Math.abs(a - l.cur) > 1e-4) { l.a = a; shape(l, a); l.cur = a; }
      l.L.position.z = (l.a > Math.PI / 2 ? i * .006 : (NL - i) * .006); });
    const lv = leaves[0].a > .3; boardL.visible = blockL.visible = lv; blockR.visible = leaves[NL - 1].a < Math.PI - .3;
    ringG.rotation.z = t * .5; ringM.opacity = .55 + Math.sin(t * 2) * .2;
    for (let i = 0; i < NP; i++) { const s = sp[i], y = ((t * s[3] * .35 + s[2]) % 6); const r = s[1] * (1 - y / 10); pp[i * 3] = Math.cos(s[0] + t * .2) * r; pp[i * 3 + 1] = y; pp[i * 3 + 2] = Math.sin(s[0] + t * .2) * r; }
    pg.attributes.position.needsUpdate = true;
  };
  return G;
}

// ---------- 4. Ikon 3D (gedung, pin peta, perisai centang, gembok, panah unggah) ----------
function ext(shape, d, bev = .06) { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .8, bevelSegments: 4, curveSegments: 18 }); g.center(); return g; }
export function iconMats(g) {
  return { main: new THREE.MeshPhysicalMaterial({ color: g.face1, metalness: g.metalFace ? 1 : .2, roughness: .2, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.3, emissive: g.neon ? g.glow : 0x000000, emissiveIntensity: g.neon ? .35 : 0 }),
    acc: new THREE.MeshPhysicalMaterial({ color: g.accent, metalness: .7, roughness: .25, clearcoat: 1, emissive: g.accent, emissiveIntensity: g.neon ? .9 : .25 }),
    glass: new THREE.MeshPhysicalMaterial({ color: g.glow, metalness: .3, roughness: .08, transparent: true, opacity: .72, clearcoat: 1, emissive: g.glow, emissiveIntensity: .35, side: THREE.DoubleSide, depthWrite: false }) };
}
function winTex(cols, rows, lit, frame) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = frame; x.fillRect(0, 0, 128, 256);
  const w = 128 / cols, h = 256 / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { x.fillStyle = Math.random() < .55 ? lit : '#1b2350'; x.fillRect(i * w + 3, j * h + 4, w - 6, h - 7); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function iconBuilding(M) {
  const G = new THREE.Group(), lit = '#' + M.main.color.getHexString();
  const wm = (c, r) => { const t = winTex(c, r, '#ffe9b8', '#2a2f5c'); return new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .45, roughness: .15, metalness: .3, clearcoat: 1 }); };
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3, 1.3), wm(4, 12)); t1.position.set(-.5, 1.6, 0); G.add(t1);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 1.1), wm(3, 8)); t2.position.set(.75, 1.15, .1); G.add(t2);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .8, 6), M.main); ant.position.set(-.5, 3.6, 0); G.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), M.acc); tip.position.set(-.5, 4, 0); G.add(tip);
  const cap2 = new THREE.Mesh(new RoundedBoxGeometry(1.3, .16, 1.3, 2, .05), M.main); cap2.position.set(.75, 2.25, .1); G.add(cap2);
  const cap = new THREE.Mesh(new RoundedBoxGeometry(1.5, .2, 1.5, 2, .06), M.acc); cap.position.set(-.5, 3.15, 0); G.add(cap);
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.8, .2, 1.8, 2, .08), M.main); base.position.y = -.05; G.add(base);
  G.children.forEach(m => m.castShadow = true); return G;
}
export function iconArrow(M) {
  const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(.8, .2); s.lineTo(.3, .2); s.lineTo(.3, -.8); s.lineTo(-.3, -.8); s.lineTo(-.3, .2); s.lineTo(-.8, .2); s.closePath();
  const m = new THREE.Mesh(ext(s, .35, .08), M.acc); m.castShadow = true; return m;
}
export function iconPin(M) {
  const s = new THREE.Shape(); s.absarc(0, .6, .8, Math.PI * -.18, Math.PI * 1.18, false); s.lineTo(0, -.9); s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, .6, .34, 0, Math.PI * 2, true); s.holes.push(hole);
  const m = new THREE.Mesh(ext(s, .4, .1), M.acc); m.castShadow = true; return m;
}
function shieldShape(sc = 1) { const s = new THREE.Shape(); s.moveTo(0, 1.1 * sc); s.bezierCurveTo(.5 * sc, .85 * sc, .9 * sc, .9 * sc, 1 * sc, .9 * sc); s.bezierCurveTo(1 * sc, -.1 * sc, .7 * sc, -.75 * sc, 0, -1.15 * sc); s.bezierCurveTo(-.7 * sc, -.75 * sc, -1 * sc, -.1 * sc, -1 * sc, .9 * sc); s.bezierCurveTo(-.9 * sc, .9 * sc, -.5 * sc, .85 * sc, 0, 1.1 * sc); return s; }
export function iconShieldCheck(M) {
  const G = new THREE.Group(); const sh = new THREE.Mesh(ext(shieldShape(), .35, .1), M.main); G.add(sh);
  const c = new THREE.Shape(); c.moveTo(-.5, .05); c.lineTo(-.15, -.3); c.lineTo(.55, .45); c.lineTo(.42, .58); c.lineTo(-.15, -.02); c.lineTo(-.37, .2); c.closePath();
  const ck = new THREE.Mesh(ext(c, .2, .05), M.acc); ck.position.z = .3; G.add(ck); G.children.forEach(m => m.castShadow = true); return G;
}
export function iconLock(M) {
  const G = new THREE.Group(); const sh = new THREE.Mesh(ext(shieldShape(1.3), .3, .1), M.glass); G.add(sh);
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.1, .85, .45, 3, .12), M.main); body.position.set(0, -.2, .35); G.add(body);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(.34, .09, 10, 24, Math.PI), M.acc); arc.position.set(0, .22, .35); G.add(arc);
  [-.34, .34].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .25, 10), M.acc); p.position.set(x, .12, .35); G.add(p); });
  const key = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .1, 12), M.acc); key.rotation.x = Math.PI / 2; key.position.set(0, -.15, .6); G.add(key);
  G.children.forEach(m => m.castShadow = true); return G;
}
// alas hologram bundar dengan cincin berputar
export function holoBase(g, r = 2.2) {
  const G = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, .25, 48), new THREE.MeshPhysicalMaterial({ color: 0x1d1538, metalness: .7, roughness: .25, clearcoat: 1 })); d.receiveShadow = true; G.add(d);
  const rm = new THREE.MeshBasicMaterial({ color: g.glow, transparent: true, opacity: .85, blending: THREE.AdditiveBlending });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, .035, 6, 80), rm); r1.rotation.x = Math.PI / 2; r1.position.y = .14; G.add(r1);
  const r2 = new THREE.Mesh(new THREE.RingGeometry(r * .55, r * .6, 64, 1, 0, Math.PI * 1.4), rm.clone()); r2.rotation.x = -Math.PI / 2; r2.position.y = .14; G.add(r2);
  G.update = t => { r2.rotation.z = t * .8; rm.opacity = .6 + Math.sin(t * 2.4) * .25; };
  return G;
}

// ---------- 5. Podium statistik 3D ----------
function labelTex(lines, { w = 512, h = 160, col = '#fff', sub = '#d8cfee', big = 54 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textAlign = 'center';
  x.fillStyle = 'rgba(14,9,30,.72)'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, Math.min(40, h / 2 - 4)); x.fill(); x.strokeStyle = 'rgba(214,200,255,.5)'; x.lineWidth = 3; x.stroke();
  x.fillStyle = col; x.font = '900 ' + big + 'px Archivo, Arial'; x.fillText(lines[0], w / 2, big + 6);
  if (lines[1]) { x.fillStyle = sub; x.font = '700 ' + Math.round(big * .55) + 'px Archivo, Arial'; x.fillText(lines[1], w / 2, big + 12 + big * .7); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function sprite(tex, w, h) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); s.scale.set(w, h, 1); return s; }
export function statsPodium(F, g, M3) {
  const G = new THREE.Group(), M = iconMats(g);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.6, .5, 96), new THREE.MeshPhysicalMaterial({ color: 0x1a1233, metalness: .7, roughness: .22, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.2 })); floor.position.y = .25; floor.receiveShadow = true; G.add(floor);
  const glowM = new THREE.MeshBasicMaterial({ color: g.glow, transparent: true, opacity: .9, blending: THREE.AdditiveBlending });
  const edge = new THREE.Mesh(new THREE.TorusGeometry(11.05, .06, 6, 120), glowM); edge.rotation.x = Math.PI / 2; edge.position.y = .5; G.add(edge);
  const bars = new THREE.Group(); G.add(bars); const kpi = new THREE.Group(); G.add(kpi);
  const c1 = new THREE.Color(g.bar1), c2 = new THREE.Color(g.bar2);
  let barL = [], kpiL = [], t0 = -9, on = 0;
  G.setData = d => {
    bars.clear(); kpi.clear(); barL = []; kpiL = [];
    const rows = d.rows.slice().sort((a, b) => b[1] - a[1]).slice(0, 8), n = rows.length, maxN = Math.max(1, ...rows.map(r => r[1]));
    rows.forEach((r, i) => { const a = (n === 1 ? 0 : (i / (n - 1) - .5)) * 2.5, R = 9.6; const p = r[2] / 100, hgt = .4 + (r[1] / maxN) * 3.6;
      const col = c1.clone().lerp(c2, p);
      const m = new THREE.MeshPhysicalMaterial({ color: col, metalness: .35, roughness: .2, clearcoat: 1, emissive: col, emissiveIntensity: .35, transparent: true, opacity: .95 });
      const b = new THREE.Mesh(new RoundedBoxGeometry(.85, 1, .85, 2, .08), m); b.castShadow = true; b.geometry.translate(0, .5, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(.9, .08, .9), glowM);
      const holder = new THREE.Group(); holder.position.set(Math.sin(a) * R, .5, -Math.cos(a) * R + 3); holder.rotation.y = -a; holder.add(b, cap); bars.add(holder);
      const lab = sprite(labelTex([r[2] + '%', r[0].toUpperCase()], { big: 66, h: 150, w: 440, sub: '#e9e1ff' }), 2.5, .85); holder.add(lab);
      barL.push({ b, cap, lab, h: hgt, i }); });
    const K = [[String(d.total), 'PERUSAHAAN', iconBuilding], [String(d.kec), 'KECAMATAN', iconPin], [d.verif + '%', 'TERVERIFIKASI', iconShieldCheck]];
    K.forEach(([num, lbl, icon], i) => { const x = (i - 1) * 6; const H = new THREE.Group(); H.position.set(x, .5, 3.4); kpi.add(H);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, .6, 48), new THREE.MeshPhysicalMaterial({ color: 0x2a2050, metalness: .6, roughness: .25, clearcoat: 1 })); ped.position.y = .3; ped.receiveShadow = true; H.add(ped);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.65, .04, 6, 64), glowM); ring.rotation.x = Math.PI / 2; ring.position.y = .62; H.add(ring);
      const ic = icon(M); ic.scale.setScalar(icon === iconBuilding ? .65 : .9); ic.position.y = icon === iconBuilding ? 1 : 2.1; H.add(ic);
      const tx = text3D(F, num, { size: 1.5, depth: .55, mats: M3, align: 'center' }); tx.position.set(0, .75, 1.9); tx.rotation.x = -.25; H.add(tx);
      const lab = sprite(labelTex([lbl], { big: 40, h: 72, w: 400 }), 3, .54); lab.position.set(0, .45, 2.75); H.add(lab);
      kpiL.push({ H, ic, tx, lab, i }); });
    t0 = -9;
  };
  G.update = (t, dt, show) => {
    on += ((show ? 1 : 0) - on) * Math.min(1, dt * 2.5); if (show && t0 < 0) t0 = t; if (!show && on < .02) t0 = -9;
    const k = t0 < 0 ? 0 : t - t0;
    barL.forEach(o => { const e = ease(clamp01((k - .2 - o.i * .07) / 1.2)); const hh = Math.max(.001, o.h * e); o.b.scale.y = hh; o.cap.position.y = hh + .04; o.lab.position.y = hh + .85; o.lab.material.opacity = e; o.b.material.emissiveIntensity = .3 + Math.sin(t * 2 + o.i) * .08; });
    kpiL.forEach(o => { const e = clamp01((k - o.i * .25) / 1.1), b = e < 1 ? backOut(e) : 1; o.H.scale.setScalar(Math.max(.001, b));
      o.ic.rotation.y = t * .7 + o.i; o.ic.position.y = (o.i === 0 ? 1 : 2.1) + Math.sin(t * 1.3 + o.i) * .12;
      o.tx.userData.letters.forEach((l, j) => { const q = clamp01((k - .5 - o.i * .25 - j * .08) / .7); l.rotation.x = (1 - ease(q)) * -Math.PI; l.scale.setScalar(Math.max(.001, ease(q))); }); });
    edge.rotation.z = t * .1; glowM.opacity = .65 + Math.sin(t * 1.7) * .2;
  };
  return G;
}

// ---------- 6. Jaringan data antar gedung (fitur terintegrasi) ----------
export function network(S, hub, tops, g) {
  const G = new THREE.Group(); S.add(G); const lines = [], pulses = [];
  const lm = new THREE.MeshBasicMaterial({ color: g.glow, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false });
  const pm = new THREE.MeshBasicMaterial({ color: 0xffffff }); const pgeo = new THREE.SphereGeometry(.7, 10, 8);
  tops.forEach((p, i) => { const a = new THREE.Vector3(...hub), b = new THREE.Vector3(...p); const m = a.clone().lerp(b, .5); m.y = Math.max(a.y, b.y) + a.distanceTo(b) * .25;
    const cv = new THREE.QuadraticBezierCurve3(a, m, b); const tube = new THREE.Mesh(new THREE.TubeGeometry(cv, 40, .14, 6), lm); G.add(tube);
    const node = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 10), lm); node.position.copy(b); G.add(node);
    for (let k = 0; k < 2; k++) { const s = new THREE.Mesh(pgeo, pm); G.add(s); pulses.push({ s, cv, o: k * .5 + i * .13, sp: .25 + (i % 3) * .07 }); } });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), new THREE.MeshBasicMaterial({ color: g.glow, wireframe: true })); core.position.set(...hub); G.add(core);
  return { G, update(t, vis) { G.visible = vis > .01; lm.opacity = .55 * vis; pulses.forEach(p => { p.s.position.copy(p.cv.getPoint((t * p.sp + p.o) % 1)); p.s.scale.setScalar(vis); }); core.rotation.set(t * .3, t * .5, 0); } };
}
