// Main 3D Scene Orchestrator for Grok Bot Courtyard & Glass Conservatory Atelier.
// Isometric Orthographic camera on damped springs, wing focus glides, drag pan, Shift/right-drag gentle orbit,
// wheel/pinch zoom, hover/click bot picking, daylight mood switching, and wallpaper/zen framing.
import * as THREE from 'three';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildEstate } from './estate.js';
import { createAtmosphere } from './atmosphere.js';
import { AtelierActor, assignAllSpots } from './actors.js';
import { Spring, clamp } from './spring.js';

const BASE_AZ = Math.PI / 4;          // classic warm 45-deg isometric angle
const BASE_EL = Math.atan(0.68);      // slightly warmer, intimate ~34 deg elevation
const CAM_DIST = 68;
const VIEW_SPAN = { w: 29.5, h: 19.5 };
const ZOOM_MIN = 0.72, ZOOM_MAX = 2.65;

let renderer, labels, scene, camera, container, callbacks;
let estate, atmosphere;
const actors = new Map();
const pickables = new Set();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const clock = new THREE.Clock();

const cam = {
  x: new Spring(-0.15, 0.42),
  y: new Spring(0.75, 0.42),
  z: new Spring(0.35, 0.42),
  zoom: new Spring(Math.log(0.93), 0.38),      // ln(zoom)
  azOff: new Spring(0, 0.42),                  // gentle horizontal angle tweak
};

let hoveredId = null;
let pointerDirty = false;
let drag = null;
let nowSec = 0;
let lastState = null;
let lastView = { activeWing: 'all', selectedBot: null, zen: false, wallpaper: false };

export function initScene(el, cbs = {}) {
  container = el;
  callbacks = cbs;

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'at-canvas';
  container.append(renderer.domElement);

  labels = new CSS2DRenderer();
  labels.domElement.className = 'at-labels';
  container.append(labels.domElement);

  scene = new THREE.Scene();
  estate = buildEstate();
  scene.add(estate.root);
  atmosphere = createAtmosphere({ scene, renderer, container, estate });

  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 220);
  updateCameraPosition();

  bindPointer();
  new ResizeObserver(resize).observe(container);
  resize();

  // Gentle opening camera arrival
  cam.zoom.snap(Math.log(0.84));
  focusWing('all');

  renderer.setAnimationLoop(frame);
  window.atelier = { scene, camera, cam, estate, atmosphere, actors, focusWing, focusBot, setMood, zoom, resetView };
}

export function renderScene(state, view) {
  lastState = state;
  lastView = { ...lastView, ...view };
  if (!estate || !state) return;

  const { spots, activeScreens } = assignAllSpots(state, estate, nowSec);
  const bots = state.bots || {};
  const liveIds = new Set(Object.keys(bots));

  for (const [id, actor] of actors) {
    if (!liveIds.has(id)) { actor.dispose(); actors.delete(id); }
  }
  for (const bot of Object.values(bots)) {
    let actor = actors.get(bot.id);
    if (!actor) {
      actor = new AtelierActor(bot, { parent: estate.root, pickables });
      actors.set(bot.id, actor);
    }
    actor.update(bot, spots.get(bot.id), {
      selectedId: lastView.selectedBot,
      wallpaper: !!(lastView.wallpaper || lastView.zen),
    });
  }

  // Update glowing desk laptop screens for actively working bots
  for (const [key, mat] of estate.screenMats) {
    const active = activeScreens.has(key);
    mat.userData.targetGlow = active ? 1 : 0;
  }
}

export function focusWing(wingKey = 'all') {
  const w = estate?.wings[wingKey] || estate?.wings.all;
  if (!w) return;
  const zenBoost = (lastView.zen || lastView.wallpaper) ? 1.15 : 1.0;
  cam.x.to(w.target.x);
  cam.y.to(w.target.y);
  cam.z.to(w.target.z);
  cam.zoom.to(Math.log(w.zoom * zenBoost));
}

export function focusBot(id) {
  const a = actors.get(id);
  if (!a) return;
  cam.x.to(a.root.position.x);
  cam.y.to(a.root.position.y + 0.45);
  cam.z.to(a.root.position.z);
  cam.zoom.to(Math.log(1.88));
}

export function zoom(dir) {
  if (dir === 'reset') { resetView(); return; }
  const cur = Math.exp(cam.zoom.target);
  const next = clamp(cur * (dir === 'in' ? 1.28 : 1 / 1.28), ZOOM_MIN, ZOOM_MAX);
  cam.zoom.to(Math.log(next));
}

export function rotateStep(deltaRad) {
  cam.azOff.to(clamp(cam.azOff.target + deltaRad, -0.78, 0.78));
}

export function resetView() {
  cam.azOff.to(0);
  focusWing(lastView.activeWing || 'all');
}

export function setMood(mode) {
  return atmosphere ? atmosphere.setMode(mode) : { mode: 'auto', mood: 'day', dark: false };
}

export function getMoodState() {
  return atmosphere ? atmosphere.state : { mode: 'auto', mood: 'day', dark: false };
}

function resize() {
  if (!renderer || !container) return;
  const w = container.clientWidth || 1, h = container.clientHeight || 1;
  renderer.setSize(w, h, false);
  labels.setSize(w, h);
  const aspect = w / h;
  const spanH = Math.max(VIEW_SPAN.h, VIEW_SPAN.w / Math.max(0.65, aspect));
  const spanW = spanH * aspect;
  camera.left = -spanW / 2;
  camera.right = spanW / 2;
  camera.top = spanH / 2;
  camera.bottom = -spanH / 2;
  camera.updateProjectionMatrix();
}

