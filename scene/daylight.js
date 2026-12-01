// Time of day (CONTRACT v2.2) with cinematic architectural lighting balance:
// directional sun with soft PCF shadows, restrained sky/timber hemisphere bounce so shadows carry
// genuine depth, warm practical pendant pools + lounge/director practicals, and continuous mood blending.
import * as THREE from 'three';
import { smoothstep, lerp, clamp } from './spring.js';
import { createSunPatch } from './sunpatch.js';

const rgb = (hex) => { const c = new THREE.Color(hex); c.convertLinearToSRGB(); return [c.r, c.g, c.b]; };

// Sculptural architectural lighting presets: stronger key-to-fill ratio, warmer sun, richer cool-slate shadows,
// and practical warm interior lamps that softly enrich the room even during golden afternoon and dusk.
const P = (o) => o;
const DAY = P({
  night: 0, golden: 0, bake: 0, lamps: 0.24, windows: 0.04,
  sunI: 3.1, sunC: rgb('#FFEAD0'),
  hemiI: 0.62, hemiSky: rgb('#D9E5F5'), hemiGnd: rgb('#8E7A66'),
  fillI: 0.24, fillC: rgb('#D4E2FA'), envI: 0.58, exposure: 1.0,
  shadow: 0.42, tint: [1.06, 1.04, 1.02], floorSun: 0.82, floorSunC: rgb('#FFF1DC'),
  glassC: rgb('#BDD4E6'), glassA: 0.24, glassE: 0.08,
});
const MORNING = P({
  night: 0, golden: 0.25, bake: 0, lamps: 0.28, windows: 0.08,
  sunI: 3.25, sunC: rgb('#FFE3C2'),
  hemiI: 0.58, hemiSky: rgb('#CFE0FA'), hemiGnd: rgb('#897B6E'),
  fillI: 0.26, fillC: rgb('#CFE0FF'), envI: 0.56, exposure: 1.02,
  shadow: 0.44, tint: [1.14, 1.12, 1.14], floorSun: 0.86, floorSunC: rgb('#FFE6C4'),
  glassC: rgb('#9CC4EA'), glassA: 0.36, glassE: 0.18,
});
const GOLDEN = P({
  night: 0, golden: 1, bake: 0, lamps: 0.68, windows: 0.24,
  sunI: 3.55, sunC: rgb('#FF9F50'),
  hemiI: 0.50, hemiSky: rgb('#F2C299'), hemiGnd: rgb('#7D5840'),
  fillI: 0.22, fillC: rgb('#B5C6E8'), envI: 0.48, exposure: 1.01,
  shadow: 0.48, tint: [1.35, 0.96, 0.68], floorSun: 1.05, floorSunC: rgb('#FFC878'),
  glassC: rgb('#F5B462'), glassA: 0.48, glassE: 0.45,
});
const DAWN = P({
  night: 0.48, golden: 0.2, bake: 0.3, lamps: 0.82, windows: 0.45,
  sunI: 0.75, sunC: rgb('#FFBFA0'),
  hemiI: 0.52, hemiSky: rgb('#9EB0DC'), hemiGnd: rgb('#5E5766'),
  fillI: 0.20, fillC: rgb('#A4B4E4'), envI: 0.34, exposure: 1.0,
  shadow: 0.38, tint: [0.95, 0.96, 1.06], floorSun: 0.15, floorSunC: rgb('#FFE4C4'),
  glassC: rgb('#6E88C2'), glassA: 0.52, glassE: 0.35,
});
const DUSK = P({
  night: 0.68, golden: 0.45, bake: 0.38, lamps: 1.0, windows: 0.72,
  sunI: 0.55, sunC: rgb('#FF8562'),
  hemiI: 0.44, hemiSky: rgb('#786D90'), hemiGnd: rgb('#3B2F34'),
  fillI: 0.18, fillC: rgb('#7B84BA'), envI: 0.30, exposure: 0.99,
  shadow: 0.42, tint: [0.92, 0.78, 0.68], floorSun: 0.08, floorSunC: rgb('#FFC97A'),
  glassC: rgb('#3D497C'), glassA: 0.66, glassE: 0.40,
});
const NIGHT = P({
  night: 1, golden: 0, bake: 0.62, lamps: 1.25, windows: 1.0,
  sunI: 0.32, sunC: rgb('#8BA8F5'),
  hemiI: 0.32, hemiSky: rgb('#565B72'), hemiGnd: rgb('#2A221C'),
  fillI: 0.14, fillC: rgb('#6C769B'), envI: 0.24, exposure: 0.98,
  shadow: 0.46, tint: [0.74, 0.65, 0.54], floorSun: 0, floorSunC: rgb('#FFEBD2'),
  glassC: rgb('#18244A'), glassA: 0.78, glassE: 0.35,
});

