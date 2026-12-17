// Monumen ikon 3D di dalam kota: ikon emas besar di atas prasasti, teks 3D timbul di muka prasasti.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const ISI = [
  { ik: 'logo', l1: ['DATA PENERAPAN', 'TATA KELOLA KERJA'], l2: 'DINAS TENAGA KERJA KAB. TANJUNG JABUNG BARAT', x: .5, hero: true },
  { ik: 'gedung', l1: ['ISI SENDIRI'], l2: 'PROFIL & DOKUMEN, KAPAN SAJA' },
  { ik: 'perisai', l1: ['AMAN'], l2: 'MASUK DENGAN GOOGLE' },
  { ik: 'jaringan', l1: ['TERHUBUNG'], l2: 'SATU SISTEM, REKAP KE EXCEL' },
  { ik: 'buku', l1: ['PANDUAN'], l2: '5 LANGKAH MUDAH' },
  { ik: 'grafik', l1: ['STATISTIK'], l2: 'DATA PERUSAHAAN TERKINI', angka: ['128', '13', '76%'] },
];

const emas = new THREE.MeshPhysicalMaterial({ color: 0xf0c868, metalness: 1, roughness: .2, clearcoat: .8, clearcoatRoughness: .1 });
const emasGelap = new THREE.MeshStandardMaterial({ color: 0x9a6a22, metalness: 1, roughness: .35 });
const navy = new THREE.MeshPhysicalMaterial({ color: 0x0f1d45, metalness: .3, roughness: .3, clearcoat: 1, clearcoatRoughness: .15 });
const putih = new THREE.MeshStandardMaterial({ color: 0xf3efe3, roughness: .7 });
const kaca = new THREE.MeshPhysicalMaterial({ color: 0x6fdcff, metalness: .1, roughness: .05, emissive: 0x2a8fbf, emissiveIntensity: .4 });

function teks(font, str, size, mats = [emas, emasGelap]) {
  const g = new TextGeometry(str, { font, size, depth: size * .28, curveSegments: 5, bevelEnabled: true, bevelThickness: size * .05, bevelSize: size * .035, bevelSegments: 2 });
  g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, 0);
  const m = new THREE.Mesh(g, mats); m.castShadow = true; m.userData.w = b.max.x - b.min.x; return m;
}