function updateCameraPosition() {
  const az = BASE_AZ + cam.azOff.x;
  const cosE = Math.cos(BASE_EL), sinE = Math.sin(BASE_EL);
  const dx = Math.cos(az) * cosE;
  const dz = Math.sin(az) * cosE;
  camera.position.set(cam.x.x + dx * CAM_DIST, cam.y.x + sinE * CAM_DIST, cam.z.x + dz * CAM_DIST);
  camera.lookAt(cam.x.x, cam.y.x, cam.z.x);
}

function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  nowSec += dt;

  // Periodic idle wander re-check every ~2.5s
  if (lastState && Math.floor(nowSec / 2.5) !== Math.floor((nowSec - dt) / 2.5)) {
    renderScene(lastState, lastView);
  }

  cam.x.target = clamp(cam.x.target, -10.5, 10.5);
  cam.z.target = clamp(cam.z.target, -8.5, 8.5);
  cam.zoom.target = clamp(cam.zoom.target, Math.log(ZOOM_MIN), Math.log(ZOOM_MAX));
  cam.x.step(dt); cam.y.step(dt); cam.z.step(dt); cam.zoom.step(dt); cam.azOff.step(dt);

  const z = clamp(Math.exp(cam.zoom.x), ZOOM_MIN * 0.9, ZOOM_MAX * 1.1);
  if (Math.abs(z - camera.zoom) > 1e-4) { camera.zoom = z; camera.updateProjectionMatrix(); }
  updateCameraPosition();

  atmosphere.update(dt, nowSec);

  const nightBoost = atmosphere.state.dark ? 0.95 : 0.35;
  const lerpK = 1 - Math.exp(-dt * 4);
  for (const mat of estate.screenMats.values()) {
    const tgt = (mat.userData.targetGlow || 0) * nightBoost + 0.04;
    mat.emissiveIntensity += (tgt - mat.emissiveIntensity) * lerpK;
  }

  for (const a of actors.values()) a.tick(dt, nowSec);

  if (pointerDirty && !drag?.moved) {
    pointerDirty = false;
    pickHover();
  }

  renderer.render(scene, camera);
  labels.render(scene, camera);
}

// =========================================================================
// Pointer Picking, Panning, Subtle Orbit & Zoom
// =========================================================================

function setPointer(e) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
}

function hitActor() {
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...pickables], false);
  return hits.length ? hits[0].object.userData.actorId : null;
}

function pickHover() {
  const id = hitActor();
  if (id === hoveredId) return;
  if (hoveredId) actors.get(hoveredId)?.setHovered(false);
  hoveredId = id;
  if (hoveredId) actors.get(hoveredId)?.setHovered(true);
  renderer.domElement.style.cursor = hoveredId ? 'pointer' : (drag ? 'grabbing' : 'grab');
  callbacks.onHoverBot?.(hoveredId);
}

function bindPointer() {
  const dom = renderer.domElement;
  dom.style.cursor = 'grab';
  dom.addEventListener('contextmenu', (e) => e.preventDefault());

  dom.addEventListener('pointerdown', (e) => {
    if (lastView.wallpaper) return;
    setPointer(e);
    const orbit = e.button === 2 || e.shiftKey;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, orbit, moved: false };
    dom.setPointerCapture(e.pointerId);
    dom.style.cursor = 'grabbing';
  });

  dom.addEventListener('pointermove', (e) => {
    setPointer(e);
    if (!drag || drag.id !== e.pointerId) { pointerDirty = true; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.orbit) {
      cam.azOff.to(clamp(cam.azOff.target - dx * 0.0045, -0.78, 0.78));
    } else {
      const spanW = (camera.right - camera.left) / camera.zoom;
      const worldPerPx = spanW / Math.max(1, container.clientWidth);
      const az = BASE_AZ + cam.azOff.x;
      // Right screen axis = (-sin(az), cos(az)), Forward ground axis = (-cos(az), -sin(az))
      const rx = -Math.sin(az), rz = Math.cos(az);
      const fx = -Math.cos(az), fz = -Math.sin(az);
      const scaleY = worldPerPx / Math.sin(BASE_EL);
      cam.x.to(cam.x.target - dx * worldPerPx * rx + dy * scaleY * fx * 0.62);
      cam.z.to(cam.z.target - dx * worldPerPx * rz + dy * scaleY * fz * 0.62);
    }
  });

  const endDrag = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const wasClick = !drag.moved && e.button === 0;
    drag = null;
    dom.style.cursor = hoveredId ? 'pointer' : 'grab';
    if (wasClick) {
      setPointer(e);
      const id = hitActor();
      callbacks.onSelectBot?.(id || null);
    }
  };
  dom.addEventListener('pointerup', endDrag);
  dom.addEventListener('pointercancel', endDrag);

  dom.addEventListener('wheel', (e) => {
    if (lastView.wallpaper) return;
    e.preventDefault();
    const cur = Math.exp(cam.zoom.target);
    const factor = Math.exp(-e.deltaY * 0.0011);
    cam.zoom.to(Math.log(clamp(cur * factor, ZOOM_MIN, ZOOM_MAX)));
  }, { passive: false });
}