function mixParams(a, b, t) {
  const out = {};
  for (const k in a) {
    out[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : lerp(a[k], b[k], t);
  }
  return out;
}

const RAD = Math.PI / 180;
const REF = { lat: 42.7, dec: 10, noon: 760 };
const PLACES = {
  'Europe/Sofia': [42.7, 23.3], 'Europe/Kiev': [50.45, 30.5], 'Europe/Kyiv': [50.45, 30.5], 'Europe/Moscow': [55.75, 37.6],
  'Europe/Warsaw': [52.2, 21], 'Europe/Berlin': [52.5, 13.4], 'Europe/Paris': [48.85, 2.35], 'Europe/London': [51.5, -0.1],
  'Europe/Madrid': [40.4, -3.7], 'Europe/Rome': [41.9, 12.5], 'Europe/Istanbul': [41, 29], 'Asia/Dubai': [25.2, 55.3],
  'Asia/Kolkata': [28.6, 77.2], 'Asia/Singapore': [1.35, 103.8], 'Asia/Shanghai': [31.57, 120.3], 'Asia/Tokyo': [35.7, 139.7], 'Australia/Sydney': [-33.9, 151.2],
  'America/New_York': [40.7, -74], 'America/Chicago': [41.9, -87.6], 'America/Denver': [39.7, -105], 'America/Los_Angeles': [34.05, -118.25],
  'America/Sao_Paulo': [-23.55, -46.6],
};
function wherePlace(params) {
  if (params.has('lat') && params.has('lon')) return [Number(params.get('lat')), Number(params.get('lon'))];
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return PLACES[zone] || [45, -new Date().getTimezoneOffset() / 4];
}

function horizon(H, dec, lat) {
  const phi = lat * RAD;
  const el = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  return [el / RAD, az / RAD];
}

export function sunPosition(ms, lat, lon) {
  const d = ms / 864e5 - 10957.5;
  const M = RAD * (357.5291 + 0.98560028 * d);
  const L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M) + 102.9372) + Math.PI;
  const e = RAD * 23.4397;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
  return horizon(RAD * (280.16 + 360.9856235 * d + lon) - ra, dec, lat);
}
function refPosition(minutes) {
  return horizon(RAD * (minutes - REF.noon) / 4, REF.dec * RAD, REF.lat);
}

export function lightAt(el, azSouth) {
  const e = smoothstep(-40, 40, azSouth);
  let p = mixParams(mixParams(MORNING, GOLDEN, e), DAY, smoothstep(4, 30, el));
  p = mixParams(mixParams(DAWN, DUSK, e), p, smoothstep(-1.5, 3, el));
  p = mixParams(NIGHT, p, smoothstep(-9, -1, el));
  const moon = 1 - smoothstep(-6, 2, el);
  // Keep sun elevation angled (16..38 deg by day) so window mullions cast dramatic architectural light bands across the floor
  const dayEl = clamp(el, 12, 38);
  p.sunEl = lerp(dayEl, 42, moon);
  p.sunAz = lerp(clamp(268 - 0.32 * azSouth, 234, 304), 250, moon);
  return p;
}

export function phaseAt(el, azSouth) {
  const evening = azSouth > 0;
  return el < -5 ? 'night' : el < 2 ? (evening ? 'dusk' : 'dawn') : el < 15 ? (evening ? 'golden' : 'dawn') : 'day';
}

function parseClock(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  return clamp(Number(m[1]), 0, 24) * 60 + clamp(Number(m[2]), 0, 59);
}

const PLAN_MS = 20000;
const SCAN_MS = 2000;
const LAMP_COUNT = 6;
const LAMP_COLOR = 0xffbc72;
const LAMP_INTENSITY = 20;
const LAMP_POOL = 4.2;
const LAMP_ANGLE = 0.86;
const LAMP_PENUMBRA = 0.82;
const ROOM = { x: 8.5, z: 6.5, y0: -0.05, y1: 3.1 };
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isLit = (m) => m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial || m.isMeshPhysicalMaterial;
const NO_SHADOW = /^(slab|glass|contact_)/;
const TABLE = /^table_\d+$/;