// ikon berukuran ±1 (tinggi ~2), dasar di y=0
function ikon(k, font, logoTex, angka) {
  const G = new THREE.Group(); const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };
  if (k === 'logo') {
    const d = add(new THREE.CylinderGeometry(1.1, 1.1, .22, 64), emas, 0, 1.15, 0); d.rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(1.1, .07, 12, 64), emasGelap, 0, 1.15, 0);
    if (logoTex) { const mm = new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, roughness: .4, metalness: .2 }); for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.52), mm); f.position.set(0, 1.15, s * .125); if (s < 0) f.rotation.y = Math.PI; G.add(f); } }
  }
  if (k === 'gedung') {
    add(new THREE.BoxGeometry(.8, 2.1, .8), navy, -.3, 1.05, 0); add(new THREE.BoxGeometry(.66, 1.35, .66), navy, .52, .675, .15);
    for (let r = 0; r < 7; r++) add(new THREE.BoxGeometry(.84, .05, .84), emas, -.3, .25 + r * .27, 0);
    for (let r = 0; r < 4; r++) add(new THREE.BoxGeometry(.7, .05, .7), emas, .52, .25 + r * .3, .15);
    add(new THREE.BoxGeometry(.9, .08, .9), emas, -.3, 2.12, 0); add(new THREE.CylinderGeometry(.02, .02, .5, 6), emas, -.3, 2.4, 0);
  }
  if (k === 'perisai') {
    const s = new THREE.Shape(); s.moveTo(0, 1.05); s.lineTo(.9, .7); s.quadraticCurveTo(.9, -.55, 0, -1.1); s.quadraticCurveTo(-.9, -.55, -.9, .7); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 4, curveSegments: 16 }); g.translate(0, 1.15, -.15); add(g, emas);
    add(new RoundedBoxGeometry(.72, .58, .22, 3, .06), navy, 0, .95, .26); const a = add(new THREE.TorusGeometry(.24, .07, 12, 24, Math.PI), navy, 0, 1.24, .26);
    add(new THREE.CylinderGeometry(.07, .07, .1, 12), emas, 0, .98, .38).rotation.x = Math.PI / 2;
  }
  if (k === 'jaringan') {
    const P = [[0, 1.1, 0], [-1, 1.7, .3], [1, 1.75, -.3], [-.9, .45, -.3], [.95, .5, .3], [0, 2.2, -.2]];
    P.forEach((p, i) => add(new THREE.SphereGeometry(i ? .2 : .36, 24, 16), i ? kaca : emas, ...p));
    P.slice(1).forEach(p => { const v = new THREE.Vector3(...p).sub(new THREE.Vector3(...P[0])), l = v.length(); const c = add(new THREE.CylinderGeometry(.045, .045, l, 8), emas); c.position.set(...P[0]).addScaledVector(v, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); });
  }
  if (k === 'buku') {
    for (const sd of [-1, 1]) {
      const c = add(new RoundedBoxGeometry(1.05, 1.5, .07, 2, .03), navy, sd * .52, 1.05, 0); c.rotation.y = sd * -.38; c.position.z = .2;
      for (let p = 0; p < 3; p++) { const pg = add(new THREE.BoxGeometry(.95, 1.38, .03), putih, sd * (.47 - p * .02), 1.05, .26 + p * .035); pg.rotation.y = sd * (-.38 + p * .05); }
    }
    add(new THREE.CylinderGeometry(.06, .06, 1.52, 12), emas, 0, 1.05, .05);
  }
  if (k === 'grafik') {
    const H = [.7, 1.2, 1.75]; H.forEach((h, i) => { const x = (i - 1) * .75; add(new RoundedBoxGeometry(.52, h, .52, 3, .05), i === 2 ? emas : navy, x, h / 2, 0); add(new THREE.BoxGeometry(.56, .06, .56), emas, x, h, 0);
      if (font && angka) { const t = teks(font, angka[i], .4); t.position.set(x, h + .1, 0); G.add(t); } });
  }
  return G;
}

