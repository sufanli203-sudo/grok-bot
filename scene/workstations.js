// Individual desks and a tea pantry on top of the official office floor.
// The GLB ships two long communal tables; we hide those and seat each bot at
// a private station (office-plan.js), with a nameplate and a clear aisle.
import * as THREE from 'three';
import { STATIONS, planFor, shortName } from '../data/office-plan.js';

const HIDE = ['table_1', 'table_2', 'poufs', 'laptops', 'mugs'];
const SEAT_Y = 0.42;
const DESK_Y = 0.73;
const FLOOR_RGB = [240, 235, 227];
const PATCH = { x0: -7.35, x1: 2.55, z0: -5.35, z1: 3.35 };

const MATS = {};
function mat(name, color, roughness = 0.62, metalness = 0.04) {
  if (!MATS[name]) MATS[name] = new THREE.MeshStandardMaterial({ name, color, roughness, metalness });
  return MATS[name];
}

function box(parent, m, w, h, d, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

function cyl(parent, m, rTop, rBot, h, x, y, z, seg = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), m);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** Hide the communal tables and install eight private stations plus a pantry. Mutates spots.desks. */
export function installWorkstations(open, spots) {
  if (!open || open.userData.workstations) return;
  open.userData.workstations = true;

  for (const n of HIDE) {
    const o = open.getObjectByName(n);
    if (o) o.visible = false;
  }
  open.traverse((o) => {
    if (/^(laptop_screen|screen)_\d\d$/.test(o.name)) {
      o.name = 'legacy_' + o.name;
      o.visible = false;
    }
  });

  open.add(floorPatch());
  const wrap = new THREE.Group();
  wrap.name = 'style_stations';
  STATIONS.forEach((s) => wrap.add(buildStation(s)));
  open.add(wrap);
  open.add(buildPantry());

  const desks = spots.desks || (spots.desks = []);
  STATIONS.forEach((s, i) => {
    desks[i] = { pos: new THREE.Vector3(s.x, SEAT_Y, s.z), yaw: s.yaw, station: true };
  });
}

/** Show only the occupied stations on a cloned open floor and paint their nameplates. */
export function applyStations(obj, bots) {
  if (!obj) return;
  const byDesk = new Map();
  for (const b of bots || []) {
    const n = Number(b.desk);
    if (n >= 1 && n <= STATIONS.length) byDesk.set(n, b);
  }
  for (const s of STATIONS) {
    const g = obj.getObjectByName(`station_${String(s.n).padStart(2, '0')}`);
    if (!g) continue;
    const bot = byDesk.get(s.n) || null;
    g.visible = !!bot;
    if (bot) paintNameplate(g, bot);
    const lamp = g.getObjectByName('director_lamp');
    if (lamp) lamp.visible = !!(bot && planFor(bot.name)?.director);
  }
}

