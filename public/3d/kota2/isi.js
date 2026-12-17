// Kendaraan, orang, plaza kantor Disnaker.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { R } from './tekstur.js?v=99';
import { ST, PITCH, BLOCK, N } from './kota.js?v=99';

const LIM = (N + .5) * PITCH + 20;
const PAINT = [0xf2f2f0, 0xf2f2f0, 0xc9ccd1, 0xc9ccd1, 0x1d1f22, 0x1d1f22, 0x50555c, 0x8e1b1b, 0x1d3f75, 0x6b6f4a, 0xb7a58a, 0x23444f];

// profil sisi kendaraan (x = panjang, y = tinggi), lalu di-extrude selebar mobil
const PROF = {
  sedan: { L: 4.6, W: 1.8, body: [[0, .35], [0, .75], [.25, .95], [1.2, 1.0], [1.85, 1.42], [3.1, 1.45], [3.85, 1.05], [4.6, .95], [4.6, .4], [4.4, .3], [.2, .3]], glass: [[1.3, 1.02], [1.9, 1.38], [3.05, 1.40], [3.7, 1.04]] },
  mpv: { L: 4.4, W: 1.75, body: [[0, .35], [0, .85], [.3, 1.05], [.95, 1.12], [1.5, 1.68], [4.25, 1.72], [4.4, 1.5], [4.4, .4], [4.2, .3], [.2, .3]], glass: [[1.0, 1.15], [1.55, 1.62], [4.2, 1.64], [4.33, 1.2]] },
  suv: { L: 4.8, W: 1.9, body: [[0, .45], [0, .98], [.3, 1.15], [1.05, 1.22], [1.6, 1.8], [4.5, 1.82], [4.8, 1.55], [4.8, .5], [4.6, .4], [.2, .4]], glass: [[1.12, 1.25], [1.65, 1.74], [4.45, 1.75], [4.7, 1.3]] },
  bus: { L: 11, W: 2.5, body: [[0, .45], [0, 3.1], [.2, 3.3], [10.8, 3.3], [11, 3.1], [11, .45], [10.8, .35], [.2, .35]], glass: [[.25, 1.6], [.25, 2.95], [10.75, 2.95], [10.75, 1.6]] },
  truk: { L: 6.5, W: 2.1, body: [[0, .5], [0, 2.4], [.15, 2.55], [1.8, 2.55], [1.9, 3.0], [6.4, 3.0], [6.5, 2.9], [6.5, .55], [6.3, .45], [.2, .45]], glass: [[.08, 1.5], [.1, 2.35], [1.6, 2.35], [1.65, 1.5]] },
};
function extr(pts, W, x0) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(2 * x0 - p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 2, curveSegments: 4 }); g.translate(-x0, 0, -W / 2); return g.toNonIndexed(); }
function kendaraan(type) {
  const P = PROF[type], L = P.L, W = P.W;
  const body = extr(P.body, W, L / 2);
  const glass = extr(P.glass, W + .04, L / 2);
  const wr = type === 'bus' || type === 'truk' ? .5 : .34;
  const wx = type === 'bus' ? [-L / 2 + 2, L / 2 - 2.5] : type === 'truk' ? [-L / 2 + 1.2, L / 2 - 1.3] : [-L / 2 + .85, L / 2 - .9];
  const wheels = []; for (const x of wx) for (const z of [-W / 2 + .1, W / 2 - .1]) { const g = new THREE.CylinderGeometry(wr, wr, .26, 14).toNonIndexed(); g.rotateX(Math.PI / 2); g.translate(x, wr, z); wheels.push(g); }
  const lamps = []; for (const z of [-W / 2 + .3, W / 2 - .3]) { const f = new THREE.BoxGeometry(.06, .14, .36).toNonIndexed(); f.translate(L / 2 + .04, type === 'bus' ? .9 : .72, z); lamps.push(f); }
  const tails = []; for (const z of [-W / 2 + .3, W / 2 - .3]) { const f = new THREE.BoxGeometry(.06, .16, .32).toNonIndexed(); f.translate(-L / 2 - .04, type === 'bus' ? .9 : .8, z); tails.push(f); }
  return { body, glass, wheel: mergeGeometries(wheels), lamp: mergeGeometries(lamps), tail: mergeGeometries(tails), L };
}

