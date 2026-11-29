/* Klio · Asset loading: Poly Haven models and textures, the sky, wind and triplanar materials. */
import * as THREE from 'three';
import { rtInject } from './rt.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLSL_NOISE } from './util.js';

export const A = { tex: {}, models: {}, hdr: null, arrays: {} };
export const U = { time: { value: 0 }, sunDir: { value: new THREE.Vector3(.5, .8, .3).normalize() }, wind: { value: 1 }, hTex: { value: null }, hE: { value: 30 }, fogCol: { value: new THREE.Color(0xb8c6d4) }, fogD: { value: .011 } };

const MODELS = ['island_tree_02', 'island_tree_01', 'island_tree_03', 'mountainside', 'rock_face_01', 'coast_rocks_01', 'quiver_tree_02', 'shrub_02', 'shrub_03', 'shrub_04', 'fern_02', 'rock_07', 'rock_09', 'stone_01', 'rock_moss_set_01', 'namaqualand_boulder_02',
  'dead_tree_trunk_02', 'tree_stump_01', 'dry_branches_medium_01', 'stone_fire_pit', 'wooden_bucket_01', 'wicker_basket_01', 'wicker_basket_02', 'antique_ceramic_vase_01', 'ceramic_pot',
  'jug_01', 'brass_pot_01', 'wooden_crate_01', 'wooden_barrels_01', 'wooden_bowl_01', 'carved_wooden_plate', 'planter_pot_clay', 'wooden_axe', 'wooden_crate_02', 'wooden_bucket_02', 'painted_wooden_bench', 'wooden_stool_02', 'wooden_ladder', 'Barrel_01'];
const BTEX = ['thatch_roof_angled', 'reed_roof_04', 'clay_plaster', 'patterned_clay_plaster', 'large_sandstone_blocks', 'sandstone_blocks_05', 'medieval_red_brick', 'bark_brown_02', 'rough_wood', 'brown_leather', 'fabric_leather_02', 'stone_wall', 'white_plaster_rough_01', 'rock_wall_02', 'wood_trunk_wall', 'beam_wall_01', 'rustic_stone_wall_02', 'castle_wall_slates', 'clay_roof_tiles_02', 'medieval_wall_01', 'roof_slates_02', 'patterned_clay_wall'];

async function loadImage(url) { const r = await fetch(url); const b = await r.blob(); return await createImageBitmap(b); }
function arrayFromStrip(img, layers, size) {
  const c = document.createElement('canvas'); c.width = size; c.height = size * layers;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, size, size * layers);
  const data = new Uint8Array(x.getImageData(0, 0, size, size * layers).data.buffer);
  const t = new THREE.DataArrayTexture(data, size, size, layers);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

export async function loadAll(renderer, onProgress) {
  let done = 0; const total = MODELS.length + BTEX.length * 2 + 6;
  const tick = () => onProgress && onProgress(++done / total);
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const tl = new THREE.TextureLoader();
  const tex = (url, srgb) => tl.loadAsync(url).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; tick(); return t; });
  const jobs = [];
  jobs.push(new RGBELoader().loadAsync('/hdri/sky.hdr').then(t => { t.mapping = THREE.EquirectangularReflectionMapping; A.hdr = t; tick(); }));
  const coarse = matchMedia('(pointer: coarse)').matches, tsz = coarse ? 768 : 1024;
  jobs.push(loadImage('/t/terrain_albedo.webp').then(img => { A.arrays.albedo = arrayFromStrip(img, 10, tsz); A.arrays.albedo.colorSpace = THREE.SRGBColorSpace; tick(); }));
  jobs.push(loadImage('/t/terrain_normal.webp').then(img => { A.arrays.normal = arrayFromStrip(img, 10, 512); tick(); }));
  jobs.push(tex('/t/leaves.webp', true).then(t => A.tex.leaves = t));
  jobs.push(tex('/t/leafclump.webp', true).then(t => A.tex.clump = t));
  jobs.push(tex('/t/firbranch.webp', true).then(t => A.tex.fir = t));
  jobs.push(tex('/t/waternormals.webp', false).then(t => A.tex.water = t));
  for (const n of BTEX) { jobs.push(tex(`/t/${n}_d.webp`, true).then(t => (A.tex[n] = A.tex[n] || {}).d = t)); jobs.push(tex(`/t/${n}_n.webp`, false).then(t => (A.tex[n] = A.tex[n] || {}).n = t)); }
  for (const m of MODELS) jobs.push(gl.loadAsync(`/m/${m}.glb`).then(g => { A.models[m] = prepModel(g.scene, m); tick(); }));
  await Promise.all(jobs);
  return A;
}