function buildStation(s) {
  const g = new THREE.Group();
  g.name = `station_${String(s.n).padStart(2, '0')}`;
  g.visible = false;
  g.position.set(s.x, 0, s.z);
  g.rotation.y = s.yaw;

  const oak = mat('oak', 0xC9A57C, 0.55);
  const dark = mat('desk_dark', 0x2A2724, 0.45, 0.12);
  const fabric = mat('chair_fabric', 0xD8D3CB, 0.9);
  const metal = mat('chair_metal', 0x3A3A3C, 0.35, 0.35);
  const laptop = mat('laptop_body', 0xC5C8CC, 0.32, 0.7);
  const pot = mat('pot', 0xF1EFEB, 0.55);
  const leaf = mat('leaf', 0x3F7A48, 0.7);
  const mug = mat('mug', 0xF6F5F2, 0.4);

  // Desktop in front of the seat (local +Z is the facing direction).
  box(g, oak, 1.42, 0.04, 0.72, 0, DESK_Y, 0.62);
  box(g, dark, 1.38, 0.015, 0.68, 0, DESK_Y - 0.028, 0.62);
  // Pedestal / drawer on the right, so the station reads as a private desk.
  box(g, oak, 0.36, 0.58, 0.62, 0.48, 0.29, 0.62);
  box(g, dark, 0.32, 0.012, 0.02, 0.48, 0.42, 0.30);
  box(g, dark, 0.32, 0.012, 0.02, 0.48, 0.28, 0.30);
  // Slim legs on the left
  for (const x of [-0.62, -0.22]) {
    box(g, dark, 0.04, 0.69, 0.04, x, 0.345, 0.36);
    box(g, dark, 0.04, 0.69, 0.04, x, 0.345, 0.86);
  }

  // Chair (blob sits at the origin)
  cyl(g, fabric, 0.23, 0.25, 0.07, 0, 0.40, 0.02, 18);
  box(g, fabric, 0.38, 0.36, 0.05, 0, 0.62, -0.22);
  cyl(g, metal, 0.025, 0.025, 0.36, 0, 0.20, 0.02, 8);
  for (const a of [0, 2.1, 4.2]) {
    box(g, metal, 0.28, 0.02, 0.03, Math.cos(a) * 0.16, 0.03, 0.02 + Math.sin(a) * 0.16);
  }

  // Laptop, screen named so building.js can light it when the bot is working.
  const lid = new THREE.Group();
  lid.position.set(-0.16, DESK_Y + 0.02, 0.62);
  lid.rotation.y = Math.PI;  // screen faces the seat
  box(lid, laptop, 0.32, 0.012, 0.22, 0, 0.006, 0);
  const screenG = new THREE.Group();
  screenG.position.set(0, 0.012, -0.11);
  screenG.rotation.x = -0.38;
  box(screenG, laptop, 0.32, 0.21, 0.008, 0, 0.105, 0);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.18), new THREE.MeshStandardMaterial({
    name: 'night_screen', color: 0x14171B, emissive: 0x9FD0FF, emissiveIntensity: 0, roughness: 0.3,
  }));
  scr.name = `laptop_screen_${String(s.n).padStart(2, '0')}`;
  scr.position.set(0, 0.105, 0.005);
  screenG.add(scr);
  lid.add(screenG);
  g.add(lid);

  // Mug and a small plant
  cyl(g, mug, 0.035, 0.03, 0.08, 0.28, DESK_Y + 0.05, 0.42, 14);
  cyl(g, pot, 0.045, 0.04, 0.08, 0.46, DESK_Y + 0.05, 0.80, 12);
  cyl(g, leaf, 0.07, 0.02, 0.12, 0.46, DESK_Y + 0.14, 0.80, 8);

  // Nameplate stand at the front-left of the desk
  const plate = new THREE.Group();
  plate.name = 'nameplate';
  plate.position.set(-0.46, DESK_Y + 0.005, 0.36);
  box(plate, dark, 0.22, 0.01, 0.05, 0, 0.005, 0);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.09), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  card.name = 'nameplate_card';
  card.position.set(0, 0.055, 0);
  card.rotation.x = -0.18;
  plate.add(card);
  g.add(plate);

  // Director's desk lamp (toggled on when this seat is Ora's)
  const lamp = new THREE.Group();
  lamp.name = 'director_lamp';
  lamp.visible = false;
  lamp.position.set(0.22, DESK_Y, 0.82);
  cyl(lamp, dark, 0.04, 0.05, 0.02, 0, 0.01, 0, 12);
  cyl(lamp, dark, 0.01, 0.01, 0.28, 0, 0.16, 0, 8);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.08, 16, 1, true), mat('lamp_shade', 0xE8E0D4, 0.5));
  shade.position.set(0, 0.30, 0);
  shade.rotation.x = 0.25;
  lamp.add(shade);
  g.add(lamp);

  return g;
}