export function lalulintas(S, ferrari, count) {
  const M = {
    paint: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .55, roughness: .32, clearcoat: 1, clearcoatRoughness: .08 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1015, metalness: .2, roughness: .05, envMapIntensity: 1.6 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .9 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: .3 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x5a0000, emissive: 0xff1a10, emissiveIntensity: .3 }),
  };
  const types = { sedan: .34, mpv: .3, suv: .18, bus: .06, truk: .07, ferrari: .05 }; if (!ferrari) { types.sedan += types.ferrari; delete types.ferrari; }
  const cars = [];
  // jalur kiri (Indonesia): arah +x di z+ ... dua lajur per arah
  for (let i = 0; i < count; i++) {
    let r = R(), t = 'sedan'; for (const k in types) { if ((r -= types[k]) < 0) { t = k; break; } }
    const ax = R() < .5 ? 'x' : 'z', line = ST[(R() * ST.length) | 0], dir = R() < .5 ? 1 : -1, lane = R() < .5 ? 1.9 : 5.4;
    cars.push({ t, ax, line, dir, off: dir * lane * (ax === 'x' ? 1 : -1), p: (R() * 2 - 1) * LIM, v: (t === 'bus' || t === 'truk' ? 8 : 11) + R() * 5, color: PAINT[(R() * PAINT.length) | 0] });
  }
  const groups = {};
  for (const t of Object.keys(types)) { const list = cars.filter(c => c.t === t); if (!list.length) continue; groups[t] = list; }
  const IM = [];
  const col = new THREE.Color();
  for (const t in groups) {
    const list = groups[t];
    if (t === 'ferrari') {
      if (!ferrari) { list.forEach(c => c.t = 'sedan'); continue; }
      ferrari.forEach(({ geo, mat, paint }) => { const im = new THREE.InstancedMesh(geo, paint ? M.paint : mat, list.length); im.castShadow = true; im.userData.list = list; if (paint) list.forEach((c, k) => im.setColorAt(k, col.set([0xb3121b, 0xf5c400, 0x111111, 0xf2f2f2][k % 4]))); IM.push(im); S.add(im); });
      continue;
    }
    const V = kendaraan(t);
    for (const [part, m] of [['body', M.paint], ['glass', M.glass], ['wheel', M.tire], ['lamp', M.lamp], ['tail', M.tail]]) {
      const im = new THREE.InstancedMesh(V[part], m, list.length); im.castShadow = part === 'body'; im.userData.list = list;
      if (part === 'body') list.forEach((c, k) => im.setColorAt(k, col.set(t === 'bus' ? [0x1f5fa8, 0xd8d8d8, 0xc0392b][k % 3] : c.color)));
      IM.push(im); S.add(im);
    }
  }
  // gabungkan sedan pengganti ferrari bila model tidak ada
  const o = new THREE.Object3D();
  function update(dt) {
    for (const c of cars) { c.p += c.v * c.dir * dt; if (c.p > LIM) c.p = -LIM; if (c.p < -LIM) c.p = LIM; }
    for (const im of IM) {
      im.userData.list.forEach((c, k) => {
        if (c.ax === 'x') { o.position.set(c.p, 0, c.line + c.off); o.rotation.set(0, c.dir > 0 ? 0 : Math.PI, 0); }
        else { o.position.set(c.line + c.off, 0, c.p); o.rotation.set(0, c.dir > 0 ? -Math.PI / 2 : Math.PI / 2, 0); }
        o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  }
  update(0); IM.forEach(im => im.computeBoundingSphere && (im.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9999)));
  return { update, M };
}

// gabung model ferrari per material, dinormalkan panjang 4.5 m, depan ke +x
export function siapkanFerrari(gltf) {
  const root = gltf.scene; root.updateMatrixWorld(true);
  const by = new Map();
  root.traverse(o => { if (!o.isMesh) return; const m = o.material; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const gg = g.index ? g.toNonIndexed() : g; if (!by.has(m)) by.set(m, []); by.get(m).push(gg); });
  const out = []; const bb = new THREE.Box3();
  for (const [m, gs] of by) { const g = mergeGeometries(gs); out.push({ geo: g, mat: m, paint: /Body_Color/.test(m.name) }); g.computeBoundingBox(); bb.union(g.boundingBox); }
  const size = bb.getSize(new THREE.Vector3()), long = size.x > size.z ? 'x' : 'z', s = 4.5 / Math.max(size.x, size.z);
  for (const o of out) { o.geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); o.geo.scale(s, s, s); if (long === 'z') o.geo.rotateY(Math.PI / 2); }
  return out;
}

