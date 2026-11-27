/* Klio game · engine: rendering, camera, lighting, sound, input */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { generateMap } from './map.js';
import { World } from './world.js';
import { A, U, loadAll } from './assets.js';
import { initMaterials } from './models.js';
import { Game } from './game.js';
import { store, reload as reloadSrs } from './quiz.js';
import { worldToHex, clamp } from './util.js';

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uTilt: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1.08 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime, uTilt, uSat; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv; vec3 c = texture2D(tDiffuse, uv).rgb;
      /* tilt shift: miniature depth of field at the top and bottom */
      float b = smoothstep(.28, .55, abs(uv.y - .46)) * 2.2 * uTilt;
      if (b > .05) { vec3 acc = c; float w = 1.;
        for (int i = 0; i < 12; i++){ float a = float(i) * 2.39996; float r = sqrt(float(i) + .5) / 3.5;
          vec2 o = vec2(cos(a), sin(a)) * r * b / uRes; acc += texture2D(tDiffuse, uv + o).rgb; w += 1.; }
        c = acc / w; }
      /* colour grading: warm light, cool shadows */
      float l = dot(c, vec3(.2126, .7152, .0722));
      c = mix(c * vec3(.94, 1., 1.08), c * vec3(1.06, 1., .9), smoothstep(.05, .6, l));
      c = mix(vec3(l), c, uSat); c *= uTint;
      float v = smoothstep(1.15, .35, length((uv - .5) * vec2(1.15, 1.)));
      c *= mix(.62, 1., v);
      c += (h(uv * uRes + uTime) - .5) * .012;
      gl_FragColor = vec4(c, 1.);
    }`,
};


/* dust and pollen motes floating in the sunlight around the view */
class Motes {
  constructor(scene, n) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(.35, 'rgba(255,225,170,.45)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 14; p[i * 3 + 1] = Math.random() * 2.6 + .2; p[i * 3 + 2] = (Math.random() - .5) * 14; s[i] = Math.random(); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
    this.u = { uTime: U.time, uC: { value: new THREE.Vector3() }, uMap: { value: new THREE.CanvasTexture(c) }, uCol: { value: new THREE.Color(1, .9, .72) } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uTime; uniform vec3 uC; attribute float seed; varying float vA;
        void main(){ vec3 q = position; q.x += sin(uTime * .21 + seed * 31.) * .6; q.z += cos(uTime * .17 + seed * 17.) * .6; q.y += sin(uTime * .33 + seed * 9.) * .25;
          q.xz = uC.xz + mod(q.xz - uC.xz + 7., 14.) - 7.; q.y += uC.y;
          vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv;
          vA = (.35 + .65 * sin(uTime * (.6 + seed) + seed * 40.) * .5 + .5) * smoothstep(26., 6., -mv.z);
          gl_PointSize = (4. + seed * 6.) * (14. / -mv.z); }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uCol; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(uCol * t.rgb * 1.6, t.a * vA * .55); }` });
    this.pts = new THREE.Points(g, mat); this.pts.frustumCulled = false; scene.add(this.pts);
  }
  update(target) { this.u.uC.value.copy(target); }
}

