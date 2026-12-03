// Soft Japanese-Nordic illustrated daylight & atmosphere engine.
// Smoothly interpolates Morning (晨光), Day (午后), Golden Hour (落日), and Night Lanterns (夜灯),
// drives soft PCF directional shadows, warm hemisphere bounce, fairy/lantern practicals, swaying trees,
// koi swimming, and drifting sunlit dust motes / warm twilight fireflies.
import * as THREE from 'three';
import { getPalette } from './palette.js';

export const MOODS = {
  morning: {
    label: '晨光',
    dark: false,
    skyTop: '#EDEBE3', skyBot: '#E2E4D9',
    sunColor: '#FFF3DC', sunI: 2.35, sunPos: [-16, 19, -12],
    hemiSky: '#F6FAFF', hemiGnd: '#D5C5AE', hemiI: 1.05,
    fillColor: '#E8EFF5', fillI: 0.38,
    exposure: 1.04, lampK: 0.12, moteColor: '#FFF7DF', moteAlpha: 0.35,
  },
  day: {
    label: '午后',
    dark: false,
    skyTop: '#F4EFE6', skyBot: '#E5DCCD',
    sunColor: '#FFEAD0', sunI: 2.55, sunPos: [-12, 22, -16],
    hemiSky: '#FFF9EE', hemiGnd: '#D3BEA3', hemiI: 1.02,
    fillColor: '#E5ECF4', fillI: 0.36,
    exposure: 1.04, lampK: 0.14, moteColor: '#FFF5D6', moteAlpha: 0.38,
  },
  golden: {
    label: '落日',
    dark: false,
    skyTop: '#F0D8C4', skyBot: '#DFC3B5',
    sunColor: '#FFB578', sunI: 2.65, sunPos: [-22, 11, -10],
    hemiSky: '#F6CFAF', hemiGnd: '#A7846D', hemiI: 0.88,
    fillColor: '#D4BFD6', fillI: 0.34,
    exposure: 1.02, lampK: 0.72, moteColor: '#FFDCA0', moteAlpha: 0.55,
  },
  night: {
    label: '夜灯',
    dark: true,
    skyTop: '#242A3D', skyBot: '#191D2C',
    sunColor: '#98B4E8', sunI: 0.42, sunPos: [-14, 18, -12],
    hemiSky: '#4B5778', hemiGnd: '#2B2420', hemiI: 0.52,
    fillColor: '#5B688A', fillI: 0.22,
    exposure: 0.98, lampK: 1.45, moteColor: '#FFD678', moteAlpha: 0.85,
  },
};

export function moodForHour(h) {
  if (h >= 6 && h < 10.5) return 'morning';
  if (h >= 10.5 && h < 16.5) return 'day';
  if (h >= 16.5 && h < 19.5) return 'golden';
  return 'night';
}

