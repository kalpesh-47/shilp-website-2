/* Crafts page: one mandapa pillar in three.js, turning slowly, with its four parts labelled.
   The labels follow the pillar's height on screen. Drag to turn it; with reduced motion it does not turn by itself. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const box = document.querySelector('[data-pillar]');
if (box) start(box).catch((e) => console.warn('Pillar viewer not available:', e.message));

async function start(box) {
  const canvas = box.querySelector('canvas');
  const labels = [...box.querySelectorAll('[data-at]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.2);
  sun.position.set(3, 5, 4);
  scene.add(sun, new THREE.HemisphereLight(0xe8ecef, 0x8a6a55, 0.5));

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/models/pillar_detail.glb');
  const pillar = gltf.scene;
  const bb = new THREE.Box3().setFromObject(pillar);
  const H = bb.max.y - bb.min.y;
  const spin = new THREE.Group();
  pillar.position.y -= bb.min.y;
  spin.add(pillar);
  scene.add(spin);

  const camera = new THREE.PerspectiveCamera(24, 0.75, 0.1, 50);
  const target = new THREE.Vector3(0, H * 0.53, 0);

  function size() {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the pillar's height with a margin, and pull back further on a narrow box.
    const fitH = (H * 1.26) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fitW = (0.9 * 1.6) / 2 / Math.tan(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
    const d = Math.max(fitH, fitW);
    camera.position.set(0, H * 0.54, d);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(box);
  size();

  let yaw = 0.5, vel = 0, drag = null, visible = true, last = performance.now();
  canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag === null) return; const dx = (e.clientX - drag) * 0.01; yaw += dx; vel = dx; drag = e.clientX; });
  const up = () => { drag = null; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) requestAnimationFrame(frame); }).observe(box);

  const v = new THREE.Vector3();
  function frame(now) {
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (drag === null) { vel *= 0.92; yaw += vel + (reduce ? 0 : dt * 0.25); }
    spin.rotation.y = yaw;
    renderer.render(scene, camera);
    // Labels sit just left of the pillar's silhouette at their height.
    const w = box.clientWidth, h = box.clientHeight;
    labels.forEach((el) => {
      v.set(-0.42, H * +el.dataset.at, 0).project(camera);
      el.style.left = ((v.x + 1) / 2) * w - 12 + 'px';
      el.style.top = ((1 - v.y) / 2) * h + 'px';
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