export async function buatIkon(S, spots, logoTex, angka) {
  if (angka) ISI[5].angka = angka;
  const font = await new FontLoader().loadAsync('fonts-archivo-black.json');
  const list = ISI.map((I, k) => {
    const sp = spots[k], Wm = sp.w, G0 = new THREE.Vector3(sp.x, 0, sp.z);
    const root = new THREE.Group(); root.position.copy(G0); root.position.y = .18;
    root.rotation.y = sp.yaw; // menghadap kamera
    // teks
    const lines = I.l1.map(s => teks(font, s, 1)); const sub = teks(font, I.l2, 1, [emas, emasGelap]);
    const maxW = Math.max(...lines.map(l => l.userData.w)), sc = (Wm * .86) / maxW, subSc = Math.min(sc * .42, (Wm * .86) / sub.userData.w);
    const lh = sc * 1.25, subH = subSc * 1.5, pad = sc * .45;
    const blockH = pad * 2 + lines.length * lh + subH, blockD = Wm * .22;
    // prasasti (alas + badan + lis emas)
    const base = new THREE.Mesh(new RoundedBoxGeometry(Wm * 1.08, Wm * .05, blockD * 1.35, 3, Wm * .015), emasGelap); base.position.y = Wm * .025; base.castShadow = base.receiveShadow = true;
    const body = new THREE.Mesh(new RoundedBoxGeometry(Wm, blockH, blockD, 4, Wm * .02), navy); body.position.y = Wm * .05 + blockH / 2; body.castShadow = body.receiveShadow = true;
    const lis = new THREE.Mesh(new RoundedBoxGeometry(Wm * 1.04, Wm * .03, blockD * 1.12, 3, Wm * .01), emas); lis.position.y = Wm * .05 + blockH + Wm * .015;
    root.add(base, body, lis);
    const faceZ = blockD / 2 - sc * .05;
    let y = Wm * .05 + blockH - pad - lh * .82;
    lines.forEach(l => { l.scale.setScalar(sc); l.position.set(0, y, faceZ); root.add(l); y -= lh; });
    sub.scale.setScalar(subSc); sub.position.set(0, Wm * .05 + pad * .7, faceZ); root.add(sub);
    // ikon di atas prasasti
    const ic = ikon(I.ik, font, logoTex, I.angka);
    let isz = Wm * .3, hold = null, ring2 = null, ring;
    if (sp.ikon) { // ikon dilepas dari prasasti, melayang di tempat lain (logo di atas atap kantor Dinas)
      isz = sp.ikon.s; hold = new THREE.Group(); hold.position.set(...sp.ikon.p); hold.rotation.y = sp.ikon.yaw ?? sp.yaw;
      ic.scale.setScalar(isz); hold.add(ic);
      ring = new THREE.Mesh(new THREE.TorusGeometry(isz * 1.35, isz * .05, 12, 80), kaca); ring.rotation.x = Math.PI / 2; ring.position.y = isz * .05; hold.add(ring);
      ring2 = new THREE.Mesh(new THREE.TorusGeometry(isz * 1.55, isz * .035, 12, 96), emas); ring2.position.y = isz * 1.15; hold.add(ring2);
      hold.scale.setScalar(.001); hold.visible = false; S.add(hold);
    } else {
      ic.scale.setScalar(isz);
      const top = Wm * .08 + blockH; ic.position.y = top + isz * .25; root.add(ic);
      // cincin cahaya di bawah ikon
      ring = new THREE.Mesh(new THREE.TorusGeometry(isz * 1.25, isz * .04, 10, 64), kaca); ring.rotation.x = Math.PI / 2; ring.position.y = top + isz * .12; root.add(ring);
    }
    root.scale.setScalar(.001); root.visible = false; S.add(root);
    return { root, ic, ring, ring2, hold, a: 0, y0: ic.position.y, isz, spin: I.ik !== 'grafik', pelan: !!hold };
  });
  return {
    // ganti ikon sederhana dengan benda asli (mis. buku panduan 3D yang halamannya dibalik)
    pasang(k, obj, { sc = 1, y = 1.1 } = {}) { const o = list[k]; o.ic.children.forEach(c => c.visible = false); const h = new THREE.Group(); h.scale.setScalar(sc); h.position.y = y; h.add(obj); o.ic.add(h); o.spin = false; o.diam = true; o.obj = obj; },
    update(sec, dt, t) {
      list.forEach((o, k) => {
        const tgt = k === sec ? 1 : 0; o.a += (tgt - o.a) * Math.min(1, dt * (tgt ? 2.2 : 4));
        o.root.visible = o.a > .01; if (o.hold) o.hold.visible = o.root.visible; if (!o.root.visible) return;
        const e = 1 - Math.pow(1 - o.a, 3); o.root.scale.set(e, e, e);
        if (o.hold) { o.hold.visible = true; o.hold.scale.set(e, e, e); if (o.ring2) { o.ring2.rotation.y = t * .8; o.ring2.rotation.x = Math.sin(t * .5) * .35; } }
        o.ic.rotation.y = o.spin ? t * (o.pelan ? .45 : .7) : o.diam ? Math.sin(t * .4) * .12 : Math.sin(t * .6) * .5;
        if (o.obj && o.obj.update) o.obj.update(t, dt, k === sec && o.a > .6); o.ic.position.y = o.y0 + Math.sin(t * 1.5) * o.isz * .08;
        o.ring.rotation.z = t * .5;
      });
    }
  };
}
