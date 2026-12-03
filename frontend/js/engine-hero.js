/* ═══ Character stage engine — own code, built to the codeofsagar engine spec ═══
   3-layer AnimationMixer (base / legs-only / upper-body gesture), scrubbed
   stand↔sit clip, scroll-driven camera beats, 8s asset failsafe → lite image. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('stage3d');
const lite = document.getElementById('stageLite');
const M = 'frontend/assets/models/';
const LEGS = /(Hips|Leg|Foot|Toe)/;
const clamp01 = e => Math.min(1, Math.max(0, e));
const easeIO = e => e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
const seg = (p, a, b) => clamp01((p - a) / (b - a));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
} catch (e) { lite.hidden = false; canvas.remove(); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06;
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
{ const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; }
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 60);
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1210, .85));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3.5, 5, 4.5); scene.add(key);
const rim = new THREE.DirectionalLight(0xff5a3c, 1.1); rim.position.set(-4, 2.5, -3); scene.add(rim);

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const load = url => new Promise((res, rej) => loader.load(url, res, undefined, rej));
const stage = new THREE.Group(); scene.add(stage);

/* desk set */
const setGroup = new THREE.Group(); setGroup.position.set(.95, 0, 0); stage.add(setGroup);

let mixer, actions = {}, screenMesh = null, ready = false, deskTopY = () => 0;
const failsafe = setTimeout(() => { if (!ready) { lite.hidden = false; canvas.style.display = 'none'; } }, new URLSearchParams(location.search).has('p') ? 60000 : 8000);

function filtered(clip, keepLegs, stripPos) {
  const c = clip.clone();
  c.tracks = c.tracks.filter(t => keepLegs ? LEGS.test(t.name) : !LEGS.test(t.name));
  if (stripPos) c.tracks = c.tracks.filter(t => !t.name.endsWith('.position') && !t.name.endsWith('.scale'));
  return c;
}
function makeAction(clip, weight = 0) {
  const a = mixer.clipAction(clip);
  a.setLoop(THREE.LoopRepeat, Infinity); a.setEffectiveWeight(weight); a.play();
  return a;
}

Promise.all([
  load(M + 'sagar.glb'), load(M + 'desk2.glb'), load(M + 'chair.glb'), load(M + 'macbook_ultra_concept.glb'),
  load(M + 'anim/typing.glb'), load(M + 'anim/standToSit.glb'), load(M + 'anim/pointing.glb'),
  load(M + 'anim/waving.glb'), load(M + 'anim/thumbsUp.glb'),
  fetch(M + 'anim/listening.json').then(r => r.json())
]).then(([sagar, desk, chair, mac, typing, standSit, pointing, waving, thumbs, listeningJson]) => {
  const fit = (obj, target, axis = 'y') => {           // normalize any prop to real-world size, grounded
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
    const k = target / (axis === 'y' ? size.y : size.x); obj.scale.setScalar(k);
    const b2 = new THREE.Box3().setFromObject(obj); obj.position.y -= b2.min.y;
    return new THREE.Box3().setFromObject(obj);
  };
  const deskBox = fit(desk.scene, 7, 'x'); setGroup.add(desk.scene);
  const deskTop = deskBox.max.y; deskTopY = () => deskTop;
  setGroup.position.set(.6, -deskTop + .05, -.6);
  fit(mac.scene, .34, 'x'); setGroup.add(mac.scene);
  mac.scene.position.set(.88, deskTop, .36); mac.scene.rotation.y = Math.PI * .92;
  mac.scene.traverse(o => { if (o.isMesh && /screen|display/i.test(o.name)) screenMesh = o; });

  [sagar.scene, desk.scene, mac.scene].forEach(root => root.traverse(o => {
    if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(m => { if ('envMapIntensity' in m) m.envMapIntensity = .45; }); }
  }));
  const hero = sagar.scene; fit(hero, .5); hero.position.set(.95, deskTopY() - .155, .05); hero.rotation.y = -.25; setGroup.add(hero);
  mixer = new THREE.AnimationMixer(hero);
  const clipOf = g => g.animations[0];
  const typeClip = clipOf(typing), sitClip = clipOf(standSit);
  actions.typing = makeAction(typeClip, 1);
  actions.lower = makeAction(filtered(typeClip, true), 0);            // legs keep typing-seat
  actions.point = makeAction(filtered(clipOf(pointing), false, true), 0);
  actions.waveU = makeAction(filtered(clipOf(waving), false, true), 0);
  actions.thumb = makeAction(filtered(clipOf(thumbs), false, true), 0);
  actions.wave = makeAction(clipOf(waving), 0);                       // full-body standing wave
  actions.listen = makeAction(THREE.AnimationClip.parse(listeningJson), 0);
  actions.sit = mixer.clipAction(sitClip);                            // scrubbed, not looped by time
  actions.sit.setLoop(THREE.LoopOnce, 1); actions.sit.clampWhenFinished = true;
  actions.sit.setEffectiveWeight(0); actions.sit.play(); actions.sit.timeScale = 0;
  actions.sitDur = sitClip.duration;
  ready = true; clearTimeout(failsafe);
}).catch(e => { console.error('HERO-ENGINE-FAIL', e && e.message, e && e.stack && e.stack.split('\n')[1]); lite.hidden = false; canvas.style.display = 'none'; });