function prepModel(root, name) {
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3());
  const parts = [];
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh) return;
    const src = o.geometry, g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(src.attributes)) {
      const s = a.itemSize, arr = new Float32Array(a.count * s);
      for (let i = 0; i < a.count; i++) { arr[i * s] = a.getX(i); if (s > 1) arr[i * s + 1] = a.getY(i); if (s > 2) arr[i * s + 2] = a.getZ(i); if (s > 3) arr[i * s + 3] = a.getW(i); }
      g.setAttribute(name, new THREE.BufferAttribute(arr, s));
    }
    if (src.index) g.setIndex(Array.from(src.index.array));
    g.applyMatrix4(o.matrixWorld); g.translate(-c.x, -box.min.y, -c.z);
    if (!g.attributes.normal) g.computeVertexNormals();
    const m = o.material;
    if (m.transparent || m.alphaMode === 'BLEND' || /leaves|twig|shrub|fern/.test(m.name || name)) { m.transparent = false; m.alphaTest = .45; m.side = THREE.DoubleSide; m.depthWrite = true; }
    if (m.map) m.map.anisotropy = 8;
    m.envMapIntensity = .7;
    if (/rock|stone|boulder|stump|trunk|branches/.test(name)) { m.roughness = 1; m.metalness = 0; }
    const foliage = /tree|shrub|fern|leaves/.test(name);
    if (foliage) addWind(m, /leaves|shrub|fern/.test(m.name || name) ? .06 : .015);
    if (m.alphaTest > 0) alphaFix(m);
    parts.push({ geo: g, mat: m });
  });
  const size = box.getSize(new THREE.Vector3());
  return { parts, size, h: size.y };
}

export function alphaFix(m) {
  if (m.userData.af) return m; m.userData.af = true;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `
      #ifdef USE_MAP
      { vec2 ts = vec2(textureSize(map, 0)), dx = dFdx(vMapUv * ts), dy = dFdy(vMapUv * ts);
        float lod = .5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8));
        diffuseColor.a *= 1. + max(0., lod) * .32; }
      #endif
      #include <alphatest_fragment>`);
  };
  m.customProgramCacheKey = () => pk() + '|af';
  return m;
}
export function addWind(m, amt) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.uTime = U.time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = vec3(0.);
          #ifdef USE_INSTANCING
            ip = instanceMatrix[3].xyz;
          #endif
          float hgt = max(position.y, 0.);
          float ph = ip.x * .7 + ip.z * .9;
          transformed.x += sin(uTime * 1.6 + ph + position.z * 3.) * hgt * ${amt.toFixed(3)};
          transformed.z += cos(uTime * 1.25 + ph * 1.3 + position.x * 3.) * hgt * ${(amt * .7).toFixed(3)}; }`);
  };
  m.customProgramCacheKey = () => 'wind' + amt + (m.name || '');
}

const tmCache = new Map();
export function triMat(name, o = {}) {
  const key = name + JSON.stringify(o);
  if (tmCache.has(key)) return tmCache.get(key);
  const t = A.tex[name];
  const m = new THREE.MeshStandardMaterial({ color: o.tint ?? 0xffffff, roughness: o.rough ?? 1, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide, envMapIntensity: o.env ?? .8 });
  const scale = o.scale ?? 2.5;
  m.onBeforeCompile = sh => {
    sh.uniforms.tD = { value: t.d }; sh.uniforms.tN = { value: t.n }; sh.uniforms.uS = { value: scale }; sh.uniforms.tHt = U.hTex; sh.uniforms.uHE = U.hE;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON; varying vec3 vM0; varying vec3 vM1; varying vec3 vM2; varying vec3 vCW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal; vM0 = normalMatrix * vec3(1.,0.,0.); vM1 = normalMatrix * vec3(0.,1.,0.); vM2 = normalMatrix * vec3(0.,0.,1.);\n{ vec4 cw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n cw = instanceMatrix * cw;\n#endif\n vCW = (modelMatrix * cw).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tD, tN, tHt; uniform float uS, uHE; varying vec3 vOP; varying vec3 vON; varying vec3 vM0; varying vec3 vM1; varying vec3 vM2; varying vec3 vCW;
      vec3 triW(){ vec3 b = pow(abs(normalize(vON)), vec3(4.)); return b / (b.x + b.y + b.z); }`)
      .replace('#include <map_fragment>', `{
        vec3 b = triW(); vec3 p = vOP * uS;
        vec3 cx = texture2D(tD, p.zy).rgb, cy = texture2D(tD, p.xz).rgb, cz = texture2D(tD, p.xy).rgb;
        vec3 col = cx * b.x + cy * b.y + cz * b.z;
        diffuseColor.rgb *= col;

        float gh = max(texture2D(tHt, vCW.xz / uHE * .5 + .5).r * 5. - 2.5, 0.), ct = smoothstep(0., 1., clamp((vCW.y - gh) / .17, 0., 1.));
        diffuseColor.rgb *= mix(vec3(.52, .47, .41), vec3(1.), ct);
      }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; {
        vec3 b = triW(); vec3 p = vOP * uS;
        float r = texture2D(tN, p.zy).b * b.x + texture2D(tN, p.xz).b * b.y + texture2D(tN, p.xy).b * b.z;
        roughnessFactor *= mix(.55, 1.05, r); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 b = triW(); vec3 p = vOP * uS; vec3 n0 = normalize(vON);
          vec2 nx = texture2D(tN, p.zy).rg * 2. - 1., ny = texture2D(tN, p.xz).rg * 2. - 1., nz = texture2D(tN, p.xy).rg * 2. - 1.;
          vec3 pert = vec3(0., nx.y, nx.x) * b.x + vec3(ny.x, 0., ny.y) * b.y + vec3(nz.x, nz.y, 0.) * b.z;
          vec3 objN = normalize(n0 + pert * ${(o.bump ?? 1).toFixed(2)});
          normal = normalize(mat3(vM0, vM1, vM2) * objN);
          #ifdef DOUBLE_SIDED
            normal *= faceDirection;
          #endif
        }`);
    rtInject(sh);
  };
  m.customProgramCacheKey = () => 'tri' + key;
  tmCache.set(key, m);
  return m;
}
export { GLSL_NOISE };
