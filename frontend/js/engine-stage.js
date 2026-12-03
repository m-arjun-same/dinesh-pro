/* ═══ Studio stage engine — own code, own assets ═══
   Dinesh's own bust (his GLB) on a plinth behind a primitive-built studio desk.
   Scroll drives the journey: bust gaze + camera are pure functions of progress,
   the laptop screen cycles his project posters per beat. 8s failsafe → cutout. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('stage3d');
const PAPER = 0xece9e3, INK = 0x0f0f0f;
const clamp01 = e => Math.min(1, Math.max(0, e));
const easeIO = e => e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
const seg = (p, a, b) => clamp01((p - a) / (b - a));

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch (e) { canvas.remove(); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
scene.background = new THREE.Color(PAPER);
scene.fog = new THREE.Fog(PAPER, 9, 18);
{ const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; }
const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, .1, 60);

scene.add(new THREE.HemisphereLight(0xfffdf4, 0x8a8578, .8));
const key = new THREE.DirectionalLight(0xffffff, 1.7);
key.position.set(4, 6.5, 5); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 5; key.shadow.camera.bottom = -2;
scene.add(key);
const rim = new THREE.DirectionalLight(0xeb5e28, .55); rim.position.set(-5, 3, -4); scene.add(rim);

const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshStandardMaterial({ color: 0xe3ded1, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const std = (color, rough = .7, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

/* ── the desk, built from primitives ── */
const desk = new THREE.Group(); desk.position.set(-.55, 0, .55); desk.rotation.y = .16; scene.add(desk);
box(4.8, .12, 1.8, std(0x17171a, .55), 0, .94, 0, desk);                    // top slab
box(.12, .88, 1.6, std(0x17171a, .6), -2.2, .47, 0, desk);                  // legs
box(.12, .88, 1.6, std(0x17171a, .6), 2.2, .47, 0, desk);
/* laptop with a living screen */
const lap = new THREE.Group(); lap.position.set(-1.05, 1.0, .18); lap.rotation.y = .48; desk.add(lap);
box(1.0, .05, .68, std(0x2a2a2e, .4, .6), 0, .025, 0, lap);
const screenPivot = new THREE.Group(); screenPivot.position.set(0, .05, -.33); screenPivot.rotation.x = -.32; lap.add(screenPivot);
box(1.0, .66, .04, std(0x2a2a2e, .4, .6), 0, .33, 0, screenPivot);
const sCan = document.createElement('canvas'); sCan.width = 512; sCan.height = 330;
const sCtx = sCan.getContext('2d');
const sTex = new THREE.CanvasTexture(sCan); sTex.colorSpace = THREE.SRGBColorSpace;
const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(.94, .6), new THREE.MeshBasicMaterial({ map: sTex }));
screenMesh.position.set(0, .33, .025); screenPivot.add(screenMesh);
const POSTERS = ['whisk-wren', 'biscuit-bramble', 'foxglove-ember', 'kapiloka', 'stoneforge', 'velvet-crumb', 'photography'];
const posterImgs = POSTERS.map(s => { const i = new Image(); i.onload = () => drawScreen(lastScreen < 0 ? 0 : lastScreen); i.src = `frontend/assets/images/projects/${s}.jpg`; return i; });
function drawScreen(idx) {
  sCtx.fillStyle = '#0f0f0f'; sCtx.fillRect(0, 0, 512, 330);
  const img = posterImgs[idx];
  if (img && img.complete && img.naturalWidth) {
    const k = Math.max(512 / img.naturalWidth, 330 / img.naturalHeight);
    sCtx.drawImage(img, (512 - img.naturalWidth * k) / 2, (330 - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  }
  sCtx.fillStyle = '#dde4c3'; sCtx.font = '700 17px monospace'; sCtx.fillText('MIND CURATOR — LIVE BUILD', 16, 312);
  sTex.needsUpdate = true;
}
/* desk props */
const mug = new THREE.Mesh(new THREE.CylinderGeometry(.075, .065, .11, 24), std(0xeb5e28, .5));
mug.position.set(.35, 1.06, .42); mug.castShadow = true; desk.add(mug);
[[1.45, 0xdde4c3], [1.45, 0xf6f4d4], [1.45, 0x0f0f0f]].forEach(([x, c], i) =>
  box(.52, .045, .38, std(c, .8), x, 1.03 + i * .047, -.38, desk).rotation.y = i * .14);
const cup = new THREE.Mesh(new THREE.CylinderGeometry(.06, .05, .12, 20), std(0x0f0f0f, .6));
cup.position.set(.75, 1.06, -.45); cup.castShadow = true; desk.add(cup);
for (let i = 0; i < 3; i++) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .3, 8), std([0xeb5e28, 0x0f0f0f, 0xdde4c3][i], .5));
  p.position.set(.72 + i * .03, 1.2, -.45); p.rotation.z = (i - 1) * .16; desk.add(p);
}

