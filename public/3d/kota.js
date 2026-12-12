// Shared 3D city kit for the landing references: quality tier, sky + sun, procedural glass towers (instanced, rising),
// drifting 3D clouds, plaza paving, palm trees, cars, and real extruded 3D letters that react to touch.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const Q = (() => {
  const mobile = innerWidth < 900 || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const phone = (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 820));
  const weak = mobile || (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
  return { mobile, weak, phone, dpr: Math.min(devicePixelRatio, phone ? 1 : weak ? 1.25 : 1.75), shadow: phone ? 512 : weak ? 1024 : 2048, crowd: phone ? 6 : mobile ? 9 : weak ? 12 : 18 };
})();

export function renderer(cv) {
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !Q.mobile, powerPreference: 'high-performance' });
  R.setPixelRatio(Q.dpr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1;
  R.shadowMap.enabled = !Q.phone; R.shadowMap.type = Q.weak ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  return R;
}
// bloom on capable machines only
export function post(R, S, C) {
  if (Q.weak) return { render: () => R.render(S, C), size: () => {} };
  const c = new EffectComposer(R); c.addPass(new RenderPass(S, C)); c.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), .38, .45, .93)); c.addPass(new OutputPass());
  return { render: () => c.render(), size: (w, h) => { c.setPixelRatio(R.getPixelRatio()); c.setSize(w, h); } };
}
// lowers resolution once if the first seconds run slowly
export function autoTune(R, onResize) { let ft = 0, fn = 0, done = false;
  return dt => { if (done) return; ft += dt; fn++; if (fn > 90) { done = true; if (ft / fn > 1 / 40) { R.setPixelRatio(Math.max(.75, R.getPixelRatio() * .7)); onResize(); } } }; }

export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// ---------- sky with a low sun, plus an environment map baked from it ----------
export function sky(S, R, { elevation = 6, azimuth = 200, top = 0x0f0a26, mid = 0x3a2a6e, horizon = 0xe39a74, glowC = 0xffc38a } = {}) {
  const sun = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimuth));
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, hor: { value: new THREE.Color(horizon) }, glowC: { value: new THREE.Color(glowC) }, sun: { value: sun } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, mid, hor, glowC, sun; varying vec3 vD;
      void main(){ float y = vD.y; vec3 c = mix(hor, mid, smoothstep(-.02, .22, y)); c = mix(c, top, smoothstep(.2, .75, y));
        float s = max(dot(vD, normalize(sun)), 0.); c += glowC * (pow(s, 8.) * .3 + pow(s, 300.) * .9) * smoothstep(-.1, .05, y);
        c = mix(c, hor * .55, smoothstep(.0, -.2, y));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), mat); dome.frustumCulled = false; dome.renderOrder = -1;
  const pm = new THREE.PMREMGenerator(R), envS = new THREE.Scene(); const d2 = dome.clone(); d2.scale.setScalar(.01); envS.add(d2);
  let rt = pm.fromScene(envS, 0, .1, 100); S.environment = rt.texture; S.add(dome);
  // re-bake the environment after the sky colours change (time of day)
  const refresh = () => { const old = rt; rt = pm.fromScene(envS, 0, .1, 100); S.environment = rt.texture; old.dispose(); };
  return { sky: dome, sun, refresh };
}
export function sunLight(S, dir, { color = 0xffd2a8, intensity = 3, size = 60 } = {}) {
  const L = new THREE.DirectionalLight(color, intensity); L.position.copy(dir).multiplyScalar(120); L.castShadow = true;
  L.shadow.mapSize.set(Q.shadow, Q.shadow); Object.assign(L.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 400 }); L.shadow.bias = -.0004; L.shadow.normalBias = .04;
  S.add(L, L.target); return L;
}

