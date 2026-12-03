/* ═══ Goo card-deck engine — own code, built to the codeofsagar engine spec ═══
   Per-card ShaderMaterial (split/focus/deal/flip + goo wobble), 9-tap gaussian
   blur pass, alpha-goo composite. Drag to browse; click the focused card. */
import * as THREE from 'three';

const wrap = document.querySelector('.deck-wrap');
const canvas = document.getElementById('deck3d');
const PROJECTS = ['whisk-wren', 'biscuit-bramble', 'foxglove-ember', 'kapiloka', 'stoneforge', 'velvet-crumb', 'photography'];
const IMG = s => `frontend/assets/images/projects/${s}.jpg`;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch (e) { wrap.querySelector('.deck-fallback').hidden = false; canvas.remove(); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 2, .1, 50); camera.position.set(0, 0, 9.5);

const VERT = `
  uniform float uIndex; uniform float uFocusX;
  varying vec2 vUv; varying float vLocal; varying float vF; varying float vDist;
  void main(){
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position,1.);
    vDist = abs(wp.x - uFocusX);
    vF = clamp((wp.x + 7.5) / 15., 0., 1.);
    vLocal = 1. - clamp(vDist / 2.8, 0., 1.);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const FRAG = `
  uniform sampler2D uTex; uniform float uAspect; uniform float uIndex; uniform float uLift;
  uniform float uSplit; uniform float uFocus; uniform float uGoo; uniform float uTime; uniform float uDeal; uniform float uFlip;
  varying vec2 vUv; varying float vLocal; varying float vF; varying float vDist;
  void main(){
    if (vLocal == 0. && uIndex != 0.) discard;
    if (vDist > 5.5 + (1. - uFocus) * 20.) discard;
    float page = 1.667;
    vec2 uv = vUv;
    if (uFlip > 0.5) uv.x = 1. - uv.x;
    if (page < uAspect) uv.x = (uv.x - 0.5) * (page / uAspect) + 0.5;
    else uv.y = (uv.y - 0.5) * (uAspect / page) + 0.5;
    uv = (uv - 0.5) * (1. - uLift * smoothstep(0.65, 0.95, vF) * 0.156) + 0.5;
    uv += uGoo * 0.012 * vec2(sin(vUv.y * 14. + uTime * 3.), sin(vUv.x * 11. + uTime * 2.4));
    vec4 tex = texture2D(uTex, uv);
    vec2 q = abs(vUv - 0.5) - vec2(0.44, 0.40);
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 0.055;
    float a = 1. - smoothstep(-0.01, 0.01, d);
    gl_FragColor = vec4(tex.rgb, tex.a * a);
  }`;
const BLUR = `
  uniform sampler2D uTex; uniform vec2 uStep; varying vec2 vUv;
  void main(){
    vec4 acc = vec4(0.); float sum = 0.;
    for (int i = -4; i <= 4; i++) {
      float w = exp(-float(i * i) / 8.);
      acc += texture2D(uTex, vUv + uStep * float(i) / 4.) * w; sum += w;
    }
    gl_FragColor = acc / sum;
  }`;
const COMP = `
  uniform sampler2D uScene; uniform sampler2D uBlur; uniform float uGoo; varying vec2 vUv;
  void main(){
    vec4 s = texture2D(uScene, vUv);
    vec4 b = texture2D(uBlur, vUv);
    float g = smoothstep(0.28, 0.5, b.a) * uGoo;
    vec3 bc = b.rgb / max(b.a, 0.001);
    gl_FragColor = vec4(s.rgb + (1. - s.a) * bc * g, s.a + (1. - s.a) * g);
  }`;
const QUAD_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

function passMat(frag, uniforms) {
  return new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
}
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
const quadScene = new THREE.Scene(); quadScene.add(quad);

let rtA, rtB, rtC;
function makeRTs() {
  const w = canvas.clientWidth * renderer.getPixelRatio(), h = canvas.clientHeight * renderer.getPixelRatio();
  [rtA, rtB, rtC].forEach(r => r && r.dispose());
  const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  rtA = new THREE.WebGLRenderTarget(w, h, opt); rtB = new THREE.WebGLRenderTarget(w, h, opt); rtC = new THREE.WebGLRenderTarget(w, h, opt);
}
const blurMat = passMat(BLUR, { uTex: { value: null }, uStep: { value: new THREE.Vector2() } });
const compMat = passMat(COMP, { uScene: { value: null }, uBlur: { value: null }, uGoo: { value: 1 } });

/* cards */
const texLoader = new THREE.TextureLoader();
const cards = [];
PROJECTS.forEach((slug, i) => {
  const tex = texLoader.load(IMG(slug));
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true,
    uniforms: {
      uTex: { value: tex }, uAspect: { value: 1.78 }, uIndex: { value: i }, uLift: { value: 0 },
      uSplit: { value: 1 }, uFocus: { value: 0 }, uGoo: { value: 1 }, uTime: { value: 0 },
      uDeal: { value: 0 }, uFlip: { value: 0 }, uFocusX: { value: 0 }
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 1.83), mat);
  m.userData.i = i; scene.add(m); cards.push(m);
});

let offset = 2, targetOffset = 2, deal = 0, dealTarget = 0, inView = false;
new IntersectionObserver(es => {
  es.forEach(e => { inView = e.isIntersecting; if (inView) dealTarget = 1; });
}, { threshold: .25 }).observe(wrap);
if ('ScrollTrigger' in window && 'gsap' in window) { /* IO is enough; keep one system */ }

/* drag */
let dragging = false, lastX = 0, moved = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; moved = 0; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
  targetOffset = THREE.MathUtils.clamp(targetOffset - dx * .006, 0, PROJECTS.length - 1);
});
canvas.addEventListener('pointerup', () => {
  dragging = false;
  targetOffset = Math.round(targetOffset);
  if (moved < 6) location.href = 'projects/';
});
canvas.addEventListener('wheel', e => {
  targetOffset = THREE.MathUtils.clamp(targetOffset + Math.sign(e.deltaY) * .5, 0, PROJECTS.length - 1);
}, { passive: true });

function resize() { renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); camera.aspect = canvas.clientWidth / canvas.clientHeight; camera.updateProjectionMatrix(); makeRTs(); }
new ResizeObserver(resize).observe(wrap); resize();

const easeOut = e => 1 - Math.pow(1 - e, 3);
const clock = new THREE.Clock();
(function tick() {
  requestAnimationFrame(tick);
  if (!inView && deal === 0) return;
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  offset += (targetOffset - offset) * Math.min(1, dt * 6);
  deal += (dealTarget - deal) * Math.min(1, dt * 1.6);
  cards.forEach((m, i) => {
    const rel = i - offset;
    const d = THREE.MathUtils.clamp(deal * 1.5 - i * .07, 0, 1);
    m.position.x = rel * 3.35 * easeOut(d);
    m.position.y = -Math.abs(rel) * .12 * easeOut(d);
    m.position.z = -Math.abs(rel) * .7;
    m.rotation.z = rel * -.045 * easeOut(d);
    m.rotation.y = rel * -.12;
    const focus = 1 - Math.min(1, Math.abs(rel));
    m.material.uniforms.uTime.value = t;
    m.material.uniforms.uLift.value = focus;
    m.material.uniforms.uFocus.value = inView ? 1 : 0;
    m.material.uniforms.uFocusX.value = 0;
    m.material.uniforms.uDeal.value = d;
    m.scale.setScalar(1 + focus * .1);
  });
  /* scene → blur H → blur V → goo composite */
  renderer.setRenderTarget(rtA); renderer.render(scene, camera);
  const px = renderer.getPixelRatio();
  blurMat.uniforms.uTex.value = rtA.texture; blurMat.uniforms.uStep.value.set(1.1 / (canvas.clientWidth * px), 0);
  quad.material = blurMat; renderer.setRenderTarget(rtB); renderer.render(quadScene, quadCam);
  blurMat.uniforms.uTex.value = rtB.texture; blurMat.uniforms.uStep.value.set(0, 1.1 / (canvas.clientHeight * px));
  renderer.setRenderTarget(rtC); renderer.render(quadScene, quadCam);
  compMat.uniforms.uScene.value = rtA.texture; compMat.uniforms.uBlur.value = rtC.texture;
  quad.material = compMat; renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
})();
