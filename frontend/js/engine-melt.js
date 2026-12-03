/* ═══ Pointer-melt FBM background — own code, built to the codeofsagar engine spec ═══ */
import * as THREE from 'three';
const canvas = document.getElementById('meltBg');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch (e) { canvas.remove(); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const FRAG = `
  precision highp float;
  uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p){
    float v = 0.0, a = 0.5;
    mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.03; a *= 0.5; }
    return v;
  }
  void main(){
    vec2 uv = gl_FragCoord.xy / uRes;
    /* pointer melt: recent mouse positions push the field around */
    float melt = exp(-pow(length((uv - uMouse) * vec2(uRes.x / uRes.y, 1.0)), 2.0) * 9.0);
    vec2 fc = uv + melt * 0.10 * vec2(sin(uTime * 1.4 + uv.y * 9.0), cos(uTime * 1.1 + uv.x * 7.0));
    vec2 p = (fc - 0.5) * vec2(uRes.x / uRes.y, 1.0) * 2.2;
    float t = uTime * 0.12;
    p += (uMouse - 0.5) * 0.6;
    vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
    vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + 0.15 * t), fbm(p + 3.0 * q + vec2(8.3, 2.8) - 0.12 * t));
    float f = fbm(p + 3.0 * r);
    vec3 ink = vec3(0.012, 0.012, 0.016);
    vec3 smoke = vec3(0.10, 0.10, 0.12);
    vec3 ember = vec3(0.85, 0.22, 0.12);
    vec3 col = mix(ink, smoke, smoothstep(0.25, 0.75, f));
    col = mix(col, ember, smoothstep(0.55, 0.95, length(q) * 0.55) * 0.35);
    col += melt * 0.05;
    gl_FragColor = vec4(col, 1.0);
  }`;
const mat = new THREE.ShaderMaterial({
  fragmentShader: FRAG,
  uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(.5, .5) } }
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
let mx = .5, my = .5, visible = false;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = 1 - e.clientY / innerHeight; });
new IntersectionObserver(es => es.forEach(e => visible = e.isIntersecting)).observe(canvas);
function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || 400;
  renderer.setSize(w, h, false); mat.uniforms.uRes.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
}
new ResizeObserver(resize).observe(canvas); resize();
const clock = new THREE.Clock();
(function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  mat.uniforms.uTime.value = clock.getElapsedTime();
  mat.uniforms.uMouse.value.lerp(new THREE.Vector2(mx, my), .05);
  renderer.render(scene, cam);
})();