function buildPantry() {
  const g = new THREE.Group();
  g.name = 'style_pantry';
  const oak = mat('oak', 0xC9A57C, 0.55);
  const white = mat('bar_white', 0xEBE9E4, 0.6);
  const dark = mat('desk_dark', 0x2A2724, 0.45, 0.12);
  const steel = mat('steel', 0x9AA0A6, 0.3, 0.55);
  const mug = mat('mug', 0xF6F5F2, 0.4);
  const leaf = mat('leaf', 0x3F7A48, 0.7);
  const pot = mat('pot', 0xF1EFEB, 0.55);

  // Small service cart near the existing coffee bar (4.6, -5.1)
  const cartX = 6.15, cartZ = -5.05;
  box(g, white, 0.85, 0.04, 0.48, cartX, 1.00, cartZ);
  box(g, white, 0.85, 0.04, 0.48, cartX, 0.52, cartZ);
  for (const x of [-0.38, 0.38]) for (const z of [-0.20, 0.20]) {
    box(g, dark, 0.03, 1.00, 0.03, cartX + x, 0.50, cartZ + z);
  }
  // Kettle
  cyl(g, steel, 0.07, 0.08, 0.16, cartX - 0.22, 1.10, cartZ, 16);
  cyl(g, dark, 0.03, 0.03, 0.04, cartX - 0.22, 1.20, cartZ, 8);
  // Mugs
  cyl(g, mug, 0.035, 0.03, 0.08, cartX + 0.08, 1.06, cartZ + 0.08, 14);
  cyl(g, mug, 0.035, 0.03, 0.08, cartX + 0.18, 1.06, cartZ + 0.04, 14);
  cyl(g, mug, 0.035, 0.03, 0.08, cartX + 0.12, 1.06, cartZ - 0.10, 14);
  // Snack tin
  box(g, oak, 0.16, 0.07, 0.12, cartX + 0.28, 1.055, cartZ - 0.06);

  // A little plant at the end of the bar run
  cyl(g, pot, 0.07, 0.06, 0.12, 3.85, 0.16, -4.55, 12);
  cyl(g, leaf, 0.14, 0.03, 0.28, 3.85, 0.42, -4.55, 10);

  // Freestanding sign in the aisle: 茶水间
  const sign = new THREE.Group();
  sign.position.set(5.55, 0, -3.55);
  cyl(g, dark, 0.03, 0.05, 0.04, 5.55, 0.02, -3.55, 10);
  box(sign, dark, 0.03, 1.05, 0.03, 0, 0.52, 0);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), new THREE.MeshBasicMaterial({ map: signTexture('茶水间'), transparent: true }));
  board.position.set(0, 1.08, 0.02);
  sign.add(board);
  const boardB = board.clone();
  boardB.rotation.y = Math.PI;
  boardB.position.z = -0.02;
  sign.add(boardB);
  g.add(sign);

  return g;
}

function signTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 112;
  const g = c.getContext('2d');
  g.fillStyle = '#F7F4EE';
  g.fillRect(0, 0, 256, 112);
  g.strokeStyle = '#C9A57C';
  g.lineWidth = 6;
  g.strokeRect(8, 8, 240, 96);
  g.fillStyle = '#2A2724';
  g.font = '700 48px "Noto Sans SC", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 58);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function paintNameplate(station, bot) {
  const card = station.getObjectByName('nameplate_card');
  if (!card || !card.material) return;
  const plan = planFor(bot.name) || {};
  const title = `${shortName(bot.name)}\n${plan.role || ''}`.trim();
  if (card.userData.title === title) return;
  card.userData.title = title;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFCF7';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#1D1D1F';
  g.font = '700 42px "Noto Sans SC", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(shortName(bot.name), 128, 48);
  g.fillStyle = '#6E6E73';
  g.font = '500 26px "Noto Sans SC", sans-serif';
  g.fillText(plan.role || '', 128, 92);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  const prev = card.material.map;
  card.material = new THREE.MeshBasicMaterial({ map: t });
  if (prev) prev.dispose();
}

function floorPatch() {
  const w = 1024, h = 768;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${FLOOR_RGB.join(',')})`;
  g.fillRect(0, 0, w, h);
  const toX = (x) => ((x - PATCH.x0) / (PATCH.x1 - PATCH.x0)) * w;
  const toY = (z) => ((z - PATCH.z0) / (PATCH.z1 - PATCH.z0)) * h;
  const blob = (x, z, rx, rz, a = 0.16) => {
    const px = toX(x), py = toY(z);
    const rad = Math.max(toX(x + rx) - px, toY(z + rz) - py);
    const grd = g.createRadialGradient(px, py, 2, px, py, rad);
    grd.addColorStop(0, `rgba(40,32,24,${a})`);
    grd.addColorStop(1, 'rgba(40,32,24,0)');
    g.fillStyle = grd;
    g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  };
  for (const s of STATIONS) {
    blob(s.x, s.z - 0.62, 0.85, 0.5, 0.18);
    blob(s.x, s.z, 0.28, 0.28, 0.14);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(PATCH.x1 - PATCH.x0, PATCH.z1 - PATCH.z0).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, name: 'style_patch_stations' }),
  );
  mesh.name = 'style_patch_stations';
  mesh.position.set((PATCH.x0 + PATCH.x1) / 2, 0.003, (PATCH.z0 + PATCH.z1) / 2);
  mesh.userData.bakedName = 'style_patch_stations';
  return mesh;
}