/* flocks of birds over the island: instanced, wings flap in the shader, they cast shadows */
class Birds {
  constructor(scene, map) {
    const N = 16;
    const g = new THREE.BufferGeometry();
    const v = new Float32Array([0, 0, .05, -.17, .02, -.03, 0, 0, -.06, 0, 0, .05, .17, .02, -.03, 0, 0, -.06, 0, -.005, .06, 0, .01, .05, 0, 0, -.1]);
    g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0x4a443c, roughness: .95, side: THREE.DoubleSide });
    mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = float(gl_InstanceID) * 2.1; float fl = sin(uTime * 11. + ph) * (.6 + .4 * sin(uTime * .7 + ph));
      transformed.y += abs(position.x) * fl * 1.1 - abs(position.x) * .15;`); };
    const im = this.mesh = new THREE.InstancedMesh(g, mat, N); im.castShadow = true; im.frustumCulled = false;
    scene.add(im);
    const R = map.R * 1.5;
    this.b = Array.from({ length: N }, (_, i) => { const grp = i % 4; return { grp, r: 2.2 + grp * 1.3 + (i * .37 % 1) * .8, h: 2.3 + grp * .08 + (i * .53 % 1) * .25, w: (.16 + grp * .03) * (grp % 2 ? -1 : 1), a: grp * 1.7 + i * .22, cx: map.tiles[map.start].x + Math.cos(grp * 2.1) * grp * 1.4, cz: map.tiles[map.start].z + Math.sin(grp * 2.1) * grp * 1.4, s: .8 + (i * .71 % 1) * .5 }; });
    this.o = new THREE.Object3D();
  }
  update(dt, t) {
    const o = this.o;
    this.b.forEach((b, i) => {
      b.a += b.w * dt;
      const x = b.cx + Math.cos(b.a) * b.r + Math.sin(t * .3 + i) * .25, z = b.cz + Math.sin(b.a) * b.r, y = b.h + Math.sin(t * .8 + i * 1.3) * .08;
      o.position.set(x, y, z); o.rotation.set(0, -b.a + (b.w > 0 ? Math.PI : 0), Math.sin(t + i) * .25 * Math.sign(b.w)); o.scale.setScalar(b.s * .32);
      o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* graphics tiers: from old phones to powerful desktops */
export const TIERS = {
  low: { name: 'Low', desc: 'For older phones and weak computers. No shadows or grass, sparser vegetation.', pr: 1, samples: 0, shadow: 0, ao: 0, bloom: false, tilt: false, grass: 0, flora: .45, terrain: 160, birds: false, city: 3 },
  medium: { name: 'Medium', desc: 'Shadows, grass and fire glow. Good for most phones.', pr: 1.5, samples: 0, shadow: 1024, ao: 0, bloom: true, tilt: false, grass: 9000, flora: .75, terrain: 220, birds: true, city: 5 },
  high: { name: 'High', desc: 'Sharp shadows, dense grass, depth of field, antialiasing, light dust and ambient occlusion on desktop.', pr: 2, samples: 4, shadow: 2048, ao: 8, motes: 260, bloom: true, tilt: true, grass: 26000, flora: 1, terrain: 300, birds: true, city: 6 },
  ultra: { name: 'Ultra', desc: 'Full ambient occlusion, 4096 shadows, the densest forests and grass, the most light dust and the most detailed landscape.', pr: 2, samples: 4, shadow: 4096, ao: 16, motes: 520, bloom: true, tilt: true, grass: 46000, flora: 1.15, terrain: 360, birds: true, city: 8 },
};
export const TIER_ORDER = ['low', 'medium', 'high', 'ultra'];
export function gpuName() { try { const gl = document.createElement('canvas').getContext('webgl2'); const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { return ''; } }
export function autoTier() {
  const g = gpuName(), mobile = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  if (/swiftshader|llvmpipe|software|mali-4|adreno \(tm\) [3-5]/i.test(g)) return 'low';
  if (mobile) return mem < 4 || cores < 4 ? 'medium' : (/apple/i.test(g) ? 'high' : 'medium');
  if (/apple m\d|rtx|radeon rx|geforce gtx 1[0-9]|radeon pro|arc a/i.test(g)) return 'ultra';
  if (/intel/i.test(g)) return 'medium';
  return 'high';
}

class Engine {
  constructor(opts = {}) {
    this.opts = opts;
    const canvas = document.getElementById('gl');
    this.mobile = matchMedia('(pointer: coarse)').matches;
    this.tierKey = store.get('gfx', null) || store.get('gfxAuto', null) || autoTier();
    if (!TIERS[this.tierKey]) this.tierKey = 'high';
    this.tier = TIERS[this.tierKey]; this.postKey = this.tierKey;
    this.quality = this.tierKey;
    this.muted = store.get('mute', false);
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = this.scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xbfc8d2, 38, 110);
    const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromEquirectangular(A.hdr).texture; scene.environmentIntensity = .85;
    scene.background = A.hdr; scene.backgroundBlurriness = .04; scene.backgroundIntensity = .9;
    this.camera = new THREE.PerspectiveCamera(38, 1, .1, 900);

    /* lighting */
    this.hemi = new THREE.HemisphereLight(0xcfe0ff, 0x4a3c2a, .15); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff0d8, 3.4);
    sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .025;
    const sc = sun.shadow.camera; sc.left = -13; sc.right = 13; sc.top = 13; sc.bottom = -13; sc.near = 1; sc.far = 80;
    scene.add(sun, sun.target);

    this.sunAz = .9; this.sunEl = .72; this.setSun();

    /* world */
    if (opts.map) this.map = opts.map;
    else {
      let seed = store.get('seed', 0);
      if (!seed) { seed = (Math.random() * 1e9) | 0; store.set('seed', seed); }
      this.map = generateMap(seed);
      if (this.map.seed !== seed) store.set('seed', this.map.seed);
    }
    this.world = new World(scene, this.map, this.tier);
    this.birds = this.tier.birds ? new Birds(scene, this.map) : null;
    this.motes = this.tier.motes ? new Motes(scene, this.tier.motes) : null;

    /* camera */
    const c = this.controls = new OrbitControls(this.camera, canvas);
    c.enableDamping = true; c.dampingFactor = .085; c.screenSpacePanning = false;
    c.minDistance = 6.5; c.maxDistance = 26; c.minPolarAngle = .42; c.maxPolarAngle = 1.13;
    c.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    c.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    c.panSpeed = 1.1; c.rotateSpeed = .6; c.zoomSpeed = .9;
    const st = this.map.tiles[opts.start ?? this.map.start];
    c.target.set(st.x, st.h, st.z);
    this.camera.position.set(st.x + 3.6, st.h + 12.5, st.z + 12);
    c.update();

    /* post-processing */
    this.composer = null; this.buildComposer();
    this.tweens = []; this.spinners = []; this.floats = [];
    this.fx = document.getElementById('fx');
    this.raycaster = new THREE.Raycaster();
    this.resize(); addEventListener('resize', () => this.resize());
    this.input(canvas);

    this.game = new Game(this, opts.mp || null, opts.mpData || null);
    if (location.hostname === 'localhost') window.__klio = this;
    this.clock = new THREE.Clock(); this.t = 0; this.frames = 0; this.fpsT = 0; this.checked = false;
    r.setAnimationLoop(() => this.frame());
    setTimeout(() => document.body.classList.add('is-ready'), 350);
  }
  buildComposer() {
    const r = this.renderer, T = TIERS[this.postKey];
    r.setPixelRatio(Math.min(devicePixelRatio, T.pr));
    r.shadowMap.enabled = this.tier.shadow > 0;
    const sm = Math.max(512, Math.min(this.tier.shadow, T.shadow || this.tier.shadow));
    this.sun.castShadow = this.tier.shadow > 0;
    this.sun.shadow.mapSize.set(sm, sm);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    if (this.composer) this.composer.dispose && this.composer.dispose();
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: T.samples });
    const cp = this.composer = new EffectComposer(r, rt);
    cp.addPass(new RenderPass(this.scene, this.camera));
    /* guard: invalid values (NaN) from shaders must never light up in the bloom */
    cp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0., 0., 0., 1.); gl_FragColor = min(c, vec4(48.)); }' }));
    /* ambient occlusion (GTAO): contact between buildings, trees, rocks and the ground */
    this.ao = null;
    if (T.ao && !(this.mobile && this.postKey !== 'ultra')) {
      this.ao = new GTAOPass(this.scene, this.camera, 2, 2, undefined, { radius: .32, distanceExponent: 1.6, thickness: 1.2, scale: 1.15, samples: T.ao, distanceFallOff: 1 }, { radius: 5, rings: 2, samples: 10 });
      this.ao.blendIntensity = .95;
      cp.addPass(this.ao);
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .55, .92);
    this.bloom.enabled = T.bloom;
    cp.addPass(this.bloom);
    this.grade = new ShaderPass(GradeShader); this.grade.uniforms.uTilt.value = T.tilt ? 1 : 0;
    cp.addPass(this.grade);
    cp.addPass(new OutputPass());
    if (this.eraLook != null) this.setEraLook(this.eraLook);
    if (this.w) this.resize();
  }
  /* the chosen tier is saved; vegetation density needs a reload */
  setTier(key) { if (key) store.set('gfx', key); else { localStorage.removeItem('klio:gfx'); localStorage.removeItem('klio:gfxAuto'); } setTimeout(() => location.reload(), 250); }
  resize() {
    const w = innerWidth, h = innerHeight; this.w = w; this.h = h;
    this.camera.aspect = w / h; this.camera.fov = w < h ? 46 : 36; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    const pr = this.renderer.getPixelRatio();
    this.bloom.resolution.set(w * pr / 2, h * pr / 2);
    this.grade.uniforms.uRes.value.set(w * pr, h * pr);
  }
  /* mood of the age: prehistory warm and hazy, antiquity bright and saturated, history neutral */
  setEraLook(stage) {
    const L = stage <= 6 ? { tint: [1.07, 1.0, .88], sat: 1.0, exp: .9, mote: [1, .86, .62] } : stage <= 8 ? { tint: [1.05, .99, .9], sat: 1.04, exp: .93, mote: [1, .88, .7] } : stage <= 10 ? { tint: [1.06, 1.0, .86], sat: 1.12, exp: .98, mote: [1, .92, .74] } : { tint: [1, 1, 1.02], sat: 1.06, exp: .94, mote: [.9, .94, 1] };
    this.grade.uniforms.uTint.value.set(...L.tint); this.grade.uniforms.uSat.value = L.sat; this.renderer.toneMappingExposure = L.exp; this.eraLook = stage;
    if (this.motes) this.motes.u.uCol.value.setRGB(...L.mote);
  }
  setSun() {
    const d = new THREE.Vector3(Math.cos(this.sunAz) * Math.cos(this.sunEl), Math.sin(this.sunEl), Math.sin(this.sunAz) * Math.cos(this.sunEl)).normalize();
    U.sunDir.value.copy(d);
    const warm = 1 - clamp((this.sunEl - .35) / .6, 0, 1);
    this.sun.color.setRGB(1, .93 - warm * .14, .84 - warm * .3);
    this.sun.intensity = 2.6 + (1 - warm) * .7;
  }
  advanceSun() {
    const a0 = this.sunAz, e0 = this.sunEl, a1 = a0 + .55, e1 = .55 + Math.abs(Math.sin(a1 * 1.3)) * .35;
    this.tween(1.6, k => { this.sunAz = a0 + (a1 - a0) * k; this.sunEl = e0 + (e1 - e0) * k; this.setSun(); });
  }
  tween(dur, fn) { this.tweens.push({ t: 0, dur, fn }); }
  focus(t) {
    const c = this.controls, from = c.target.clone(), to = new THREE.Vector3(t.x, Math.max(0, t.h), t.z);
    if (from.distanceTo(to) < .6) return;
    const camFrom = this.camera.position.clone();
    this.tween(.7, k => { const e = 1 - Math.pow(1 - k, 3); const p = from.clone().lerp(to, e); const d = p.clone().sub(c.target); c.target.copy(p); this.camera.position.add(d); });
  }
  tileAt(x, z) { const [q, r] = worldToHex(x, z); return this.map.idx.get(q + ',' + r); }
  burst(pos, kind) {
    const e = this.world.particles.add(pos, 'ember', kind === 'gold' ? 14 : 8);
    setTimeout(() => this.world.particles.remove(e), 380);
  }
  addBeacon() {}
  floatText(pos, txt, cls = '') {
    if (!txt) return;
    const el = document.createElement('div'); el.className = 'ft ' + cls; el.textContent = txt; this.fx.appendChild(el);
    this.floats.push({ el, pos: pos.clone(), t: 0 });
  }

  /* input: a tap selects a tile, a drag moves the camera */
  input(canvas) {
    let down = null;
    canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; this.unlockAudio(); });
    canvas.addEventListener('pointerup', e => {
      if (!down || e.pointerId !== down.id) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
      if (moved > 9 || dt > 600 || document.querySelector('.modal')) return;
      const nx = e.clientX / innerWidth * 2 - 1, ny = -(e.clientY / innerHeight) * 2 + 1;
      this.raycaster.setFromCamera({ x: nx, y: ny }, this.camera);
      const hit = this.raycaster.intersectObject(this.world.terrain, false)[0];
      const ti = hit ? this.tileAt(hit.point.x, hit.point.z) : null;
      if (ti != null && (this.game.S.rev.includes(ti) || this.game.actionsFor(ti).length)) this.game.select(ti === this.game.sel ? null : ti);
      else this.game.select(null);
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') this.game.select(null); if (e.key === 'Enter' && e.shiftKey) this.game.endTurn(); });
  }

  /* sound: synthesised, no audio files */
  unlockAudio() {
    if (this.ac) return;
    try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const ac = this.ac, len = ac.sampleRate * 3, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { b = b * .985 + (Math.random() * 2 - 1) * .015; d[i] = b * 4; }
    this.noise = buf;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = this.amb = ac.createGain(); g.gain.value = this.muted ? 0 : .05;
    src.connect(f).connect(g).connect(ac.destination); src.start();
    this.windF = f;
  }
  sfx(name) {
    const ac = this.ac; if (!ac || this.muted) return;
    const now = ac.currentTime;
    const tone = (freq, t0, dur, type = 'sine', vol = .12, glide) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, now + t0);
      if (glide) o.frequency.exponentialRampToValueAtTime(glide, now + t0 + dur);
      g.gain.setValueAtTime(0, now + t0); g.gain.linearRampToValueAtTime(vol, now + t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, now + t0 + dur);
      o.connect(g).connect(ac.destination); o.start(now + t0); o.stop(now + t0 + dur + .05);
    };
    const hiss = (t0, dur, freq, vol = .2) => {
      const s = ac.createBufferSource(); s.buffer = this.noise; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8;
      const g = ac.createGain(); g.gain.setValueAtTime(0, now + t0); g.gain.linearRampToValueAtTime(vol, now + t0 + dur * .3); g.gain.exponentialRampToValueAtTime(.0001, now + t0 + dur);
      s.connect(f).connect(g).connect(ac.destination); s.start(now + t0, Math.random()); s.stop(now + t0 + dur + .05);
    };
    if (name === 'tap') tone(880, 0, .06, 'triangle', .04);
    else if (name === 'reveal') { hiss(0, .9, 900, .25); tone(523, .1, .5, 'sine', .04); }
    else if (name === 'settle') { tone(110, 0, .35, 'sine', .22, 70); tone(784, .08, .6, 'triangle', .05); }
    else if (name === 'build') { for (let k = 0; k < 3; k++) { tone(180 + k * 20, k * .13, .09, 'square', .05, 90); hiss(k * .13, .08, 2500, .12); } tone(659, .45, .7, 'triangle', .06); }
    else if (name === 'ok') { tone(784, 0, .35, 'triangle', .09); tone(1175, .09, .5, 'triangle', .07); }
    else if (name === 'half') tone(660, 0, .35, 'triangle', .07);
    else if (name === 'no') { tone(196, 0, .35, 'sawtooth', .05, 150); }
    else if (name === 'turn') { tone(98, 0, 1.6, 'sine', .16); tone(196, 0, 1.4, 'sine', .05); hiss(0, 1.2, 400, .12); }
    else if (name === 'era') { [392, 494, 587, 784].forEach((f, k) => tone(f, k * .12, 1.8, 'triangle', .07)); tone(98, 0, 2.2, 'sine', .15); }
  }
  set mutedAudio(v) {}

  frame() {
    const dt = Math.min(this.clock.getDelta(), .05); this.t += dt;
    for (let k = this.tweens.length - 1; k >= 0; k--) { const tw = this.tweens[k]; tw.t += dt; const p = Math.min(1, tw.t / tw.dur); tw.fn(p); if (p >= 1) this.tweens.splice(k, 1); }
    const c = this.controls;
    c.update();
    const R = this.map.R * 1.6, d = Math.hypot(c.target.x, c.target.z);
    if (d > R) { const k = R / d, dx = c.target.x * (1 - k), dz = c.target.z * (1 - k); c.target.x -= dx; c.target.z -= dz; this.camera.position.x -= dx; this.camera.position.z -= dz; }
    /* the shadow camera follows the view */
    const tg = c.target; this.sun.target.position.copy(tg); this.sun.position.copy(tg).addScaledVector(U.sunDir.value, 30); this.sun.target.updateMatrixWorld();
    const dist = this.camera.position.distanceTo(tg), ext = clamp(dist * .9, 8, 22);
    const sc = this.sun.shadow.camera; if (Math.abs(sc.right - ext) > .5) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
    if (this.birds) this.birds.update(dt, this.t);
    if (this.motes) this.motes.update(tg);
    this.world.update(dt, this.t);
    this.game.updatePeople(dt, this.t);
    this.spinners.forEach((s, i) => { s.rotation.y += dt * 1.5; s.position.y = .3 + Math.sin(this.t * 2 + i) * .04; });
    for (const g of this.game.models.values()) { if (g.userData.tick) g.userData.tick(this.t); if (g.userData.flicker) g.userData.flicker.intensity = 1.4 + Math.sin(this.t * 13) * .25 + Math.sin(this.t * 7.3) * .2; }
    if (this.amb && this.windF) { this.amb.gain.value = this.muted ? 0 : .045; this.windF.frequency.value = 380 + Math.sin(this.t * .3) * 140; }
    this.grade.uniforms.uTime.value = this.t;
    this.composer.render(dt);
    /* floating texts */
    const v = new THREE.Vector3();
    for (let k = this.floats.length - 1; k >= 0; k--) {
      const f = this.floats[k]; f.t += dt;
      v.copy(f.pos); v.y += f.t * .35; v.project(this.camera);
      f.el.style.transform = `translate(${(v.x * .5 + .5) * this.w}px, ${(-v.y * .5 + .5) * this.h}px) translate(-50%, -50%)`;
      f.el.style.opacity = String(clamp(f.t < .2 ? f.t / .2 : 1 - (f.t - 1.6) / .6, 0, 1));
      if (f.t > 2.2) { f.el.remove(); this.floats.splice(k, 1); }
    }
    /* adaptive quality */
    if (!this.checked) { this.frames++; this.fpsT += dt; if (this.fpsT > 5) { this.checked = true; const fps = this.frames / this.fpsT; const k = TIER_ORDER.indexOf(this.postKey);
      if (fps < 26 && k > 0 && !store.get('gfx', null)) { this.postKey = TIER_ORDER[k - 1]; store.set('gfxAuto', this.postKey); this.buildComposer(); this.frames = 0; this.fpsT = 0; this.checked = this.postKey === 'low'; } } }
  }
}

async function boot() {
  const bar = document.querySelector('.load i'), msg = document.querySelector('.load p');
  try {
    msg.textContent = 'Loading the world';
    const ldEl = document.querySelector('.load');
    await loadAll(null, p => { bar.style.transform = `scaleX(${.15 + p * .85})`; bar.style.animation = 'none'; bar.style.opacity = 1; ldEl.style.setProperty('--p', .06 + p * .94); });
    initMaterials();
    window.ENGINE = new Engine();
  } catch (e) {
    console.error(e); document.body.classList.add('is-ready');
    document.getElementById('ui').innerHTML = `<div class="fatal glass"><h2>The game failed to start</h2><p>${String(e.message || e)}</p><button class="gbtn" onclick="location.reload()">Try again</button></div>`;
  }
}
boot();
