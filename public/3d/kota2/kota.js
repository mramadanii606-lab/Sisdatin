// Kota realistis (referensi): gedung PBR, jalan bermarka, trotoar, lampu, pohon, mobil, orang.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fasad, aspal, paving, daun, genangan, R } from './tekstur.js?v=96';

export const KOSONG = new Set(['-1,0', '1,-1', '-1,1', '1,1']);
export const PITCH = 86, BLOCK = 70, N = 3; // blok -3..3
export const ST = []; for (let i = -N - 1; i <= N; i++) ST.push((i + .5) * PITCH); // garis tengah jalan
const LIM = (N + .5) * PITCH;

// ---------- dinding dengan UV per meter ----------
function walls(x, z, w, d, y0, h, tw, th, ou, ov) {
  const P = [], U = [], Nn = [];
  const faces = [
    [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [0, 0, 1], w],
    [[x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [1, 0, 0], d],
    [[x + w / 2, z - d / 2], [x - w / 2, z - d / 2], [0, 0, -1], w],
    [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [-1, 0, 0], d]];
  let acc = ou;
  for (const [a, b, n, L] of faces) {
    const u0 = acc / tw, u1 = (acc + L) / tw, v0 = ov, v1 = ov + h / th; acc += L;
    const q = [[a[0], y0, a[1], u0, v0], [b[0], y0, b[1], u1, v0], [b[0], y0 + h, b[1], u1, v1], [a[0], y0, a[1], u0, v0], [b[0], y0 + h, b[1], u1, v1], [a[0], y0 + h, a[1], u0, v1]];
    for (const v of q) { P.push(v[0], v[1], v[2]); U.push(v[3], v[4]); Nn.push(...n); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y + h / 2, z); return g; };
const cyl = (r0, r1, h, x, y, z, s = 12) => { const g = new THREE.CylinderGeometry(r0, r1, h, s).toNonIndexed(); g.translate(x, y + h / 2, z); return g; };

export function buatKota(S, opt = {}) {
  const lite = !!opt.lite;
  const TT = { kaca: fasad('kaca'), kaca2: fasad('kaca'), beton: fasad('beton'), hunian: fasad('hunian'), toko: fasad('toko') };
  const mats = {};
  const night = [];
  function facadeMat(k, glass) {
    const t = TT[k];
    const m = new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.rough, metalnessMap: t.metal, roughness: glass ? .9 : 1, metalness: glass ? 1 : .55, emissiveMap: t.emis, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: glass ? 1.25 : .8 });
    night.push(m); return m;
  }
  mats.kaca = facadeMat('kaca', true); mats.kaca2 = facadeMat('kaca2', true); mats.beton = facadeMat('beton'); mats.hunian = facadeMat('hunian'); mats.toko = facadeMat('toko');
  mats.atap = new THREE.MeshStandardMaterial({ color: 0x8d8a85, roughness: .95 });
  mats.logam = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: .35, metalness: .9 });
  mats.putih = new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: .6 });
  const G = { kaca: [], kaca2: [], beton: [], hunian: [], toko: [], atap: [], logam: [] };
  const TW = { kaca: [1.6 * 8, 3.8 * 8], kaca2: [1.6 * 8, 3.8 * 8], beton: [3.2 * 8, 3.5 * 8], hunian: [3 * 8, 3 * 8], toko: [4 * 8, 5 * 8] };
  const add = (k, g) => G[k].push(g);

  function gedung(x, z, w, d, dist) {
    const tall = Math.max(0, 1 - Math.abs(dist - PITCH * 2.2) / (PITCH * 1.6)) * (dist > PITCH * 1.2 ? 1 : .25);
    const r = R(); let kind = r < .25 + tall * .5 ? (R() < .5 ? 'kaca' : 'kaca2') : r < .75 ? 'beton' : 'hunian';
    let h = kind.startsWith('kaca') ? 45 + R() * 70 + tall * 70 : kind === 'beton' ? 20 + R() * 35 + tall * 20 : 15 + R() * 25;
    if (dist < PITCH * 1.6) { if (kind.startsWith('kaca')) kind = 'beton'; h = Math.min(h, 16 + R() * 10); }
    const pod = kind !== 'hunian' && R() < .8 ? 5 : 0;
    const ou = R() * 200, ov = Math.floor(R() * 8) / 8;
    if (pod) { add('toko', walls(x, z, w, d, 0, pod, ...TW.toko, ou, Math.floor(R() * 8) / 8)); add('atap', box(w, .4, d, x, pod, z)); }
    const sb = pod ? .82 : 1; let tw = w * sb, td = d * sb;
    if (kind.startsWith('kaca') && h > 80 && R() < .6) { // dua tingkat (setback)
      const h1 = h * .55; add(kind, walls(x, z, tw, td, pod, h1, ...TW[kind], ou, ov)); add('atap', box(tw, .5, td, x, pod + h1, z));
      tw *= .74; td *= .74; add(kind, walls(x, z, tw, td, pod + h1, h - h1, ...TW[kind], ou + 3, ov)); h += 0;
    } else add(kind, walls(x, z, tw, td, pod, h, ...TW[kind], ou, ov));
    const top = pod + h;
    add('atap', box(tw, .4, td, x, top, z));
    // parapet
    const pt = .35, ph = 1.1; add('atap', box(tw, ph, pt, x, top, z + td / 2 - pt / 2)); add('atap', box(tw, ph, pt, x, top, z - td / 2 + pt / 2)); add('atap', box(pt, ph, td, x + tw / 2 - pt / 2, top, z)); add('atap', box(pt, ph, td, x - tw / 2 + pt / 2, top, z));
    // peralatan atap
    const nU = 2 + (R() * 4 | 0); for (let i = 0; i < nU; i++) { const uw = 2 + R() * 4, ud = 2 + R() * 3; add('atap', box(uw, 1.4 + R() * 1.6, ud, x + (R() - .5) * (tw - uw - 2), top + .4, z + (R() - .5) * (td - ud - 2))); }
    if (R() < .5) add('logam', cyl(1.4, 1.4, 2.6, x + (R() - .5) * (tw - 5), top + .4, z + (R() - .5) * (td - 5)));
    if (kind.startsWith('kaca') && R() < .5) { add('logam', cyl(.12, .2, 8 + R() * 10, x, top, z, 6)); }
    if (kind.startsWith('kaca') && R() < .5) add('logam', box(tw * .98, 3, td * .98, x, top + .4, z)); // mahkota
    return top;
  }

  // ---------- tanah, jalan, trotoar ----------
  const asp = aspal(); asp.repeat.set(LIM * 2 / 16, LIM * 2 / 16);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(LIM * 2 + 40, LIM * 2 + 40), new THREE.MeshStandardMaterial({ map: asp, roughness: .92, color: 0xffffff }));
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true; S.add(road);
  const grass = new THREE.Mesh(new THREE.CircleGeometry(2200, 48), new THREE.MeshStandardMaterial({ color: 0x4e6a3a, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = -.05; S.add(grass);
  if (opt.grassTex) { opt.grassTex.wrapS = opt.grassTex.wrapT = THREE.RepeatWrapping; opt.grassTex.repeat.set(220, 220); opt.grassTex.colorSpace = THREE.SRGBColorSpace; grass.material.map = opt.grassTex; grass.material.color.set(0xb9c7a8); }
  const pav = paving(); const pavM = new THREE.MeshStandardMaterial({ map: pav, roughness: .85 });
  const curbM = new THREE.MeshStandardMaterial({ color: 0xbdb8ae, roughness: .8 });
  const walkG = [], curbG = [], lotG = [];
  const lots = [], walkways = [];
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const cx = i * PITCH, cz = j * PITCH;
    // trotoar 4 m + kerb
    const g = new THREE.BoxGeometry(BLOCK, .18, BLOCK).toNonIndexed(); g.translate(cx, .09, cz);
    const uv = g.attributes.uv; const p = g.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) / 8, p.getZ(k) / 8);
    walkG.push(g); curbG.push(box(BLOCK + .3, .2, .3, cx, 0, cz + BLOCK / 2), box(BLOCK + .3, .2, .3, cx, 0, cz - BLOCK / 2), box(.3, .2, BLOCK + .3, cx + BLOCK / 2, 0, cz), box(.3, .2, BLOCK + .3, cx - BLOCK / 2, 0, cz));
    walkways.push([cx, cz]);
    if (i === 0 && j === 0) continue; // plaza
    if (KOSONG.has(i + ',' + j)) continue; // taman monumen ikon
    const inner = BLOCK - 10, split = R();
    const parts = split < .3 ? [[0, 0, inner, inner]] : split < .65 ? [[-inner / 4 - .8, 0, inner / 2 - 3, inner], [inner / 4 + .8, 0, inner / 2 - 3, inner]] : [[-inner / 4 - .8, -inner / 4 - .8, inner / 2 - 3, inner / 2 - 3], [inner / 4 + .8, -inner / 4 - .8, inner / 2 - 3, inner / 2 - 3], [-inner / 4 - .8, inner / 4 + .8, inner / 2 - 3, inner / 2 - 3], [inner / 4 + .8, inner / 4 + .8, inner / 2 - 3, inner / 2 - 3]];
    for (const [ox, oz, w, d] of parts) { const x = cx + ox, z = cz + oz; lots.push(gedung(x, z, w * (.86 + R() * .14), d * (.86 + R() * .14), Math.hypot(x, z))); }
  }
  const walk = new THREE.Mesh(mergeGeometries(walkG), pavM); walk.receiveShadow = true; S.add(walk);
  const curb = new THREE.Mesh(mergeGeometries(curbG), curbM); curb.receiveShadow = true; S.add(curb);
  for (const k in G) if (G[k].length) { const m = new THREE.Mesh(mergeGeometries(G[k]), mats[k]); m.castShadow = true; m.receiveShadow = true; S.add(m); }

  // ---------- marka jalan ----------
  const markM = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 });
  const yelM = new THREE.MeshStandardMaterial({ color: 0xe8c13a, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 });
  const dash = [], solid = [], zebra = [];
  const q = (w, l, x, z, rot) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); if (rot) g.rotateY(Math.PI / 2); g.translate(x, .02, z); return g; };
  for (const s of ST) for (let i = -N; i <= N; i++) {
    const c = i * PITCH; // segmen antar persimpangan
    for (let k = -BLOCK / 2 + 4; k < BLOCK / 2 - 4; k += 9) { dash.push(q(.15, 3, s + 3.6, c + k, 0), q(.15, 3, s - 3.6, c + k, 0), q(.15, 3, c + k, s + 3.6, 1), q(.15, 3, c + k, s - 3.6, 1)); }
    solid.push(q(.3, BLOCK - 6, s, c, 0), q(.3, BLOCK - 6, c, s, 1));
  }
  for (const a of ST) for (const b of ST) { // zebra cross di 4 sisi persimpangan
    for (let k = -6; k <= 6; k += 1.5) { zebra.push(q(.8, 4, a + k, b + 10, 0), q(.8, 4, a + k, b - 10, 0), q(4, .8, a + 10, b + k, 0), q(4, .8, a - 10, b + k, 0)); }
  }
  S.add(new THREE.Mesh(mergeGeometries(dash.concat(zebra)), markM), new THREE.Mesh(mergeGeometries(solid), yelM));

  // ---------- lampu jalan ----------
  const lampPts = [];
  for (const [cx, cz] of walkways) for (const s of [-1, 1]) for (let k = -BLOCK / 2 + 8; k < BLOCK / 2 - 4; k += 26) { lampPts.push([cx + k, cz + s * (BLOCK / 2 - 1), s > 0 ? 0 : Math.PI]); lampPts.push([cx + s * (BLOCK / 2 - 1), cz + k, s > 0 ? Math.PI / 2 : -Math.PI / 2]); }
  const poleG = mergeGeometries([cyl(.09, .14, 9, 0, 0, 0, 8), (() => { const g = new THREE.BoxGeometry(.1, .1, 2.2).toNonIndexed(); g.translate(0, 8.9, 1.05); return g; })()]);
  const headG = (() => { const g = new THREE.BoxGeometry(.5, .16, 1).toNonIndexed(); g.translate(0, 8.82, 2.05); return g; })();
  const poleM = new THREE.MeshStandardMaterial({ color: 0x5b6066, roughness: .5, metalness: .7 });
  const headM = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: .4 });
  const poles = new THREE.InstancedMesh(poleG, poleM, lampPts.length), heads = new THREE.InstancedMesh(headG, headM, lampPts.length);
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: genangan(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), lampPts.length);
  const o = new THREE.Object3D();
  lampPts.forEach(([x, z, r], i) => { o.position.set(x, .18, z); o.rotation.set(0, r, 0); o.updateMatrix(); poles.setMatrixAt(i, o.matrix); heads.setMatrixAt(i, o.matrix); o.translateZ(3); o.position.y = .05; o.updateMatrix(); pools.setMatrixAt(i, o.matrix); });
  poles.castShadow = true; S.add(poles, heads, pools); pools.renderOrder = 2;

  // ---------- lampu lalu lintas ----------
  const tl = [];
  for (const a of ST) for (const b of ST) if (Math.abs(a) < LIM && Math.abs(b) < LIM) tl.push([a + 9, b + 9], [a - 9, b - 9]);
  const tlG = mergeGeometries([cyl(.1, .1, 5.5, 0, 0, 0, 8), (() => { const g = new THREE.BoxGeometry(.12, .12, 4).toNonIndexed(); g.translate(0, 5.4, -2); return g; })(), (() => { const g = new THREE.BoxGeometry(.4, 1.1, .35).toNonIndexed(); g.translate(0, 4.9, -3.6); return g; })()]);
  const tlm = new THREE.InstancedMesh(tlG, poleM, tl.length);
  tl.forEach(([x, z], i) => { o.position.set(x, .18, z); o.rotation.set(0, (x > 0) === (z > 0) ? 0 : Math.PI, 0); o.rotation.y = i % 2 ? Math.PI : 0; o.updateMatrix(); tlm.setMatrixAt(i, o.matrix); });
  tlm.castShadow = true; S.add(tlm);

  // ---------- pohon ----------
  const treePts = [];
  for (const [cx, cz] of walkways) { if (!cx && !cz) continue; for (const s of [-1, 1]) for (let k = -BLOCK / 2 + 15; k < BLOCK / 2 - 4; k += 26) { if (R() < .8) treePts.push([cx + k, cz + s * (BLOCK / 2 - 1.6)]); if (R() < .8) treePts.push([cx + s * (BLOCK / 2 - 1.6), cz + k]); } }
  const leafT = daun(false);
  const leafM = new THREE.MeshStandardMaterial({ map: leafT, alphaTest: .45, side: THREE.DoubleSide, roughness: .85, color: 0xffffff });
  const crownG = (() => { const parts = []; for (let c = 0; c < (lite ? 4 : 7); c++) { const cx = (R() - .5) * 3.2, cy = 6 + R() * 2.4, cz = (R() - .5) * 3.2, sz = 2.6 + R() * 1.6; for (let p = 0; p < 3; p++) { const g = new THREE.PlaneGeometry(sz, sz); g.rotateY(p * Math.PI / 3 + R()); g.rotateX((R() - .5) * .8); g.translate(cx, cy, cz); parts.push(g); } } return mergeGeometries(parts); })();
  const trunkG = (() => { const g = new THREE.CylinderGeometry(.16, .3, 6.6, 7, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 3.3; p.setX(i, p.getX(i) + Math.sin(y * .7) * .12); } g.translate(0, 3.3, 0); return g; })();
  const barkM = new THREE.MeshStandardMaterial({ color: 0x5a4a3c, roughness: .95 });
  const trunks = new THREE.InstancedMesh(trunkG, barkM, treePts.length), crowns = new THREE.InstancedMesh(crownG, leafM, treePts.length);
  const col = new THREE.Color();
  treePts.forEach(([x, z], i) => { const s = .8 + R() * .5; o.position.set(x, .18, z); o.rotation.set(0, R() * 6.28, 0); o.scale.setScalar(s); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix); crowns.setMatrixAt(i, o.matrix); crowns.setColorAt(i, col.setHSL(.24 + R() * .06, .25 + R() * .2, .55 + R() * .2)); });
  trunks.castShadow = crowns.castShadow = true; crowns.receiveShadow = true; S.add(trunks, crowns);
  o.scale.setScalar(1);

  return { mats, night, headM, pools, lots, leafM };
}

