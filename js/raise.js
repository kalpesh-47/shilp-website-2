/* The temple rising as you scroll, in three.js.
   Each of the eight stages is built up course by course: a horizontal cut rises from the bottom of the stage to its top,
   and a thin saffron line marks the cut, like a mason's string line. The rendered stage images under the canvas are the
   fallback: they stay on screen until the model has loaded, and if WebGL is missing they are all there is.
   ?debug in the address exposes window.__raise. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const section = document.querySelector('[data-raise]');
if (section) init(section);

function init(section) {
  const view = section.querySelector('[data-view]');
  const canvas = section.querySelector('[data-canvas]');
  const shots = [...view.querySelectorAll('[data-shot]')];
  const stages = [...section.querySelectorAll('[data-stage]')];
  const status = section.querySelector('[data-status]');
  const stoneSet = section.querySelector('[data-stones]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const words = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

  // ---------------------------------------------------------------- scroll → progress, works with or without 3D
  // f[i] runs 0 → 1 as stage i's text moves up through the screen. The sum is the build progress, 0 → 8.
  let target = 0, shown = 0, active = -1;
  let renderer, scene, camera, root, cuts = [], flag, wake = () => {};
  function measure() {
    const vh = innerHeight;
    let p = 0, a = 0;
    stages.forEach((el, i) => {
      const top = el.getBoundingClientRect().top;
      const f = Math.min(1, Math.max(0, (vh * 0.78 - top) / (vh * 0.42)));
      p += f;
      if (f > 0.12) a = i;
    });
    target = p;
    if (a !== active) {
      active = a;
      stages.forEach((el, i) => el.classList.toggle('is-on', i === a));
      shots.forEach((img) => img.classList.toggle('is-on', +img.dataset.shot === a));
      status.textContent = 'Stage ' + (a + 1) + ' of 8';
    }
    wake();
  }
  addEventListener('scroll', measure, { passive: true });
  addEventListener('resize', measure);
  measure();

  // ---------------------------------------------------------------- 3D, loaded once the section is near
  const near = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { near.disconnect(); start().catch((err) => { console.warn('3D view not available:', err.message); stoneSet.disabled = true; }); }
  }, { rootMargin: '800px 0px' });
  near.observe(section);

  async function start() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.3;

    // The same camera as the stage renders (Blender camera converted to y-up), so the hand-over from image to model is seamless.
    camera = new THREE.PerspectiveCamera(40, 1.25, 1, 200);
    const look = new THREE.Vector3(0, 5.6, 5.6);
    camera.position.set(-18.2, 17.0, 30.2);
    camera.lookAt(look);
    const HFOV = 2 * Math.atan(18 / 40);

    // Sun from the front right, so the shadows fall across the platform where the camera can see them.
    const sun = new THREE.DirectionalLight(0xfff1df, 4.0);
    sun.position.set(20, 24, 10);
    sun.target.position.set(0, 4, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(innerWidth < 760 ? 1024 : 2048, innerWidth < 760 ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target, new THREE.HemisphereLight(0xdfe6ee, 0x8a6a55, 0.5));

    // Shadow catcher. The shadow fades out with distance so it never ends in a hard line at the edge of the canvas.
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.16 });
    groundMat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvG = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;')
        .replace('opacity * ( 1.0 - getShadowMask() )', 'opacity * ( 1.0 - getShadowMask() ) * (1.0 - smoothstep(9.0, 19.0, length(vG - vec2(0.0, 5.5))))');
    };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Stone: one sandstone texture, projected from three sides (the model has no UVs), multiplied onto the stone colour.
    const tex = await new THREE.TextureLoader().loadAsync('assets/textures/sandstone.jpg');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    const avg = averageLinear(tex.image);

    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync('assets/models/temple_build.glb');
    root = new THREE.Group();
    scene.add(root);
    const temple = gltf.scene;
    root.add(temple);
    temple.updateMatrixWorld(true);

    // Gather each stage's meshes. One-off parts sit under nodes stage_0 .. stage_7. Repeated parts (pillars, domes,
    // ceilings, shikhara pieces, kalashes) are instanced meshes at the scene root, named s<stage>_<part>.
    const groups = Array.from({ length: 8 }, () => []);
    temple.traverse((o) => {
      if (!o.isMesh) return;
      let n = o, idx = -1;
      while (n && idx < 0) { const m = /^stage_(\d)$/.exec(n.name) || /^s(\d)_/.exec(n.name); if (m) idx = +m[1]; n = n.parent; }
      if (idx >= 0) groups[idx].push(o);
      else console.warn('3D build: no stage for', o.name);
    });

    const rootInv = { value: new THREE.Matrix4() };
    groups.forEach((meshes, i) => {
      const box = new THREE.Box3();
      meshes.forEach((m) => box.union(meshBox(m)));
      const cut = { lo: box.min.y - 0.02, hi: box.max.y + 0.05, u: { value: -1 }, meshes, mats: [] };
      meshes.forEach((m) => {
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = !m.isInstancedMesh;
        const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((src) => stageMaterial(src, cut.u, rootInv, tex, avg));
        m.material = Array.isArray(m.material) ? mats : mats[0];
        cut.mats.push(...mats);
        m.customDepthMaterial = depthMaterial(cut.u, rootInv);
      });
      cuts.push(cut);
    });

    // The flag: a saffron pennant hung from the top of the pole, waving.
    const st7 = groups[7];
    const pole = poleTop(st7);
    flag = makeFlag(pole);
    root.add(flag.mesh);

    // Turn the temple by dragging sideways (vertical drags still scroll the page), or with the arrow keys.
    let yaw = 0, yawTo = 0, dragX = null;
    canvas.tabIndex = 0;
    canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (dragX === null) return; yawTo += (e.clientX - dragX) * 0.008; dragX = e.clientX; wake(); });
    const end = () => { dragX = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { yawTo += (e.key === 'ArrowLeft' ? -1 : 1) * 0.26; e.preventDefault(); wake(); }
    });

    stoneSet.addEventListener('change', (e) => {
      const c = STONES[e.target.value];
      cuts.forEach((cut) => cut.mats.forEach((m) => { if (m.userData.stone) m.color.setRGB(...c, THREE.LinearSRGBColorSpace); }));
      wake();
    });

    // Size the canvas to its box; keep the horizontal field of view when the box is narrower, like object-fit: contain.
    function size() {
      const w = view.clientWidth, h = view.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const vfov = camera.aspect < 1.25 ? 2 * Math.atan(Math.tan(HFOV / 2) / camera.aspect) : 2 * Math.atan(Math.tan(HFOV / 2) / 1.25);
      camera.fov = THREE.MathUtils.radToDeg(vfov);
      camera.updateProjectionMatrix();
      wake();
    }
    new ResizeObserver(size).observe(view);

    // Render only while the section is on screen, and only while something moves.
    let onScreen = true, raf = 0, last = performance.now();
    new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; if (onScreen) wake(); }).observe(view);
    wake = () => { if (!raf && onScreen) raf = requestAnimationFrame(frame); };

    function frame(now) {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const k = reduce ? 1 : 1 - Math.exp(-dt * 7);
      shown += (target - shown) * k;
      if (Math.abs(target - shown) < 0.001) shown = target;
      yaw += (yawTo - yaw) * (reduce ? 1 : 1 - Math.exp(-dt * 10));
      if (Math.abs(yawTo - yaw) < 0.0005) yaw = yawTo;

      root.rotation.y = yaw;
      root.updateMatrixWorld(true);
      rootInv.value.copy(root.matrixWorld).invert();

      cuts.forEach((cut, i) => {
        const f = Math.min(1, Math.max(0, shown - i));
        const on = f > 0.0005;
        cut.meshes.forEach((m) => { m.visible = on; });
        // Fully built: move the cut out of the way so no line shows.
        cut.u.value = f >= 0.999 ? cut.hi + 10 : cut.lo + (cut.hi - cut.lo) * f;
      });
      const flagF = Math.min(1, Math.max(0, shown - 7.55) / 0.4);
      flag.mesh.visible = flagF > 0;
      flag.mesh.scale.setScalar(Math.max(0.001, flagF));
      if (flag.mesh.visible) flag.wave(reduce ? 0 : now / 1000);

      renderer.render(scene, camera);
      const moving = shown !== target || yaw !== yawTo || (flag.mesh.visible && !reduce);
      if (moving) wake();
    }

    size();
    measure();
    view.classList.add('is-3d');
    canvas.classList.add('is-live');
    if (new URLSearchParams(location.search).has('debug')) window.__raise = { renderer, scene, camera, cuts, get p() { return shown; } };
  }
}

// ------------------------------------------------------------------ helpers
const STONES = {
  bansi: [0.58, 0.36, 0.29],      // Bansi Paharpur pink sandstone
  makrana: [0.80, 0.77, 0.71],    // Makrana white marble
  jaisalmer: [0.66, 0.46, 0.21]   // Jaisalmer golden limestone
};
const SAFFRON = new THREE.Color(0xD9661F);

function meshBox(m) {
  const b = new THREE.Box3();
  if (m.isInstancedMesh) {
    m.geometry.computeBoundingBox();
    const mat = new THREE.Matrix4();
    for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mat); b.union(m.geometry.boundingBox.clone().applyMatrix4(mat)); }
    return b.applyMatrix4(m.matrixWorld);
  }
  return b.setFromObject(m);
}

function poleTop(meshes) {
  // The highest vertices of stage 8 are the top of the flag pole.
  let top = -Infinity; const pts = []; const v = new THREE.Vector3();
  meshes.forEach((m) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); pts.push(v.clone()); if (v.y > top) top = v.y; } });
  const hi = pts.filter((q) => q.y > top - 0.3);
  const c = hi.reduce((s, q) => s.add(q), new THREE.Vector3()).divideScalar(hi.length);
  return new THREE.Vector3(c.x, top, c.z);
}

function makeFlag(at) {
  const L = 2.3, H = 1.05, X = 28, Y = 6;
  const geo = new THREE.PlaneGeometry(L, H, X, Y);
  geo.translate(L / 2, -H / 2, 0);
  const base = geo.attributes.position.array.slice();
  const mat = new THREE.MeshStandardMaterial({ color: SAFFRON, roughness: 0.8, side: THREE.DoubleSide, emissive: SAFFRON, emissiveIntensity: 0.08 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.position.copy(at).add(new THREE.Vector3(0.06, -0.05, 0));
  mesh.rotation.y = 0.6;
  const pos = geo.attributes.position;
  function wave(t) {
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], u = x / L;
      // A pennant: taper towards the tail, droop a little, ripple travelling outward.
      const yy = -H / 2 + (y + H / 2) * (1 - u * 0.82) - u * u * 0.35;
      const z = Math.sin(u * 7 - t * 3.2) * 0.16 * u + Math.sin(u * 13 - t * 5.1 + y) * 0.04 * u;
      pos.setXYZ(i, x * (1 - 0.04 * Math.abs(Math.sin(t * 1.3))), yy, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  wave(0);
  return { mesh, wave };
}

function averageLinear(img) {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, 32, 32);
  const d = g.getImageData(0, 0, 32, 32).data; const s = [0, 0, 0];
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  for (let i = 0; i < d.length; i += 4) { s[0] += lin(d[i]); s[1] += lin(d[i + 1]); s[2] += lin(d[i + 2]); }
  return new THREE.Vector3(s[0], s[1], s[2]).divideScalar(32 * 32);
}

// A copy of the glTF material for one stage: clipped above the stage's cut, a saffron line just below the cut,
// and for stone, the sandstone texture projected in the temple's own space so it does not slide when the temple turns.
function stageMaterial(src, cutU, rootInv, tex, avg) {
  const m = new THREE.MeshStandardMaterial({ color: src.color.clone(), roughness: src.roughness, metalness: src.metalness, envMapIntensity: 1 });
  const stone = src.name === 'stone';
  m.userData.stone = stone;
  if (src.name === 'gold') { m.roughness = 0.28; m.metalness = 1; m.color.setRGB(0.86, 0.62, 0.26, THREE.LinearSRGBColorSpace); }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCut = cutU;
    sh.uniforms.uRootInv = rootInv;
    sh.uniforms.uTex = { value: tex };
    sh.uniforms.uAvg = { value: avg };
    sh.uniforms.uSaffron = { value: new THREE.Vector3(SAFFRON.r, SAFFRON.g, SAFFRON.b) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uRootInv;\nvarying vec3 vTP;\nvarying vec3 vTN;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 tp4 = vec4(transformed, 1.0);
        vec3 tn = objectNormal;
        #ifdef USE_INSTANCING
          tp4 = instanceMatrix * tp4;
          tn = mat3(instanceMatrix) * tn;
        #endif
        mat4 toTemple = uRootInv * modelMatrix;
        vTP = (toTemple * tp4).xyz;
        vTN = normalize(mat3(toTemple) * tn);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uCut; uniform sampler2D uTex; uniform vec3 uAvg; uniform vec3 uSaffron;
        varying vec3 vTP; varying vec3 vTN;`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vTP.y > uCut) discard;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${stone ? `{
          vec3 w = pow(abs(normalize(vTN)), vec3(4.0)); w /= (w.x + w.y + w.z);
          float s = 0.42;
          vec3 t = texture2D(uTex, vTP.zy * s).rgb * w.x + texture2D(uTex, vTP.xz * s).rgb * w.y + texture2D(uTex, vTP.xy * s).rgb * w.z;
          diffuseColor.rgb *= mix(vec3(1.0), t / uAvg, 0.8);
        }` : ''}
        float cutLine = smoothstep(uCut - 0.10, uCut - 0.03, vTP.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSaffron, cutLine);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uSaffron * cutLine * 1.4;');
  };
  m.customProgramCacheKey = () => 'stage-' + (stone ? 'stone' : 'plain');
  m.side = THREE.DoubleSide; // the inside of a wall shows at the cut while it is being built
  m.shadowSide = THREE.FrontSide;
  return m;
}

// The shadow pass needs the same cut, or the unbuilt part of a stage would still cast a shadow.
function depthMaterial(cutU, rootInv) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCut = cutU;
    sh.uniforms.uRootInv = rootInv;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uRootInv;\nvarying float vTY;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 tq = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          tq = instanceMatrix * tq;
        #endif
        vTY = (uRootInv * modelMatrix * tq).y;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uCut;\nvarying float vTY;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vTY > uCut) discard;');
  };
  m.customProgramCacheKey = () => 'stage-depth';
  return m;
}
