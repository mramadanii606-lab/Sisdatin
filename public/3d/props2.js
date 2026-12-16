// Realistic desk objects for the dashboard menus (no agency logo). Each builder returns a THREE.Group about 1.5 units tall,
// resting on y = -.75. Animated parts are driven by group.userData.tick(t).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export let LOW = false; export const setLow = v => { LOW = v; };
const seg = (hi, lo) => LOW ? lo : hi;
const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { c, f }; return t; };
const mk = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const F = 'Archivo, Arial, sans-serif';
export const M = {
  steel: new THREE.MeshStandardMaterial({ color: 0xc9c9d2, metalness: 1, roughness: .28 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x24242b, metalness: .6, roughness: .45 }),
  black: new THREE.MeshStandardMaterial({ color: 0x111116, roughness: .55 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: .32 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: .6 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xd8d5e0, roughness: .95 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x9a95a8, roughness: .85 }),
  glassClear: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .14, roughness: .02, metalness: 0, clearcoat: 1, depthWrite: false })
};

export const P = {
  // modern office building model on a plinth
  profil() { const g = new THREE.Group();
    const fac = cnv(512, 512, (x, w, h) => { const bg = x.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#5d7fae'); bg.addColorStop(.5, '#2a3f63'); bg.addColorStop(1, '#40618f'); x.fillStyle = bg; x.fillRect(0, 0, w, h);
      for (let r = 0; r < 14; r++) for (let c = 0; c < 12; c++) { if (Math.random() < .22) { x.fillStyle = 'rgba(255,214,150,' + (.55 + Math.random() * .4) + ')'; x.fillRect(4 + c * 42.6, 4 + r * 36.5, 36, 29); } }
      x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * .55, 0); x.lineTo(0, h * .8); x.fill();
      x.fillStyle = '#d5d8e2'; for (let r = 0; r <= 14; r++) x.fillRect(0, r * 36.5, w, 3); for (let c = 0; c <= 12; c++) x.fillRect(c * 42.6, 0, 2, h); });
    const facM = new THREE.MeshPhysicalMaterial({ map: fac, emissiveMap: fac, emissive: 0xffffff, emissiveIntensity: .35, roughness: .12, metalness: .4, clearcoat: 1 });
    g.add(mk(new RoundedBoxGeometry(1.7, .1, 1.2, 2, .03), M.concrete, 0, -.7, 0));
    const tw = mk(new THREE.BoxGeometry(.9, 1.15, .7), [M.concrete, M.concrete, M.concrete, M.concrete, facM, facM], -.15, -.06, -.05); g.add(tw);
    const wing = mk(new THREE.BoxGeometry(.65, .55, .6), [M.concrete, M.concrete, M.concrete, M.concrete, facM, facM], .55, -.37, .05); g.add(wing);
    g.add(mk(new THREE.BoxGeometry(.96, .05, .76), M.concrete, -.15, .53, -.05));
    g.add(mk(new THREE.BoxGeometry(.25, .12, .2), M.steel, -.3, .61, -.1), mk(new THREE.BoxGeometry(.18, .1, .18), M.steel, .02, .6, -.15));
    // entrance canopy with company name
    const name = cnv(512, 64, (x, w, h) => { x.fillStyle = '#ecebf2'; x.fillRect(0, 0, w, h); x.fillStyle = '#20243a'; x.font = '900 34px ' + F; x.textAlign = 'center'; x.fillText('PT CONTOH SEJAHTERA', w / 2, 44); });
    g.add(mk(new THREE.BoxGeometry(.7, .04, .22), M.concrete, -.15, -.42, .4));
    g.add(mk(new THREE.PlaneGeometry(.68, .085), new THREE.MeshStandardMaterial({ map: name, roughness: .5 }), -.15, -.37, .512));
    g.add(mk(new THREE.BoxGeometry(.3, .26, .02), new THREE.MeshPhysicalMaterial({ color: 0x9fb8d8, emissive: 0xffd9a0, emissiveIntensity: .5, roughness: .05 }), -.15, -.52, .356));
    for (const x of [-.48, .2]) g.add(mk(new THREE.CylinderGeometry(.015, .015, .26, 8), M.steel, x, -.52, .48));
    // small trees
    const leaf = new THREE.MeshStandardMaterial({ color: 0x3d7a45, roughness: .8 });
    [[.72, .38], [.85, -.35], [-.75, .4]].forEach(([x, z]) => { g.add(mk(new THREE.CylinderGeometry(.012, .016, .14, 6), M.wood, x, -.58, z)); g.add(mk(new THREE.IcosahedronGeometry(.09, seg(1, 0)), leaf, x, -.46, z)); });
    g.userData.tick = t => { facM.emissiveIntensity = .3 + Math.sin(t * .8) * .05; };
    return g; },

  // kraft folder with printed sheets, binder clip and rubber stamp on an ink pad
  dokumen() { const g = new THREE.Group();
    const kraft = new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: .8 });
    const sheet = (title, ok) => cnv(400, 520, (x, w, h) => { x.fillStyle = '#f7f6f9'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e2133'; x.font = '900 26px ' + F; x.fillText(title, 30, 60);
      x.fillStyle = '#9aa0b2'; x.font = '400 15px ' + F; x.fillText('Nomor: 012/HRD/XII/2026', 30, 88);
      x.fillStyle = '#c3c6d1'; for (let i = 0; i < 13; i++) x.fillRect(30, 120 + i * 24, 300 + (i % 4) * 15 - (i === 12 ? 160 : 0), 6);
      if (ok) { x.save(); x.translate(290, 440); x.rotate(-.25); x.strokeStyle = 'rgba(32,140,80,.85)'; x.lineWidth = 6; x.strokeRect(-90, -34, 180, 68); x.fillStyle = 'rgba(32,140,80,.85)'; x.font = '900 32px ' + F; x.textAlign = 'center'; x.fillText('DITERIMA', 0, 12); x.restore(); } });
    const back = mk(new THREE.BoxGeometry(1.15, .015, 1.45), kraft, 0, -.72, 0); g.add(back);
    const tab = mk(new THREE.BoxGeometry(.42, .015, .12), kraft, -.3, -.72, -.77); g.add(tab);
    const pm = [sheet('PERATURAN PERUSAHAAN', true), sheet('LKS BIPARTIT', false)];
    for (let i = 0; i < 4; i++) { const p = mk(new THREE.PlaneGeometry(1.02, 1.32), i === 3 ? new THREE.MeshStandardMaterial({ map: pm[0], roughness: .9 }) : i === 2 ? new THREE.MeshStandardMaterial({ map: pm[1], roughness: .9 }) : M.paper, (i - 1.5) * .02, -.705 + i * .004, (i - 1.5) * .015); p.rotation.x = -Math.PI / 2; p.rotation.z = (i - 1.5) * .03; g.add(p); }
    // binder clip
    const clip = new THREE.Group(); clip.position.set(-.2, -.69, -.64);
    clip.add(mk(new THREE.BoxGeometry(.22, .05, .12), M.black)); [-.07, .07].forEach(x => { const w = mk(new THREE.TorusGeometry(.05, .006, 6, 20, Math.PI), M.steel, x, .04, -.03); w.rotation.y = Math.PI / 2; clip.add(w); }); g.add(clip);
    // stamp + ink pad
    const pad = new THREE.Group(); pad.position.set(.62, -.72, .5);
    pad.add(mk(new RoundedBoxGeometry(.38, .05, .26, 2, .015), M.dark, 0, .02, 0)); pad.add(mk(new THREE.BoxGeometry(.32, .01, .2), new THREE.MeshStandardMaterial({ color: 0x1f6b45, roughness: .4 }), 0, .05, 0)); g.add(pad);
    const st = new THREE.Group(); st.position.set(.62, -.5, .5);
    st.add(mk(new RoundedBoxGeometry(.2, .05, .14, 2, .01), M.black, 0, 0, 0), mk(new THREE.CylinderGeometry(.04, .06, .18, seg(20, 10)), M.wood, 0, .11, 0), mk(new THREE.SphereGeometry(.08, seg(24, 12), seg(16, 8)), M.wood, 0, .24, 0));
    g.add(st);
    g.userData.tick = t => { const k = (t * .55) % 1; st.position.y = -.5 + (k < .5 ? 0 : -Math.sin((k - .5) * 2 * Math.PI) * .2); };
    return g; },

  // steel safe whose door swings open to show a green "verified" light
  verifikasi() { const g = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: 0x3a3d48, metalness: .75, roughness: .38 });
    const inner = new THREE.MeshStandardMaterial({ color: 0x4a4458, roughness: .7 });
    g.add(mk(new THREE.BoxGeometry(1.05, .1, .9), body, 0, .46, -.05), mk(new THREE.BoxGeometry(1.05, .1, .9), body, 0, -.7, -.05));
    g.add(mk(new THREE.BoxGeometry(.1, 1.25, .9), body, -.475, -.12, -.05), mk(new THREE.BoxGeometry(.1, 1.25, .9), body, .475, -.12, -.05));
    g.add(mk(new THREE.BoxGeometry(1.05, 1.25, .08), body, 0, -.12, -.46), mk(new THREE.BoxGeometry(.86, 1.05, .02), inner, 0, -.12, -.41));
    g.add(mk(new THREE.BoxGeometry(.85, .03, .7), M.steel, 0, -.12, -.06));
    const led = mk(new THREE.BoxGeometry(.5, .03, .02), new THREE.MeshBasicMaterial({ color: 0x3dff8b }), 0, .36, -.39); g.add(led);
    const fol = mk(new THREE.BoxGeometry(.5, .3, .25), new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: .8 }), 0, -.5, -.1); g.add(fol);
    const fol2 = mk(new THREE.BoxGeometry(.6, .06, .45), M.paper, 0, -.07, -.1); g.add(fol2);
    const door = new THREE.Group(); door.position.set(-.45, -.12, .41); g.add(door);
    door.add(mk(new RoundedBoxGeometry(.92, 1.1, .08, 3, .03), body, .46, 0, .02));
    const dial = mk(new THREE.CylinderGeometry(.12, .12, .05, seg(40, 16)), M.steel, .46, .12, .09); dial.rotation.x = Math.PI / 2; door.add(dial);
    const ring = mk(new THREE.TorusGeometry(.14, .012, 8, seg(40, 16)), M.brass, .46, .12, .07); door.add(ring);
    const hnd = new THREE.Group(); hnd.position.set(.46, -.2, .1); door.add(hnd);
    [0, 1, 2].forEach(i => { const s = mk(new THREE.CylinderGeometry(.015, .015, .26, 8), M.steel); s.rotation.z = i * Math.PI / 3; hnd.add(s); });
    for (const y of [-.35, .35]) door.add(mk(new THREE.CylinderGeometry(.03, .03, .14, 10), M.steel, 0, y, .02));
    g.userData.tick = t => { const k = (t * .18) % 1, o = k < .15 ? 0 : k < .35 ? (k - .15) / .2 : k < .75 ? 1 : k < .95 ? 1 - (k - .75) / .2 : 0, e = o * o * (3 - 2 * o);
      dial.rotation.y = t * 1.5 * (k < .15 ? 1 : 0); door.rotation.y = -e * 1.6; hnd.rotation.z = e * 1.2; led.material.color.setHSL(.38, 1, .35 + e * .25); };
    return g; },

  // chrome desk gauge on a stand
  status() { const g = new THREE.Group();
    const face = cnv(512, 512, (x, w, h) => { x.fillStyle = '#f2f0f5'; x.fillRect(0, 0, w, h); x.translate(256, 256);
      for (let i = 0; i <= 50; i++) { const a = -Math.PI * 1.25 + i / 50 * Math.PI * 1.5; x.strokeStyle = i > 34 ? '#1f8a4c' : i > 17 ? '#c08a1a' : '#b3362f'; x.lineWidth = i % 5 ? 3 : 7; x.beginPath(); x.moveTo(Math.cos(a) * (i % 5 ? 200 : 182), Math.sin(a) * (i % 5 ? 200 : 182)); x.lineTo(Math.cos(a) * 222, Math.sin(a) * 222); x.stroke(); }
      x.fillStyle = '#20243a'; x.font = '900 84px ' + F; x.textAlign = 'center'; x.fillText('68%', 0, 120); x.font = '700 24px ' + F; x.fillStyle = '#6b7086'; x.fillText('KELAYAKAN', 0, 160);
      [0, 50, 100].forEach((n, i) => { const a = -Math.PI * 1.25 + i * .75 * Math.PI; x.font = '700 26px ' + F; x.fillText(n, Math.cos(a) * 150, Math.sin(a) * 150 + 9); }); });
    const head = new THREE.Group(); head.position.y = .12; g.add(head);
    const cyl = mk(new THREE.CylinderGeometry(.72, .72, .2, seg(64, 28)), M.steel); cyl.rotation.x = Math.PI / 2; head.add(cyl);
    head.add(mk(new THREE.TorusGeometry(.72, .045, 12, seg(64, 28)), M.steel, 0, 0, .1));
    head.add(mk(new THREE.CircleGeometry(.68, seg(64, 28)), new THREE.MeshStandardMaterial({ map: face, roughness: .5 }), 0, 0, .101));
    head.add(mk(new THREE.CircleGeometry(.69, seg(64, 28)), M.glassClear, 0, 0, .14));
    const nd = new THREE.Group(); nd.position.z = .115; head.add(nd);
    nd.add(mk(new THREE.BoxGeometry(.022, .56, .01), new THREE.MeshStandardMaterial({ color: 0xc23a2a, roughness: .4 }), 0, .24, 0));
    const hub = mk(new THREE.CylinderGeometry(.05, .05, .03, 20), M.dark); hub.rotation.x = Math.PI / 2; nd.add(hub);
    g.add(mk(new THREE.CylinderGeometry(.06, .08, .35, 16), M.steel, 0, -.55, -.05), mk(new THREE.CylinderGeometry(.34, .38, .06, seg(40, 16)), M.dark, 0, -.72, -.05));
    const target = -(-Math.PI * 1.25 + .68 * Math.PI * 1.5) - Math.PI / 2;
    g.userData.tick = t => { nd.rotation.z = target + Math.sin(t * 2.6) * .025 + Math.sin(t * 7.1) * .008; };
    return g; },

  // tablet on a stand, chart redrawn live
  statistik() { const g = new THREE.Group(); let ph = 0;
    const draw = (x, w, h) => { const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1d1838'); bg.addColorStop(1, '#0e0b1c'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = '#f2eeff'; x.font = '800 30px ' + F; x.fillText('Perusahaan per kecamatan', 36, 56);
      x.fillStyle = '#8b90a3'; x.font = '400 18px ' + F; x.fillText('Desember 2026', 36, 84);
      const v = [40, 62, 50, 88, 74, 120, 96, 140]; v.forEach((n, i) => { const k = Math.min(1, Math.max(0, ph * 2.2 - i * .12)); const hh = n * 2.4 * k; x.fillStyle = i === 7 ? '#ffc85a' : '#9d84f0'; x.fillRect(60 + i * 88, 500 - hh, 56, hh); });
      x.strokeStyle = '#3a3360'; x.lineWidth = 2; x.beginPath(); x.moveTo(40, 500); x.lineTo(760, 500); x.stroke(); };
    const scr = cnv(800, 540, draw);
    const tab = new THREE.Group(); tab.rotation.x = -.22; tab.position.y = .05; g.add(tab);
    tab.add(mk(new RoundedBoxGeometry(1.6, 1.12, .06, 4, .05), new THREE.MeshStandardMaterial({ color: 0x2b2c33, metalness: .85, roughness: .3 })));
    tab.add(mk(new THREE.PlaneGeometry(1.5, 1.01), new THREE.MeshPhysicalMaterial({ map: scr, emissive: 0xffffff, emissiveMap: scr, emissiveIntensity: .9, roughness: .06, clearcoat: 1 }), 0, 0, .031));
    const leg = mk(new THREE.BoxGeometry(.5, .6, .04), M.steel, 0, -.42, -.28); leg.rotation.x = .5; g.add(leg);
    g.add(mk(new RoundedBoxGeometry(.7, .04, .45, 2, .015), M.steel, 0, -.73, -.15));
    let last = -1;
    g.userData.tick = t => { const f = Math.floor(t * 12); if (f === last) return; last = f; ph = (t * .25) % 1.4; if (ph > 1) ph = 1; scr.userData.f(scr.userData.c.getContext('2d'), 800, 540); scr.needsUpdate = true; };
    return g; },

  // hardcover guidebook with a turning page and a ribbon
  panduan() { const G = new THREE.Group(), g = new THREE.Group(); G.add(g);
    // v9.2: halaman berisi tulisan sungguhan, huruf besar dan gelap supaya terbaca walau disorot lampu
    const STEP = { '01': ['Masuk dengan', 'Google', 'Akun perusahaan', 'dibuat otomatis.'], '02': ['Lengkapi', 'Profil', 'Nama, alamat, bidang', 'usaha, tenaga kerja.'],
      '03': ['Unggah', 'Dokumen', 'PP/PKB, LKS, Skala', 'Upah, BPJS, WLKP.'], '04': ['Pantau', 'Status', 'Ikuti verifikasi', 'sampai LAYAK.'] };
    const pageT = n => cnv(512, 680, (x, w, h) => { const st = STEP[n]; x.fillStyle = '#efedf4'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#5b3fc4'; x.beginPath(); x.roundRect(36, 40, 96, 96, 22); x.fill(); x.fillStyle = '#fff'; x.font = '900 54px ' + F; x.textAlign = 'center'; x.fillText(n, 84, 108); x.textAlign = 'left';
      x.fillStyle = '#4a4466'; x.font = '800 26px ' + F; x.fillText('LANGKAH ' + n, 156, 78);
      x.fillStyle = '#141029'; x.font = '900 52px ' + F; x.fillText(st[0], 36, 220); x.fillText(st[1], 36, 280);
      x.fillStyle = '#2a2540'; x.font = '700 32px ' + F; x.fillText(st[2], 36, 380); x.fillText(st[3], 36, 426);
      x.fillStyle = '#c9c4da'; for (let i = 0; i < 4; i++) x.fillRect(36, 486 + i * 34, 420 - (i % 2) * 90, 10);
      x.fillStyle = '#5b3fc4'; x.fillRect(36, 630, 110, 12); });
    const pageM = (t, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map: t, color: 0xd6d4de, roughness: .96, metalness: 0, envMapIntensity: .25, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .1 }, o));
    const cover = new THREE.MeshStandardMaterial({ color: 0x2c2f6b, roughness: .55 });
    const L = new THREE.Group(), R = new THREE.Group(); L.rotation.z = .1; R.rotation.z = -.1; g.add(L, R);
    L.add(mk(new RoundedBoxGeometry(.86, .04, 1.16, 2, .015), cover, -.43, 0, 0)); R.add(mk(new RoundedBoxGeometry(.86, .04, 1.16, 2, .015), cover, .43, 0, 0));
    L.add(mk(new THREE.BoxGeometry(.8, .1, 1.08), M.paper, -.41, .06, 0)); R.add(mk(new THREE.BoxGeometry(.8, .1, 1.08), M.paper, .41, .06, 0));
    const pL = mk(new THREE.PlaneGeometry(.78, 1.06), pageM(pageT('01')), -.41, .111, 0); pL.rotation.x = -Math.PI / 2; L.add(pL);
    const pR = mk(new THREE.PlaneGeometry(.78, 1.06), pageM(pageT('04')), .41, .111, 0); pR.rotation.x = -Math.PI / 2; R.add(pR);
    const rib = mk(new THREE.BoxGeometry(.04, .005, .5), new THREE.MeshStandardMaterial({ color: 0xb3362f, roughness: .5 }), .02, .115, .72); g.add(rib);
    const leaf = new THREE.Group(); leaf.position.y = .12; g.add(leaf);
    const geo = new THREE.PlaneGeometry(.78, 1.06, seg(18, 8), 1); geo.translate(.39, 0, 0); geo.rotateX(-Math.PI / 2);
    const b3 = pageT('03'); b3.wrapS = THREE.RepeatWrapping; b3.repeat.x = -1;
    leaf.add(new THREE.Mesh(geo, pageM(pageT('02'))), new THREE.Mesh(geo, pageM(b3, { side: THREE.BackSide })));
    const base = geo.attributes.position.array.slice();
    g.userData.tick = t => { const k = (t * .4) % 1, e = k < .6 ? (1 - Math.cos(k / .6 * Math.PI)) / 2 : 1; leaf.rotation.z = -.1 + e * (Math.PI - .2);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setY(i, base[i * 3 + 1] + Math.sin(e * Math.PI) * x * x * .45); } p.needsUpdate = true; };
    g.rotation.x = .55; g.position.set(0, -.3, .1); G.userData.tick = g.userData.tick;
    return G; },

  // brass and steel gear mechanism mounted on a wooden plaque
  pengaturan() {
    const gear = (r, n, tt) => { const s = new THREE.Shape(), st = Math.PI * 2 / n;
      for (let i = 0; i < n; i++) { const a = i * st; [[r, a], [r + tt, a + st * .15], [r + tt, a + st * .45], [r, a + st * .6]].forEach(([rr, aa], j) => (i || j ? s.lineTo : s.moveTo).call(s, Math.cos(aa) * rr, Math.sin(aa) * rr)); }
      const h = new THREE.Path(); h.absarc(0, 0, r * .18, 0, Math.PI * 2, true); s.holes.push(h);
      for (let k = 0; k < 5; k++) { const q = new THREE.Path(), a = k / 5 * Math.PI * 2; q.absarc(Math.cos(a) * r * .58, Math.sin(a) * r * .58, r * .17, 0, Math.PI * 2, true); s.holes.push(q); }
      return new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: seg(16, 8) }); };
    const g = new THREE.Group();
    g.add(mk(new RoundedBoxGeometry(1.55, 1.3, .1, 3, .03), M.wood, 0, -.05, -.1));
    g.add(mk(new RoundedBoxGeometry(1.2, .1, .5, 2, .02), M.wood, 0, -.72, .05));
    const a = mk(gear(.42, 16, .09), M.brass, -.25, .05, -.04), b = mk(gear(.25, 10, .08), M.steel, .37, -.3, -.04), c = mk(gear(.18, 8, .07), M.brass, .35, .33, -.04);
    g.add(a, b, c); [a, b, c].forEach(x => { const ax = mk(new THREE.CylinderGeometry(.035, .035, .12, 12), M.dark, 0, 0, .06); ax.rotation.x = Math.PI / 2; x.add(ax); });
    for (const [x, y] of [[-.68, .52], [.68, .52], [-.68, -.62], [.68, -.62]]) { const s = mk(new THREE.CylinderGeometry(.025, .025, .02, 10), M.steel, x, y, -.04); s.rotation.x = Math.PI / 2; g.add(s); }
    g.userData.tick = t => { a.rotation.z = t * .5; b.rotation.z = -t * .5 * 16 / 10 + .2; c.rotation.z = -t * .5 * 16 / 8 + .1; };
    return g; },

  hat() { const g = new THREE.Group(); const m = new THREE.MeshPhysicalMaterial({ color: 0xf07a1c, roughness: .3, clearcoat: .8, clearcoatRoughness: .2 });
    const d = mk(new THREE.SphereGeometry(.5, seg(48, 20), seg(24, 10), 0, Math.PI * 2, 0, Math.PI / 2), m); d.scale.set(1, .88, 1.15); g.add(d);
    const b = mk(new THREE.CylinderGeometry(.6, .62, .035, seg(48, 20)), m); b.scale.set(1, 1, 1.15); b.position.z = .07; g.add(b);
    for (const x of [-.12, 0, .12]) { const r = mk(new THREE.BoxGeometry(.05, .05, .98), m); r.position.set(x, .42, 0); r.scale.y = x ? .7 : 1; g.add(r); }
    return g; },
  mug() { const g = new THREE.Group(); const m = new THREE.MeshPhysicalMaterial({ color: 0xf2eefc, roughness: .25, clearcoat: .6, side: THREE.DoubleSide });
    g.add(mk(new THREE.CylinderGeometry(.22, .2, .45, seg(40, 16), 1, true), m), mk(new THREE.CylinderGeometry(.2, .2, .02, seg(40, 16)), new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: .15 }), 0, .17, 0), mk(new THREE.CylinderGeometry(.2, .2, .02, seg(40, 16)), m, 0, -.22, 0));
    const h = mk(new THREE.TorusGeometry(.11, .03, 10, 24, Math.PI), m, .22, 0, 0); h.rotation.z = -Math.PI / 2; g.add(h); return g; },
  plant() { const g = new THREE.Group(); g.add(mk(new THREE.CylinderGeometry(.2, .15, .3, 24), new THREE.MeshStandardMaterial({ color: 0xd8d2e6, roughness: .6 })));
    const lm = new THREE.MeshStandardMaterial({ color: 0x3f8f4a, roughness: .6, side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) { const l = mk(new THREE.SphereGeometry(.12, 10, 6), lm); l.scale.set(.5, 1.6, .15); const a = i / 9 * Math.PI * 2; l.position.set(Math.cos(a) * .1, .35 + (i % 3) * .06, Math.sin(a) * .1); l.rotation.set(Math.sin(a) * .6, -a, Math.cos(a) * .6); g.add(l); }
    return g; }
};