// ---------- kelapa (plaza) ----------
export function kelapa(S, pts) {
  const frondT = daun(true);
  const fM = new THREE.MeshStandardMaterial({ map: frondT, alphaTest: .4, side: THREE.DoubleSide, roughness: .8 });
  const fronds = []; for (let i = 0; i < 12; i++) { const g = new THREE.PlaneGeometry(2.2, 5.5, 1, 8); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 2.75; p.setY(k, y); p.setZ(k, -(y * y) * .07); } g.rotateX(-Math.PI / 2 + .5 + (i % 2) * .25); g.rotateY(i / 12 * Math.PI * 2); g.translate(0, 10.6, 0); fronds.push(g); }
  const crown = mergeGeometries(fronds);
  const trunkG = (() => { const g = new THREE.CylinderGeometry(.2, .3, 10.6, 8, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 5.3; p.setX(i, p.getX(i) + y * y * .012); } g.translate(0, 5.3, 0); return g; })();
  const tM = new THREE.MeshStandardMaterial({ color: 0x8a7b66, roughness: .95 });
  const T = new THREE.InstancedMesh(trunkG, tM, pts.length), C = new THREE.InstancedMesh(crown, fM, pts.length);
  const o = new THREE.Object3D(); pts.forEach(([x, z], i) => { o.position.set(x, .18, z); o.rotation.y = R() * 6.28; o.scale.setScalar(.85 + R() * .35); o.updateMatrix(); T.setMatrixAt(i, o.matrix); C.setMatrixAt(i, o.matrix); });
  // pucuk ikut condong batang
  T.castShadow = C.castShadow = true; S.add(T, C);
  // geser pucuk ke ujung batang yang condong
  crown.translate(10.6 * 10.6 * .012, 0, 0);
}