/* ── Dinesh's bust on its plinth ── */
const plinth = new THREE.Mesh(new THREE.CylinderGeometry(.36, .42, .85, 36), std(0x17171a, .5));
plinth.position.set(.95, .425, -.5); plinth.castShadow = true; plinth.receiveShadow = true; scene.add(plinth);
const bustGroup = new THREE.Group(); bustGroup.position.set(.95, .85, -.5); scene.add(bustGroup);
let bust = null, ready = false;
const failsafe = setTimeout(() => { /* desk scene alone is the fallback */ }, 8000);
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
loader.load('frontend/assets/models/dinesh-head.glb', g => {
  bust = g.scene;
  const b = new THREE.Box3().setFromObject(bust), size = b.getSize(new THREE.Vector3());
  bust.scale.setScalar(1.55 / size.y);
  const b2 = new THREE.Box3().setFromObject(bust);
  bust.position.y -= b2.min.y;
  bust.traverse(o => { if (o.isMesh) { o.castShadow = true; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if ('envMapIntensity' in m) m.envMapIntensity = .55; if (m.color) m.color.setRGB(1, 1, 1); }); } });
  bustGroup.add(bust);
  ready = true; clearTimeout(failsafe);
}, undefined, () => { /* keep the desk scene as-is */ });

/* ── scroll journey ── */
let targetP = 0, curP = 0, mx = 0, my = 0;
addEventListener('scroll', () => {
  const h = document.documentElement;
  targetP = clamp01(scrollY / Math.max(1, h.scrollHeight - innerHeight));
}, { passive: true });
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
const forced = new URLSearchParams(location.search).get('p');
if (forced !== null) targetP = curP = parseFloat(forced);

const CAM = [
  [0.00, [0, 1.65, 5.6], [0, 1.02, 0]],
  [0.30, [-.8, 1.5, 5.1], [0, 1.0, 0]],
  [0.55, [.85, 1.8, 5.9], [0, 1.05, 0]],
  [0.80, [.1, 1.45, 4.9], [0, 1.0, 0]],
  [1.00, [0, 1.7, 5.7], [0, 1.02, 0]]
];
function camAt(p) {
  let a = CAM[0], b = CAM[CAM.length - 1];
  for (let i = 0; i < CAM.length - 1; i++) if (p >= CAM[i][0] && p <= CAM[i + 1][0]) { a = CAM[i]; b = CAM[i + 1]; break; }
  const t = easeIO(seg(p, a[0], b[0])), L = (u, v) => u.map((x, i) => x + (v[i] - x) * t);
  const pos = L(a[1], b[1]);
  if (innerWidth / innerHeight < 1) pos[2] *= 1.5;
  camera.position.set(...pos); camera.lookAt(...L(a[2], b[2]));
}
/* gaze beats: [p, rotY, rotX] — he looks at the work, then the process, then you */
const GAZE = [[0, 0, 0], [.3, -.5, .12], [.52, .15, 0], [.78, .45, .05], [1, 0, .1]];
function gazeAt(p) {
  let a = GAZE[0], b = GAZE[GAZE.length - 1];
  for (let i = 0; i < GAZE.length - 1; i++) if (p >= GAZE[i][0] && p <= GAZE[i + 1][0]) { a = GAZE[i]; b = GAZE[i + 1]; break; }
  const t = easeIO(seg(p, a[0], b[0]));
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
let lastScreen = -1;
const clock = new THREE.Clock();
(function tick() {
  requestAnimationFrame(tick);
  const t = clock.getElapsedTime();
  curP += (targetP - curP) * .07;
  camAt(curP);
  const si = Math.min(6, Math.floor(curP * 7.2));
  if (si !== lastScreen) { lastScreen = si; drawScreen(si); }
  if (bust) {
    const [gy, gx] = gazeAt(curP);
    bustGroup.rotation.y += ((gy + mx * .35) - bustGroup.rotation.y) * .05;
    bustGroup.rotation.x += ((gx + my * .12) - bustGroup.rotation.x) * .05;
    bustGroup.position.y = .85 + Math.sin(t * .9) * .012;
  }
  renderer.render(scene, camera);
})();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
drawScreen(0);
