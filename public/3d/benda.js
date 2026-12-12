// v9.1: benda 3D tambahan untuk menu yang tidak punya benda di meja (Dashboard rumah, Pengguna, Keluar). Tinggi ~1.5, alas di y = -.75
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M } from './props2.js?v=91';
const mk = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const phys = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: .4, clearcoat: .6, clearcoatRoughness: .25 }, o));

export function rumah() { const g = new THREE.Group();
  g.add(mk(new RoundedBoxGeometry(1.7, .1, 1.3, 2, .03), M.concrete, 0, -.7, 0));
  const grass = mk(new RoundedBoxGeometry(1.6, .04, 1.2, 2, .02), new THREE.MeshStandardMaterial({ color: 0x4f8f45, roughness: .9 }), 0, -.63, 0); g.add(grass);
  const wall = phys(0xf1e9da, { roughness: .7, clearcoat: .2 });
  g.add(mk(new RoundedBoxGeometry(1.1, .72, .8, 2, .02), wall, 0, -.25, 0));
  const roofM = phys(0xa8402c, { roughness: .45 });
  const sh = new THREE.Shape(); sh.moveTo(-.68, 0); sh.lineTo(0, .5); sh.lineTo(.68, 0); sh.lineTo(-.68, 0);
  const roof = mk(new THREE.ExtrudeGeometry(sh, { depth: .96, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), roofM, 0, .11, -.48); g.add(roof);
  g.add(mk(new THREE.BoxGeometry(.16, .34, .16), phys(0x8c3524), .32, .45, -.12));
  g.add(mk(new RoundedBoxGeometry(.24, .42, .04, 2, .01), M.wood, 0, -.4, .41));
  g.add(mk(new THREE.SphereGeometry(.02, 10, 8), M.brass, .08, -.4, .44));
  const winM = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc767, emissiveIntensity: .9, roughness: .2 });
  const wins = []; for (const x of [-.34, .34]) { const w = mk(new THREE.BoxGeometry(.22, .2, .02), winM, x, -.18, .41); g.add(w); wins.push(w);
    g.add(mk(new THREE.BoxGeometry(.24, .02, .03), wall, x, -.08, .42), mk(new THREE.BoxGeometry(.02, .2, .03), wall, x, -.18, .42)); }
  g.add(mk(new THREE.BoxGeometry(.24, .04, .3), M.concrete, 0, -.6, .55));
  const smoke = []; const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .5, roughness: 1 });
  for (let i = 0; i < 4; i++) { const s = mk(new THREE.SphereGeometry(.06, 12, 8), sm.clone()); s.castShadow = false; g.add(s); smoke.push(s); }
  g.userData.tick = t => { winM.emissiveIntensity = .75 + Math.sin(t * 2) * .15;
    smoke.forEach((s, i) => { const k = (t * .35 + i / 4) % 1; s.position.set(.32 + Math.sin(k * 6 + i) * .05, .66 + k * .7, -.12); s.scale.setScalar(.6 + k * 1.6); s.material.opacity = .5 * (1 - k); }); };
  return g; }

export function pengguna() { const g = new THREE.Group();
  g.add(mk(new THREE.CylinderGeometry(.85, .9, .08, 48), M.dark, 0, -.71, 0));
  const skin = phys(0xe2b089, { roughness: .55, clearcoat: .1 }), hair = phys(0x2a1d16, { roughness: .6 });
  const ppl = [];
  const person = (x, z, s, suit, tie) => { const p = new THREE.Group(); p.position.set(x, -.67, z); p.scale.setScalar(s);
    p.add(mk(new THREE.CapsuleGeometry(.26, .42, 8, 24), phys(suit, { roughness: .5 }), 0, .5, 0));
    p.add(mk(new THREE.BoxGeometry(.12, .3, .02), phys(0xffffff), 0, .7, .245));
    p.add(mk(new THREE.BoxGeometry(.05, .24, .02), phys(tie), 0, .68, .26));
    p.add(mk(new THREE.CylinderGeometry(.07, .08, .1, 16), skin, 0, 1.02, 0));
    const h = mk(new THREE.SphereGeometry(.2, 32, 24), skin, 0, 1.2, 0); p.add(h);
    const hr = mk(new THREE.SphereGeometry(.21, 32, 16, 0, Math.PI * 2, 0, Math.PI * .55), hair, 0, 1.22, -.02); hr.rotation.x = -.25; p.add(hr);
    const card = mk(new RoundedBoxGeometry(.14, .18, .015, 2, .01), phys(0xffffff), .12, .55, .27); p.add(card);
    p.add(mk(new THREE.BoxGeometry(.14, .04, .018), phys(0x2f5bd3), .12, .62, .272));
    g.add(p); ppl.push(p); };
  person(-.38, -.15, .86, 0x5a6378, 0x8a2433); person(.38, -.15, .86, 0x6d4a9e, 0x1d3c7a); person(0, .2, 1, 0x1f2c55, 0xc9a24a);
  g.userData.tick = t => ppl.forEach((p, i) => { p.position.y = -.67 + Math.max(0, Math.sin(t * 2 + i * 2.1)) * .05; p.rotation.y = Math.sin(t * .8 + i) * .2; });
  return g; }

export function keluar() { const g = new THREE.Group(); const fr = new THREE.MeshPhysicalMaterial({ color: 0x2a2f45, metalness: .7, roughness: .3 });
  g.add(mk(new RoundedBoxGeometry(1.5, .08, 1, 2, .03), M.concrete, 0, -.71, 0));
  g.add(mk(new RoundedBoxGeometry(1, 1.4, .12, 3, .03), fr, 0, 0, -.06));
  g.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(.82, 1.24), new THREE.MeshBasicMaterial({ color: 0xfff1c8 })), {}));
  const door = new THREE.Group(); door.position.set(-.42, -.03, .02); g.add(door);
  door.add(mk(new RoundedBoxGeometry(.84, 1.28, .06, 3, .02), new THREE.MeshPhysicalMaterial({ color: 0xb2283e, roughness: .35, clearcoat: 1 }), .42, 0, 0));
  door.add(mk(new THREE.SphereGeometry(.05, 16, 12), M.brass, .74, 0, .06));
  const ar = new THREE.Shape(); ar.moveTo(0, .12); ar.lineTo(.22, 0); ar.lineTo(0, -.12); ar.lineTo(0, -.05); ar.lineTo(-.24, -.05); ar.lineTo(-.24, .05); ar.lineTo(0, .05);
  const arm = mk(new THREE.ExtrudeGeometry(ar, { depth: .06, bevelEnabled: true, bevelSize: .01, bevelThickness: .01 }), new THREE.MeshPhysicalMaterial({ color: 0xf2c55c, metalness: 1, roughness: .25, emissive: 0xf2c55c, emissiveIntensity: .3 }), .78, .2, .15); g.add(arm);
  g.userData.tick = t => { door.rotation.y = -(.35 + Math.sin(t * 1.2) * .35); arm.position.x = .78 + Math.sin(t * 3) * .08; };
  return g; }
