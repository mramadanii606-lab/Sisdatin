// Office crowd: rigged humanoid (models/xbot.glb) recoloured per body region into office outfits
// (suit or blazer, shirt, trousers or skirt, shoes, skin, hair or hijab, tie, bag, lanyard).
// Usage: const C = await loadCrowd(onProgress); const p = C.spawn(scene, { outfit: 2, x, z, ry, s }); p.play('walk'); per frame C.update(dt)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const OUTFITS = [
  { jacket: 0x1f2a48, shirt: 0xf2f2f6, pants: 0x1f2a48, shoes: 0x16110e, skin: 0xc58c63, hair: 0x15110f, tie: 0x7c5cd6, bag: 0x2b1d14 },
  { jacket: 0x3a3a42, shirt: 0xf2f2f6, pants: 0x2a2a30, shoes: 0x3b2316, skin: 0xa86e48, hair: 0x1b1512, hijab: 0x9b86c9, bag: 0x5b2c2c },
  { jacket: 0xf2efe8, shirt: 0xe7e2d8, pants: 0x4a4a52, shoes: 0x1a1a1f, skin: 0xd09a72, hair: 0x1d1714, tie: 0x1f3a6a, batik: true },
  { jacket: 0x6b2f3a, shirt: 0xf7f3ee, pants: 0x1e1e24, shoes: 0x111114, skin: 0xb77a52, hair: 0x0f0c0a, hijab: 0x2b2440 },
  { jacket: 0x2d3d33, shirt: 0xdde6f2, pants: 0x2b2b31, shoes: 0x241811, skin: 0x9c6440, hair: 0x14100d, tie: 0xb38b2d, bag: 0x1b1b1f },
  { jacket: 0x8a7a64, shirt: 0xf5f5f7, pants: 0x3c3a36, shoes: 0x2c1c12, skin: 0xc8916a, hair: 0x231a14, hijab: 0xd8c3a5 }
];