export function createDaylight({ scene, renderer }) {
  const params = new URLSearchParams(location.search);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(COARSE ? 1024 : 2048);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 2.6;

  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  const fill = new THREE.DirectionalLight(0xffffff, 0.28);
  fill.position.set(8, 6, 9);
  scene.add(sun, sun.target, hemi, fill);

  // Desk pendant spotlights
  const lamps = [];
  for (let i = 0; i < LAMP_COUNT; i++) {
    const l = new THREE.SpotLight(LAMP_COLOR, 0, 12, LAMP_ANGLE, LAMP_PENUMBRA, 1.8);
    l.castShadow = false;
    l.position.set(0, -99, 0);
    scene.add(l, l.target);
    lamps.push(l);
  }

  // Warm interior architectural practicals: lounge/pantry glow + desk/reading accent glow
  const loungeGlow = new THREE.PointLight(0xffbe76, 0, 9.5, 1.7);
  const studyGlow = new THREE.PointLight(0xffc37d, 0, 8.5, 1.8);
  const pantryGlow = new THREE.PointLight(0xffd096, 0, 6.5, 1.8);
  scene.add(loungeGlow, studyGlow, pantryGlow);

  const lampLight = new THREE.Color();
  let tables = [];

  const patch = createSunPatch(sun);
  const tracked = new Map();
  const baked = new Set();
  const glass = new Set();
  const uNight = { value: 0 };
  const state = { night: 0, golden: 0, lampsK: 0, windowsK: 0, phase: 'day', minutes: 720, el: 45, az: 0, params: null };
  let override = null;
  const real = params.get('real') === '1';
  let building = null;
  let cur = null;
  let target = null;
  let lampSource = null;
  let lastHtml = -1e9;
  let lastPlan = -1e9;
  let lastScan = -1e9;

  const dir = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const tmp = new THREE.Color();

  const urlTime = params.get('time');
  if (urlTime && urlTime !== 'auto') override = parseClock(urlTime);

  function setTime(value) {
    override = value && value !== 'auto' ? parseClock(value) : null;
    lastPlan = lastHtml = -1e9;
  }

  function plan() {
    const d = new Date();
    if (override !== null && !real) [state.el, state.az] = refPosition(override);
    else {
      if (override !== null) d.setHours(Math.floor(override / 60), override % 60, 0, 0);
      const [lat, lon] = wherePlace(params);
      [state.el, state.az] = sunPosition(d.getTime(), lat, lon);
    }
    state.minutes = override !== null ? override : d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
    target = lightAt(state.el, state.az);
    state.phase = phaseAt(state.el, state.az);
  }

  function scan() {
    baked.clear();
    glass.clear();
    building.group.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (m.userData.nightPatched) { baked.add(m); patch.relight(m); }
        if (m.name === 'glass_pane') glass.add(m);
      }
    });
    const inst = building.activeOpen();
    inst?.root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData.noShadow || NO_SHADOW.test(o.name) || NO_SHADOW.test(o.parent?.name || '')) {
        o.castShadow = false;
        o.receiveShadow = false;
        return;
      }
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const litOpaque = mats.every((m) => isLit(m) && !m.transparent);
      if (o.userData.floorSurface) {
        o.castShadow = false;
        o.receiveShadow = litOpaque;
      } else {
        o.castShadow = litOpaque;
        o.receiveShadow = litOpaque;
      }
    });
    tables = [];
    if (inst) {
      inst.root.updateMatrixWorld(true);
      for (const o of inst.obj.children) {
        if (!TABLE.test(o.name) || !o.visible) continue;
        const b = new THREE.Box3().setFromObject(o);
        tables.push({ x0: b.min.x, z0: b.min.z, x1: b.max.x, z1: b.max.z, y: b.max.y - inst.root.position.y });
      }
    }
  }

  function fitShadow() {
    const root = building?.activeOpen()?.root;
    if (root) root.getWorldPosition(centre); else centre.set(0, 0, 0);
    const y = centre.y;
    centre.y += (ROOM.y0 + ROOM.y1) / 2;
    sun.target.position.copy(centre);
    sun.position.copy(centre).addScaledVector(dir, 30);
    const cam = sun.shadow.camera;
    cam.position.copy(sun.position);
    cam.lookAt(centre);
    cam.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      corner.set(centre.x + (i & 1 ? ROOM.x : -ROOM.x), y + (i & 2 ? ROOM.y1 : ROOM.y0), centre.z + (i & 4 ? ROOM.z : -ROOM.z));
      corner.applyMatrix4(cam.matrixWorldInverse);
      x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x);
      y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y);
      z0 = Math.min(z0, corner.z); z1 = Math.max(z1, corner.z);
    }
    cam.left = x0 - 0.15; cam.right = x1 + 0.15; cam.bottom = y0 - 0.15; cam.top = y1 + 0.15;
    cam.near = Math.max(0.1, -z1 - 0.5); cam.far = -z0 + 0.5;
    cam.updateProjectionMatrix();
  }

  function apply(p) {
    sun.color.setRGB(...p.sunC, THREE.SRGBColorSpace);
    sun.intensity = p.sunI;
    const el = THREE.MathUtils.degToRad(p.sunEl), az = THREE.MathUtils.degToRad(p.sunAz);
    dir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    fitShadow();
    hemi.color.setRGB(...p.hemiSky, THREE.SRGBColorSpace);
    hemi.groundColor.setRGB(...p.hemiGnd, THREE.SRGBColorSpace);
    hemi.intensity = p.hemiI;
    fill.color.setRGB(...p.fillC, THREE.SRGBColorSpace);
    fill.intensity = p.fillI;
    scene.environmentIntensity = p.envI;
    renderer.toneMappingExposure = p.exposure;
    uNight.value = p.bake;
    state.night = p.night;
    state.golden = p.golden;
    state.lampsK = p.lamps;
    state.windowsK = p.windows;
    for (const [mat, kind] of tracked) {
      if (kind === 'lamp') mat.emissiveIntensity = 0.25 + p.lamps * 2.2;
      else if (kind === 'windows') mat.emissiveIntensity = p.windows * 1.7;
    }
    for (const mat of baked) mat.color.setRGB(...p.tint);
    tmp.setRGB(...p.glassC, THREE.SRGBColorSpace);
    for (const mat of glass) { mat.color.copy(tmp); mat.emissive.copy(tmp).multiplyScalar(p.glassE); mat.opacity = p.glassA; }
    patch.update(dir, p.floorSunC, p.floorSun, 1 - p.bake);
  }

  function updateLamps() {
    const src = lampSource ? lampSource() : null;
    const k = src ? src.k * state.lampsK : 0;
    for (let i = 0; i < LAMP_COUNT; i++) {
      const l = lamps[i];
      const pos = src && src.positions[i];
      if (pos) {
        l.position.copy(pos);
        l.target.position.set(pos.x, pos.y - 3, pos.z);
        l.intensity = LAMP_INTENSITY * k;
      } else {
        l.intensity = 0;
      }
    }
    const y = building?.activeOpen()?.root.position.y ?? 0;
    const activeAlpha = src ? src.k : 0;
    // Architectural practical warmth: lounge floor lamp, Ora's director lamp / study area, and pantry bar
    const warmK = activeAlpha * (0.28 + state.lampsK * 1.65);
    loungeGlow.position.set(6.4, y + 1.55, 1.85);
    loungeGlow.intensity = 2.8 * warmK;
    studyGlow.position.set(-3.35, y + 1.38, -3.75);
    studyGlow.intensity = 2.4 * warmK;
    pantryGlow.position.set(5.65, y + 1.95, -4.85);
    pantryGlow.intensity = 2.2 * warmK;

    lampLight.set(LAMP_COLOR).multiplyScalar(LAMP_POOL * k);
    patch.lamps(k > 0.001 ? src.positions : null, lampLight, LAMP_ANGLE, LAMP_PENUMBRA, tables.map((t) => ({ ...t, y: t.y + y })));
  }

  function update(dt, nowMs) {
    if (nowMs - lastPlan > PLAN_MS) { lastPlan = nowMs; plan(); }
    if (building && nowMs - lastScan > SCAN_MS) { lastScan = nowMs; scan(); }
    if (!cur) cur = target;
    else {
      const k = 1 - Math.exp(-dt / 0.45);
      cur = mixParams(cur, target, k);
    }
    state.params = cur;
    apply(cur);
    updateLamps();

    if (nowMs - lastHtml > 1000) {
      lastHtml = nowMs;
      const root = document.documentElement;
      if (root.dataset.daylight !== state.phase) root.dataset.daylight = state.phase;
      root.style.setProperty('--night', cur.night.toFixed(3));
    }
  }

  const api = {
    uNight, state, update, setTime,
    track(mat, kind) { tracked.set(mat, kind); },
    untrack(mat) { tracked.delete(mat); },
    setLampSource(fn) { lampSource = fn; },
    setBuilding(b) { building = b; lastScan = -1e9; },
    get shadowOpacity() { return cur ? cur.shadow : 0.4; },
    get night() { return state.night; },
    get golden() { return state.golden; },
  };
  window.bothq = Object.assign(window.bothq || {}, { setTime, daylight: state });
  return api;
}