export function createAtmosphere({ scene, renderer, container, estate }) {
  const P = getPalette();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const sun = new THREE.DirectionalLight(0xFFEAD0, 2.5);
  sun.position.set(-12, 22, -16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 65;
  const sSpan = 16.5;
  sun.shadow.camera.left = -sSpan;
  sun.shadow.camera.right = sSpan;
  sun.shadow.camera.top = sSpan;
  sun.shadow.camera.bottom = -sSpan;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.032;
  sun.shadow.radius = 2.8;
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0xFFF9EE, 0xD3BEA3, 1.0);
  scene.add(hemi);

  const fill = new THREE.DirectionalLight(0xE5ECF4, 0.36);
  fill.position.set(16, 12, 18);
  scene.add(fill);

  // Subtle floating dust motes (by day) / warm glowing fireflies (at dusk & night)
  const moteCount = 46;
  const motePos = new Float32Array(moteCount * 3);
  const moteBase = [];
  for (let i = 0; i < moteCount; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + (i % 7 - 3) * 0.14) * 18;
    const z = (Math.cos(i * 78.233) * 0.5 + (Math.floor(i / 7) - 3) * 0.14) * 14;
    const y = 0.8 + ((i * 0.618) % 1) * 3.1;
    moteBase.push([x, y, z, i * 0.9]);
    motePos[i * 3] = x;
    motePos[i * 3 + 1] = y;
    motePos[i * 3 + 2] = z;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xFFF5D6,
    size: 0.11,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    sizeAttenuation: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  let mode = 'auto'; // 'auto' | 'morning' | 'day' | 'golden' | 'night'
  let activeKey = moodForHour(new Date().getHours() + new Date().getMinutes() / 60);
  const cSun = new THREE.Color(MOODS[activeKey].sunColor);
  const cHemiSky = new THREE.Color(MOODS[activeKey].hemiSky);
  const cHemiGnd = new THREE.Color(MOODS[activeKey].hemiGnd);
  const cFill = new THREE.Color(MOODS[activeKey].fillColor);
  const cMote = new THREE.Color(MOODS[activeKey].moteColor);
  const pSun = new THREE.Vector3(...MOODS[activeKey].sunPos);
  let curLampK = MOODS[activeKey].lampK;
  let curExposure = MOODS[activeKey].exposure;
  let curMoteA = MOODS[activeKey].moteAlpha;

  const tColor = new THREE.Color();
  const tVec = new THREE.Vector3();

  function applyBackdrop(key) {
    const m = MOODS[key];
    document.documentElement.dataset.theme = m.dark ? 'dark' : 'light';
    document.documentElement.dataset.mood = key;
    container.style.background = `radial-gradient(ellipse 85% 80% at 50% 42%, ${m.skyTop} 0%, ${m.skyBot} 100%)`;
  }
  applyBackdrop(activeKey);

  function setMode(nextMode) {
    mode = nextMode || 'auto';
    const nextKey = mode === 'auto'
      ? moodForHour(new Date().getHours() + new Date().getMinutes() / 60)
      : (MOODS[mode] ? mode : 'day');
    if (nextKey !== activeKey) {
      activeKey = nextKey;
      applyBackdrop(activeKey);
    }
    return { mode, mood: activeKey, dark: MOODS[activeKey].dark };
  }

  function update(dt, t) {
    if (mode === 'auto') {
      const k = moodForHour(new Date().getHours() + new Date().getMinutes() / 60);
      if (k !== activeKey) { activeKey = k; applyBackdrop(activeKey); }
    }
    const target = MOODS[activeKey];
    const k = 1 - Math.exp(-dt * 3.2);

    cSun.lerp(tColor.set(target.sunColor), k);
    sun.color.copy(cSun);
    sun.intensity += (target.sunI - sun.intensity) * k;
    pSun.lerp(tVec.set(...target.sunPos), k);
    sun.position.copy(pSun);

    cHemiSky.lerp(tColor.set(target.hemiSky), k);
    cHemiGnd.lerp(tColor.set(target.hemiGnd), k);
    hemi.color.copy(cHemiSky);
    hemi.groundColor.copy(cHemiGnd);
    hemi.intensity += (target.hemiI - hemi.intensity) * k;

    cFill.lerp(tColor.set(target.fillColor), k);
    fill.color.copy(cFill);
    fill.intensity += (target.fillI - fill.intensity) * k;

    curExposure += (target.exposure - curExposure) * k;
    renderer.toneMappingExposure = curExposure;

    curLampK += (target.lampK - curLampK) * k;
    P.lampWarm.emissiveIntensity = 0.25 + curLampK * 1.45;
    P.fairyGlow.emissiveIntensity = 0.20 + curLampK * 1.85;
    P.lanternGlow.emissiveIntensity = 0.18 + curLampK * 1.65;
    P.bankerGreen.emissiveIntensity = 0.16 + curLampK * 0.55;
    for (const nl of estate.nightLights) {
      nl.light.intensity = nl.base * curLampK;
    }

    // Gentle breeze sway on maple & olive tree canopies
    for (const s of estate.swayNodes) {
      s.obj.rotation.z = Math.sin(t * 0.85 + s.phase) * s.amp;
      s.obj.rotation.x = Math.cos(t * 0.65 + s.phase) * s.amp * 0.7;
    }

    // Gentle swimming koi inside the garden lily pond
    for (const koi of estate.koiList) {
      const a = t * koi.speed + koi.phase;
      const nx = Math.cos(a) * koi.rx;
      const nz = Math.sin(a * 1.0) * koi.rz;
      const dx = -Math.sin(a) * koi.rx;
      const dz = Math.cos(a) * koi.rz;
      koi.obj.position.x = nx;
      koi.obj.position.z = nz;
      koi.obj.rotation.y = Math.atan2(dx, dz);
    }

    // Drifting sunlight dust motes / glowing twilight fireflies
    cMote.lerp(tColor.set(target.moteColor), k);
    moteMat.color.copy(cMote);
    curMoteA += (target.moteAlpha - curMoteA) * k;
    moteMat.opacity = curMoteA * (0.85 + 0.15 * Math.sin(t * 1.6));
    moteMat.size = activeKey === 'night' ? 4.2 : 2.8;
    const arr = moteGeo.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      const [bx, by, bz, ph] = moteBase[i];
      arr[i * 3] = bx + Math.sin(t * 0.35 + ph) * 0.45;
      arr[i * 3 + 1] = by + Math.sin(t * 0.6 + ph * 1.3) * 0.25;
      arr[i * 3 + 2] = bz + Math.cos(t * 0.32 + ph) * 0.45;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  return { setMode, update, get state() { return { mode, mood: activeKey, dark: MOODS[activeKey].dark }; } };
}