export async function loadCrowd(onProgress) {
  const res = await fetch('models/xbot.glb?v=91');
  const total = +res.headers.get('content-length') || 2930032; const rd = res.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress && onProgress(Math.min(1, got / total)); }
  const bin = await new Blob(parts).arrayBuffer();
  const gltf = await new GLTFLoader().parseAsync(bin, '');
  const clips = {}; gltf.animations.forEach(a => clips[a.name] = a);
  const mixers = [];
  const geoCache = {};

  // vertex colour per body region, from the bone that most influences each vertex
  function regionGeo(mesh, oi) {
    const key = mesh.name + oi; if (geoCache[key]) return geoCache[key];
    const o = OUTFITS[oi], g = mesh.geometry.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position;
    const names = mesh.skeleton.bones.map(b => b.name.replace('mixamorig:', '').replace('mixamorig', ''));
    const col = new Float32Array(pos.count * 3), c = new THREE.Color(), jacket = new THREE.Color(o.jacket);
    for (let i = 0; i < pos.count; i++) {
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
      const n = names[best] || '';
      if (/Head|Neck|Eye/.test(n)) c.set(o.skin);
      else if (/Hand/.test(n)) c.set(o.skin);
      else if (/Foot|Toe/.test(n)) c.set(o.shoes);
      else if (/UpLeg|Leg/.test(n)) c.set(o.pants);
      else if (/Hips/.test(n)) c.set(o.pants);
      else c.copy(jacket);
      if (o.batik && c.equals(jacket)) { const y = pos.getY(i), x = pos.getX(i); const s = Math.sin(x * 60) * Math.sin(y * 60); c.lerp(new THREE.Color(s > .2 ? 0x2c3d6b : s < -.4 ? 0xb38b2d : o.jacket), .55); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geoCache[key] = g;
  }
  const surf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .02 });
  const MC = {}, matOf = (c, r) => MC[c + '_' + r] || (MC[c + '_' + r] = new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  const TIE_G = new THREE.BoxGeometry(.035, .2, .012), CARD_G = new THREE.BoxGeometry(.055, .075, .006), HAIR_G = new THREE.SphereGeometry(.112, 16, 10, 0, Math.PI * 2, 0, Math.PI * .46);
  const joints = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .05 });

  function spawn(scene, opt = {}) {
    const oi = (opt.outfit ?? 0) % OUTFITS.length, o = OUTFITS[oi];
    const root = SkeletonUtils.clone(gltf.scene);
    // v9.2: hanya badan yang berbayang; orang di luar layar tidak digambar (frustum culling dengan bola batas yang dilonggarkan)
    root.traverse(m => { if (m.isSkinnedMesh) { m.geometry = regionGeo(m, oi); const jt = /Joints/i.test(m.name); m.material = jt ? joints : surf; m.castShadow = !jt && !opt.noShadow; m.receiveShadow = false;
      m.frustumCulled = true; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere.clone(); m.boundingSphere.radius *= 1.6; } });
    root.position.set(opt.x || 0, opt.y || 0, opt.z || 0); root.rotation.y = opt.ry || 0; root.scale.setScalar(opt.s || 1);
    scene.add(root); root.updateMatrixWorld(true);
    const bone = n => root.getObjectByName('mixamorig' + n) || root.getObjectByName('mixamorig:' + n);
    const head = bone('Head'), top = bone('HeadTop_End'), spine = bone('Spine2'), hand = bone('RightHand');
    const s = opt.s || 1, v = new THREE.Vector3(), v2 = new THREE.Vector3(), q = new THREE.Quaternion();
    const put = (obj, b, at) => { obj.scale.multiplyScalar(s); obj.position.copy(at); root.getWorldQuaternion(q); obj.quaternion.premultiply(q); scene.add(obj); b.attach(obj); obj.traverse(m => m.isMesh && (m.castShadow = false)); };
    head.getWorldPosition(v); top.getWorldPosition(v2);
    // hair or hijab
    if (o.hijab) {
      const hm = new THREE.MeshStandardMaterial({ color: o.hijab, roughness: .85, side: THREE.DoubleSide });
      const h = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.SphereGeometry(.118, 20, 14, 0, Math.PI * 2, 0, Math.PI * .62), hm); cap.scale.set(1, 1.08, 1.1); h.add(cap);
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(.115, .2, .26, 20, 1, true, Math.PI * .25, Math.PI * 1.5), hm); drape.position.set(0, -.16, -.01); h.add(drape);
      put(h, head, v.clone().lerp(v2, .4));
    } else {
      const hair = new THREE.Mesh(HAIR_G, matOf(o.hair, .9));
      hair.scale.set(1, .9, 1.1); hair.position.z = -.012;
      const g = new THREE.Group(); g.add(hair); put(g, head, v.clone().lerp(v2, .48));
    }
    // tie / lanyard on the chest
    spine.getWorldPosition(v);
    if (opt.lite) {} // v9.2: dasi/kartu nama kecil dilewati di perangkat ringan (tidak terlihat dari jauh)
    else if (o.tie) { const t = new THREE.Mesh(TIE_G, matOf(o.tie, .5)); const g = new THREE.Group(); g.add(t); t.position.set(0, .03, .13); put(g, spine, v); }
    else { const g = new THREE.Group(); const card = new THREE.Mesh(CARD_G, matOf(0xf5f3fb, .4)); card.position.set(0, -.02, .14); g.add(card); put(g, spine, v); }
    // briefcase or tote in the right hand
    if (o.bag) { hand.getWorldPosition(v); const g = new THREE.Group(); const bm = new THREE.MeshStandardMaterial({ color: o.bag, roughness: .45, metalness: .1 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(.3, .22, .08), bm); b.position.set(0, -.15, 0); g.add(b);
      const hd = new THREE.Mesh(new THREE.TorusGeometry(.04, .008, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x111111 })); hd.position.y = -.04; g.add(hd);
      g.scale.setScalar(.9); put(g, hand, v); }

    const mixer = new THREE.AnimationMixer(root); mixers.push(mixer);
    const acts = {}; for (const k in clips) acts[k] = mixer.clipAction(clips[k]);
    let cur = null;
    const w = { root, mixer, acts,
      play(name, fade = .4, once = false) { const a = acts[name]; if (!a || a === cur) return w;
        a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1);
        if (!once) a.time = Math.random() * a.getClip().duration;
        if (cur) cur.crossFadeTo(a, fade, false); a.play(); cur = a;
        if (once) mixer.addEventListener('finished', function f(e) { if (e.action === a) { mixer.removeEventListener('finished', f); cur = null; w.play(opt.base || 'idle'); } });
        return w; } };
    w.play(opt.anim || 'idle');
    if (opt.speed) mixer.timeScale = opt.speed;
    return w;
  }
  // step: 1 = semua tiap bingkai; 2 = separuh orang bergantian tiap bingkai (hemat CPU di laptop GPU bawaan / HP)
  let flip = 0;
  return { spawn, update: (dt, step = 1) => { if (step < 2) { mixers.forEach(m => m.update(dt)); return; } flip ^= 1; for (let i = flip; i < mixers.length; i += 2) mixers[i].update(dt * 2); } };
}