// ---------- glass towers: one instanced box, windows drawn in the shader from world position ----------
export function towers(S, list, { glass = 0x4f6fa8, frame = 0xd4d6de, lit = .28, nightGlow = 1 } = {}) {
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: glass, metalness: .35, roughness: .1, envMapIntensity: .9 });
  const U = { rise: { value: 0 }, glow: { value: nightGlow }, litP: { value: lit }, frameC: { value: new THREE.Color(frame) }, t: { value: 0 } };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float rise; varying vec3 vWP; varying vec3 vWN; varying float vSeed;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 it = instanceMatrix[3].xyz; vSeed = floor(fract(sin(dot(floor(it.xz), vec2(12.9898,78.233)))*43758.5453) * 64.) / 64.;
        float r = clamp(rise*1.6 - vSeed*.6, 0., 1.); r = 1. - pow(1. - r, 3.); transformed.y *= max(r, .001);`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp4 = vec4(transformed,1.); wp4 = instanceMatrix * wp4; wp4 = modelMatrix * wp4; vWP = wp4.xyz;
        vWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);`);
    sh.fragmentShader = 'uniform float glow, litP, t; uniform vec3 frameC; varying vec3 vWP; varying vec3 vWN; varying float vSeed;\nfloat h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float side = step(abs(vWN.y), .5);
        float along = abs(vWN.x) > .5 ? vWP.z : vWP.x;
        vec2 cs = vec2(1.5, 3.6); vec2 g = vec2(along, vWP.y) / cs; vec2 cell = floor(g); vec2 f = fract(g);
        float mull = side * (1. - step(.035, f.x) * step(f.x, .965));
        float slab = side * (1. - step(.0, f.y) * step(f.y, .84));
        float isFrame = max(mull * .7, slab);
        float sd = floor(vSeed * 64. + .5); float lit = side * (1. - isFrame) * step(1. - litP, h2(vec2(floor(cell.x / 2.), cell.y) + vec2(sd * 7., sd * 3.)));
        float tone = .85 + .3 * h2(vec2(sd, 1.)) + .08 * h2(cell + sd);
        diffuseColor.rgb = mix(diffuseColor.rgb * tone, frameC, isFrame);
        diffuseColor.rgb = mix(diffuseColor.rgb, frameC * .9, 1. - side);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(.04, .5, isFrame);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(.35, .3, isFrame);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fl = .85 + .15 * sin(t * 2. + h2(cell + sd) * 40.);
        totalEmissiveRadiance += vec3(1., .72, .42) * lit * glow * fl * (.28 + .3 * smoothstep(.0, .84, f.y));`);
  };
  const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = true; im.receiveShadow = false;
  const m = new THREE.Matrix4();
  list.forEach((b, i) => { m.compose(new THREE.Vector3(b[0], 0, b[1]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b[5] || 0), new THREE.Vector3(b[2], b[4], b[3])); im.setMatrixAt(i, m); });
  S.add(im);
  // rooftop crowns / antennas for a few tall ones
  const crownM = new THREE.MeshStandardMaterial({ color: frame, metalness: .7, roughness: .3 });
  const crowns = new THREE.Group(); S.add(crowns);
  list.forEach(b => { if (b[4] > 26 && !b[6]) { const c = new THREE.Mesh(new THREE.BoxGeometry(b[2] * .6, 2, b[3] * .6), crownM); c.position.set(b[0], b[4] + 1, b[1]); crowns.add(c);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, 6, 6), crownM); a.position.set(b[0], b[4] + 5, b[1]); crowns.add(a);
    const l = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4040 })); l.position.set(b[0], b[4] + 8, b[1]); l.userData.blink = 1; crowns.add(l); } });
  return { mesh: im, U, crowns, update(t, rise) { U.t.value = t; U.rise.value = rise; crowns.visible = rise > .95; crowns.children.forEach(c => { if (c.userData.blink) c.visible = Math.sin(t * 3 + c.position.x) > 0; }); } };
}
// random city layout around an empty plaza
export function cityLayout({ seed = 1, radius = 160, clear = 26, n = 140, tall = 1 } = {}) {
  const out = []; let k = seed;
  const r = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
  for (let i = 0; i < n * 3 && out.length < n; i++) {
    const a = r() * Math.PI * 2, d = clear + Math.pow(r(), .7) * radius, x = Math.cos(a) * d, z = Math.sin(a) * d - 20;
    if (z > 20 && Math.abs(x) < 70) continue;
    const w = 6 + r() * 10, dp = 6 + r() * 10, h = (10 + Math.pow(r(), 2.2) * 60 * tall) * (d < 60 ? 1.15 : 1);
    if (out.some(o => Math.abs(o[0] - x) < (o[2] + w) / 2 + 2 && Math.abs(o[1] - z) < (o[3] + dp) / 2 + 2)) continue;
    out.push([x, z, w, dp, h, Math.round(r()) * 0]);
  }
  return out;
}

// ---------- 3D clouds: soft lit puffs drifting through the sky ----------
export function clouds(S, { count = 14, y = 70, spread = 260, tint = 0xffd9c0 } = {}) {
  const tex = cnv(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const G = new THREE.Group(); S.add(G); const list = [];
  for (let i = 0; i < (Q.weak ? Math.ceil(count * .6) : count); i++) {
    const c = new THREE.Group(); c.position.set((hash(i, 1) - .5) * spread * 2, y + hash(i, 2) * 30, -60 - hash(i, 3) * spread);
    const n = Q.weak ? 6 : 10, sz = 18 + hash(i, 4) * 22;
    for (let j = 0; j < n; j++) {
      const top = hash(i, j + 9);
      const m = new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(tint).lerp(new THREE.Color(0x8f86b8), 1 - top), transparent: true, depthWrite: false, opacity: .55 + top * .3, fog: false });
      const s = new THREE.Sprite(m); s.position.set((hash(i, j) - .5) * sz * 2.2, top * sz * .5, (hash(j, i) - .5) * sz); s.scale.setScalar(sz * (.6 + hash(j, i + 5) * .7)); c.add(s);
    }
    G.add(c); list.push({ c, v: .6 + hash(i, 7) * 1.2 });
  }
  return { group: G, update(dt) { list.forEach(o => { o.c.position.x += o.v * dt; if (o.c.position.x > spread * 1.4) o.c.position.x = -spread * 1.4; }); } };
}

// ---------- plaza paving with wet sheen ----------
export function paving(S, { size = 400, tile = 2, color = '#5d5868', wet = .6 } = {}) {
  const t = cnv(512, 512, (x, w, h) => { x.fillStyle = color; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = Math.floor(hash(i, j) * 26 - 13); x.fillStyle = 'rgb(' + (96 + v) + ',' + (90 + v) + ',' + (108 + v) + ')'; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
    for (let k = 0; k < 900; k++) { x.fillStyle = 'rgba(0,0,0,' + hash(k, 3) * .08 + ')'; x.fillRect(hash(k, 1) * w, hash(k, 2) * h, 2, 2); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / (tile * 8), size / (tile * 8)); t.anisotropy = 8;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: t, roughness: .55 - wet * .4, metalness: .1, envMapIntensity: .6 + wet }));
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; S.add(g); return g;
}

// ---------- palm trees with swaying fronds ----------
export function palms(S, spots) {
  const trunkM = new THREE.MeshStandardMaterial({ color: 0x6e5844, roughness: .9 }), leafM = new THREE.MeshStandardMaterial({ color: 0x3f7d3f, roughness: .7, side: THREE.DoubleSide });
  const frond = new THREE.PlaneGeometry(.9, 4.2, 1, 6); frond.translate(0, 2.1, 0);
  { const p = frond.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -Math.pow(y / 4.2, 2) * 1.6); p.setX(i, p.getX(i) * (1 - y / 4.6)); } frond.computeVertexNormals(); }
  const list = [];
  spots.forEach(([x, z, h = 8], i) => { const g = new THREE.Group(); g.position.set(x, 0, z);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.18, .3, h, 8), trunkM); tr.position.y = h / 2; tr.rotation.z = (hash(i, 1) - .5) * .12; tr.castShadow = true; g.add(tr);
    const crown = new THREE.Group(); crown.position.set(Math.sin(tr.rotation.z) * -h * .5, h, 0); g.add(crown);
    for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(frond, leafM); f.rotation.set(-.9 - hash(k, i) * .5, k / 9 * Math.PI * 2, 0, 'YXZ'); f.castShadow = true; crown.add(f); }
    S.add(g); list.push({ crown, ph: hash(i, 5) * 6 }); });
  return { update(t) { list.forEach(o => { o.crown.rotation.z = Math.sin(t * .9 + o.ph) * .05; o.crown.rotation.x = Math.sin(t * .7 + o.ph) * .04; }); } };
}

// ---------- cars on loops ----------
export function cars(S, lanes) {
  const cols = [0xe8e6ef, 0x1b1d26, 0x7a1f2b, 0x2a4b7c, 0x9aa0ab, 0x3b3f46];
  const list = [];
  lanes.forEach((ln, i) => { for (let k = 0; k < ln.n; k++) {
    const g = new THREE.Group(); const body = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.1, 1.9, 2, .25), new THREE.MeshPhysicalMaterial({ color: cols[(i * 3 + k) % cols.length], metalness: .6, roughness: .25, clearcoat: 1 }));
    body.position.y = .75; body.castShadow = true; g.add(body);
    const cab = new THREE.Mesh(new RoundedBoxGeometry(2.4, .8, 1.7, 2, .2), new THREE.MeshPhysicalMaterial({ color: 0x1a1d26, metalness: .3, roughness: .05, clearcoat: 1 })); cab.position.set(-.2, 1.55, 0); g.add(cab);
    const hl = new THREE.MeshBasicMaterial({ color: 0xfff1d0 }), tl = new THREE.MeshBasicMaterial({ color: 0xff3030 });
    for (const z of [-.6, .6]) { const a = new THREE.Mesh(new THREE.BoxGeometry(.05, .18, .4), hl); a.position.set(2.11, .85, z); g.add(a); const b = new THREE.Mesh(new THREE.BoxGeometry(.05, .16, .36), tl); b.position.set(-2.11, .85, z); g.add(b); }
    S.add(g); list.push({ g, ln, u: k / ln.n + hash(i, k) * .05 }); } });
  const p = new THREE.Vector3(), p2 = new THREE.Vector3();
  return { update(dt) { list.forEach(o => { o.u = (o.u + dt * o.ln.speed / o.ln.curve.getLength()) % 1; o.ln.curve.getPointAt(o.u, p); o.ln.curve.getPointAt((o.u + .002) % 1, p2); o.g.position.copy(p); o.g.lookAt(p2); o.g.rotateY(-Math.PI / 2); }); } };
}

// ---------- real 3D letters (Archivo Black, bevelled), with fly-in, hover lift and tap ripple ----------
let fontP;
export const font = () => fontP || (fontP = new Promise((res, rej) => new FontLoader().load('fonts-archivo-black.json', res, undefined, rej)));
export function text3D(f, str, { size = 1, depth = .35, mats, spacing = .07, align = 'left' } = {}) {
  const G = new THREE.Group(), letters = []; let x = 0;
  const bevel = { bevelEnabled: true, bevelThickness: depth * .16, bevelSize: size * .022, bevelSegments: Q.weak ? 2 : 4, curveSegments: Q.weak ? 4 : 8 };
  for (const ch of str) {
    if (ch === ' ') { x += size * .32; continue; }
    const g = new TextGeometry(ch, Object.assign({ font: f, size, depth }, bevel)); g.computeBoundingBox();
    const bb = g.boundingBox, w = bb.max.x - bb.min.x; g.translate(-bb.min.x - w / 2, 0, -depth / 2);
    const m = new THREE.Mesh(g, mats); m.castShadow = true; m.receiveShadow = true;
    const piv = new THREE.Group(); piv.position.x = x + w / 2; piv.add(m); G.add(piv);
    piv.userData = { base: piv.position.clone(), lift: 0, wave: 0, i: letters.length }; letters.push(piv);
    x += w + size * spacing;
  }
  const width = x - size * spacing; letters.forEach(l => { l.position.x -= align === 'center' ? width / 2 : align === 'right' ? width : 0; l.userData.base.copy(l.position); });
  G.userData = { letters, width, shown: 0, target: 0, t0: 0 };
  return G;
}
// materials for the letters: pearly lavender face and a darker satin side
export function letterMats(face = 0xece6ff, side = 0x6a55b8) {
  return [new THREE.MeshPhysicalMaterial({ color: face, roughness: .3, metalness: .05, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .8, emissive: face, emissiveIntensity: .12 }),
    new THREE.MeshPhysicalMaterial({ color: side, roughness: .35, metalness: .55, clearcoat: .6, envMapIntensity: 1 })];
}
// per-frame letter animation: show (0..1 flag), hovered letter index, ripple origin time
export function animText(G, t, dt, show) {
  const u = G.userData; if (show !== u.target) { u.target = show; u.t0 = t; }
  u.letters.forEach((l, i) => {
    const d = l.userData, k = Math.min(1, Math.max(0, (t - u.t0) * 1.6 - i * .06));
    const e = u.target ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 4.5) : 1 - k;
    const vis = u.target ? e : Math.max(0, 1 - k * 1.2);
    d.lift += ((d.hot ? 1 : 0) - d.lift) * Math.min(1, dt * 10); d.hot = false;
    const w = d.wave > 0 ? Math.sin((t - d.wave) * 9) * Math.exp(-(t - d.wave) * 2.5) : 0;
    l.position.set(d.base.x, d.base.y + (1 - vis) * -1.2 * l.scale.y + d.lift * .35 + w * .5, d.base.z + d.lift * .4);
    l.rotation.x = (1 - vis) * -Math.PI / 2 + d.lift * -.25 + w * .3;
    l.rotation.y = Math.sin(t * .8 + i * .5) * .03 + d.lift * .15;
    l.scale.setScalar(Math.max(.001, vis));
    l.visible = vis > .01;
  });
}
// pointer interaction for any number of 3D text groups
export function textTouch(cam, dom, groups, t) {
  const ray = new THREE.Raycaster(), p = new THREE.Vector2(-9, -9); let down = false;
  const pick = () => { ray.setFromCamera(p, cam); for (const G of groups()) { if (!G.visible) continue; const hit = ray.intersectObjects(G.userData.letters, true)[0]; if (hit) { let o = hit.object; while (o && o.userData.i === undefined) o = o.parent; return { G, i: o.userData.i }; } } return null; };
  dom.addEventListener('pointermove', e => { p.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); });
  dom.addEventListener('pointerdown', e => { p.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); const h = pick(); if (h) h.G.userData.letters.forEach((l, j) => l.userData.wave = t() + Math.abs(j - h.i) * .05); });
  return () => { const h = pick(); if (h) { h.G.userData.letters[h.i].userData.hot = true; dom.style.cursor = 'pointer'; } else dom.style.cursor = ''; };
}