/* ── scroll progress (Lenis if present, else native) ── */
let targetP = 0, curP = 0;
function readScroll() {
  const h = document.documentElement;
  targetP = clamp01(scrollY / Math.max(1, h.scrollHeight - innerHeight));
}
addEventListener('scroll', readScroll, { passive: true }); readScroll();
const forced = new URLSearchParams(location.search).get('p');
if (forced !== null) { targetP = curP = parseFloat(forced); }

/* camera beats: [p, camPos, look] */
const KEYS = [
  [0.00, [1.55, .95, 4.9], [0.85, .34, 0]],
  [0.30, [1.1, 1.05, 5.3], [0.85, .36, 0]],
  [0.55, [0.55, 1.0, 5.0], [0.9, .36, 0]],
  [0.78, [1.0, 1.15, 5.4], [0.9, .36, 0]],
  [1.00, [1.7, .9, 4.8], [0.85, .34, 0]]
];
function camAt(p) {
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) if (p >= KEYS[i][0] && p <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  const t = easeIO(seg(p, a[0], b[0]));
  const lerp3 = (u, v) => u.map((x, i) => x + (v[i] - x) * t);
  const pos = lerp3(a[1], b[1]);
  if (innerWidth / innerHeight < 1) pos[2] *= 1.55;   // phones: pull back so the set fits the narrow frame
  camera.position.set(...pos); camera.lookAt(...lerp3(a[2], b[2]));
}

/* per-frame state machine — weights are targets, lerped like the reference */
const W = { typing: 1, lower: 0, point: 0, waveU: 0, thumb: 0, wave: 0, listen: 0, sit: 0 };
function drive(p) {
  for (const k in W) W[k] = 0;
  const stand = seg(p, .50, .58) - seg(p, .72, .79);       // stand window in process section
  if (stand > 0) {                                          // scrubbed stand↔sit + full wave
    W.sit = 1; actions.sit.time = (1 - easeIO(clamp01(stand))) * actions.sitDur;
    W.wave = seg(p, .56, .62) - seg(p, .68, .73);
    W.typing = 1 - Math.max(seg(p, .50, .56), W.wave);
  } else if (p < .30) { W.typing = 1; }
  else if (p < .50) { W.lower = 1; W.point = 1; }           // seated: legs type, arms point at the deck
  else if (p < .82) { W.lower = 1; W.thumb = 1; }
  else { W.listen = 1; }                                    // footer: he listens
  if (screenMesh) screenMesh.material.emissiveIntensity = .6 + .4 * Math.sin(performance.now() * .002);
}
const clock = new THREE.Clock();
(function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), .05);
  curP += (targetP - curP) * .075;
  camAt(curP);
  if (mixer) {
    drive(curP);
    for (const k in actions) {
      if (k === 'sitDur') continue;
      const a = actions[k], goal = W[k] || 0;
      a.setEffectiveWeight(a.getEffectiveWeight() + (goal - a.getEffectiveWeight()) * Math.min(1, dt * 5));
    }
    mixer.update(dt);
  }
  renderer.render(scene, camera);
})();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