// ---------- orang (model Michelle + animasi jalan dari Xbot) ----------
// gerak Xbot dipasang ke model Michelle: simpul 'Character' bawaan diputar 90°, jadi orang tampak rebah. Luruskan.
export function tegak(m) { m.children.forEach(c => { if (Math.abs(c.rotation.x - Math.PI / 2) < .02) c.rotation.x = 0; }); return m; }
export function warga(S, michelle, clips, count) {
  const walk = clips.find(c => c.name === 'walk'), idle = clips.find(c => c.name === 'idle') || walk;
  const strip = c => { const k = c.clone(); k.tracks = k.tracks.filter(t => !/Hips\.position/.test(t.name)); return k; };
  const W = strip(walk), I = strip(idle);
  const base = michelle.scene; const bb = new THREE.Box3().setFromObject(base); const sc = 1.66 / (bb.max.y - bb.min.y);
  const TINT = [0xffffff, 0xe8d8c8, 0xc8d8f0, 0xf0d0d0, 0xd8f0d8, 0xbfbfbf, 0xfff0c8];
  const ppl = [];
  for (let i = 0; i < count; i++) {
    const m = SkeletonUtils.clone(base); m.scale.setScalar(sc * (.94 + R() * .1));
    tegak(m);
    m.traverse(o => { if (o.isSkinnedMesh || o.isMesh) { o.castShadow = true; o.frustumCulled = false; o.material = o.material.clone(); o.material.color.set(TINT[i % TINT.length]); } });
    const mixer = new THREE.AnimationMixer(m);
    // pejalan di trotoar
    const i0 = ((R() * (2 * N + 1)) | 0) - N, j0 = ((R() * (2 * N + 1)) | 0) - N, cx = i0 * PITCH, cz = j0 * PITCH, side = R() < .5 ? -1 : 1, ax = R() < .5 ? 'x' : 'z';
    const lane = BLOCK / 2 - 2.6 - R() * 1.2, dir = R() < .5 ? 1 : -1, still = R() < .15;
    const a = mixer.clipAction(still ? I : W); a.time = R() * 2; a.timeScale = .9 + R() * .2; a.play();
    const p = { m, mixer, cx, cz, side, ax, lane, dir, still, t: (R() - .5) * (BLOCK - 8), v: 1.25 + R() * .3 };
    S.add(m); ppl.push(p);
  }
  function update(dt) {
    for (const p of ppl) {
      p.mixer.update(dt);
      if (!p.still) { p.t += p.v * p.dir * dt; if (Math.abs(p.t) > BLOCK / 2 - 4) { p.dir *= -1; p.t = Math.sign(p.t) * (BLOCK / 2 - 4); } }
      if (p.ax === 'x') { p.m.position.set(p.cx + p.t, .18, p.cz + p.side * p.lane); p.m.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else { p.m.position.set(p.cx + p.side * p.lane, .18, p.cz + p.t); p.m.rotation.y = p.dir > 0 ? 0 : Math.PI; }
    }
  }
  update(0);
  return { update, ppl };
}

// ---------- kantor Disnaker + plaza ----------
export function plaza(S, logoTex) {
  const putih = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: .55 });
  const abu = new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: .7 });
  const atap = new THREE.MeshStandardMaterial({ color: 0x7c2f22, roughness: .6 });
  const kaca = new THREE.MeshPhysicalMaterial({ color: 0x1b2a33, metalness: .3, roughness: .06, envMapIntensity: 1.5, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const G = { putih: [], abu: [], atap: [], kaca: [] };
  const b = (k, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y + h / 2, z); G[k].push(g); };
  const zc = -10;
  // tangga + lantai dasar
  for (let s = 0; s < 6; s++) b('abu', 46 - s * .6, .3, 26 - s * .5, 0, .18 + s * .3, zc + 2 - s * .25);
  const y0 = 2;
  b('putih', 40, 10, 18, 0, y0, zc - 2); // badan
  b('kaca', 34, 7, .2, 0, y0 + 1.5, zc + 7.05); // kaca depan
  b('putih', 44, 1.2, 22, 0, y0 + 10, zc - 1); // lis atap
  // atap limas
  const roof = new THREE.ConeGeometry(25, 6, 4, 1); roof.rotateY(Math.PI / 4); roof.scale(1, 1, 22 / 44 * 1.0); roof.translate(0, y0 + 11.2 + 3, zc - 1); G.atap.push(roof.toNonIndexed());
  // portiko + 8 kolom
  b('putih', 18, 1.4, 6, 0, y0 + 8.6, zc + 9.5);
  for (let i = 0; i < 8; i++) { const g = new THREE.CylinderGeometry(.42, .5, 8.6, 16).toNonIndexed(); g.translate(-7.7 + i * 2.2, y0 + 4.3, zc + 11.6); G.putih.push(g); }
  const ped = new THREE.ConeGeometry(10.5, 3, 4, 1); ped.rotateY(Math.PI / 4); ped.scale(1, 1, .28); ped.translate(0, y0 + 10 + 1.5, zc + 9.5); G.putih.push(ped.toNonIndexed());
  for (const k in G) { const m = new THREE.Mesh(mergeGeometries(G[k]), { putih, abu, atap, kaca }[k]); m.castShadow = m.receiveShadow = true; S.add(m); }
  // logo di portiko
  if (logoTex) { logoTex.colorSpace = THREE.SRGBColorSpace; const L = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.6), new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, roughness: .5 })); L.position.set(0, y0 + 11.6, zc + 12.65); S.add(L); }
  // papan nama
  const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#f1ede4'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#5b4a2a'; g.font = '700 46px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DINAS TENAGA KERJA', 512, 50);
  const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace;
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(16, 1.5), new THREE.MeshStandardMaterial({ map: tt, roughness: .6 })); nm.position.set(0, y0 + 9.3, zc + 12.52); S.add(nm);
  // tiang bendera
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 16, 8), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: .8, roughness: .3 })); pole.position.set(0, 8.2, 22); pole.castShadow = true; S.add(pole);
  const fg = new THREE.PlaneGeometry(3.6, 2.4, 18, 6), fc = document.createElement('canvas'); fc.width = 4; fc.height = 4; const fx = fc.getContext('2d'); fx.fillStyle = '#d0141c'; fx.fillRect(0, 0, 4, 2); fx.fillStyle = '#fafafa'; fx.fillRect(0, 2, 4, 2);
  const ft = new THREE.CanvasTexture(fc); ft.magFilter = THREE.NearestFilter; ft.colorSpace = THREE.SRGBColorSpace;
  const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: .8 })); flag.position.set(1.85, 14.8, 22); flag.castShadow = true; S.add(flag);
  const fp = fg.attributes.position, f0 = Float32Array.from(fp.array);
  // air mancur
  const rim = new THREE.Mesh(new THREE.TorusGeometry(6, .35, 10, 48), abu); rim.rotation.x = -Math.PI / 2; rim.position.set(0, .5, 32); S.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshPhysicalMaterial({ color: 0x1d4d5c, roughness: .04, metalness: .1, envMapIntensity: 1.6, transparent: true, opacity: .92 })); water.rotation.x = -Math.PI / 2; water.position.set(0, .45, 32); S.add(water);
  const jets = []; for (let i = 0; i < 8; i++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(.04, .12, 2.6, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: .55, emissive: 0x9fd8ff, emissiveIntensity: .2, depthWrite: false })); const a = i / 8 * 6.28; j.position.set(Math.cos(a) * 3.6, 1.7, 32 + Math.sin(a) * 3.6); S.add(j); jets.push(j); }
  return {
    kaca, update(t) {
      for (let i = 0; i < fp.count; i++) { const x = f0[i * 3] + 1.8; fp.setZ(i, Math.sin(x * 2.2 - t * 5) * .14 * (x / 3.6)); } fp.needsUpdate = true; fg.computeVertexNormals();
      jets.forEach((j, k) => j.scale.y = .85 + Math.sin(t * 3 + k) * .15);
    }
  };
}
