// Individual desks and a tea pantry on top of the official office floor.
// The GLB ships two long communal tables; we hide those and seat each bot at
// a private station (office-plan.js), with a nameplate and a clear aisle.
import * as THREE from 'three';
import { STATIONS, planFor, shortName } from '../data/office-plan.js';

const HIDE = ['table_1', 'table_2', 'poufs', 'laptops', 'mugs'];
const SEAT_Y = 0.42;
const DESK_Y = 0.73;
const FLOOR_RGB = [240, 235, 227];
// Covers baked shadows of the hidden communal tables and poufs. Edges are
// feathered in the texture so the plane does not read as a hard rectangle.
const PATCH = { x0: -7.25, x1: 2.65, z0: -4.65, z1: 3.45 };

const MATS = {};
const TEX = {};

function tex(name, make) {
  if (!TEX[name]) TEX[name] = make();
  return TEX[name];
}

function mat(name, color, roughness = 0.62, metalness = 0.04, extra = {}) {
  if (!MATS[name]) MATS[name] = new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...extra });
  return MATS[name];
}

function box(parent, m, w, h, d, x, y, z, ry = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

function cyl(parent, m, rTop, rBot, h, x, y, z, seg = 20, rx = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, 0, rz);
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
  const rnd = mulberry(s.n * 997 + 17);

  const oak = mat('oak', 0xC9A57C, 0.52, 0.02, { map: tex('wood', woodMap) });
  const dark = mat('desk_dark', 0x2A2724, 0.48, 0.08);
  const metal = mat('chair_metal', 0x3A3A3C, 0.35, 0.45);
  const laptop = mat('laptop_body', 0xC5C8CC, 0.28, 0.72);
  const bezel = mat('laptop_bezel', 0x1A1B1E, 0.4, 0.2);
  const potA = mat('pot', 0xF1EFEB, 0.58);
  const potB = mat('pot_clay', 0xC4A484, 0.7);
  const potC = mat('pot_sage', 0x8A9A86, 0.65);
  const leafA = mat('leaf', 0x3F7A48, 0.72);
  const leafB = mat('leaf_deep', 0x2E5A38, 0.74);
  const leafC = mat('leaf_lime', 0x5B8F4E, 0.7);
  const paper = mat('paper', 0xF4F0E6, 0.85);
  const paper2 = mat('paper_cream', 0xE8E0D0, 0.85);
  const paper3 = mat('paper_grey', 0xD8D4CC, 0.85);
  const note = mat('notebook', 0x3D5A4C, 0.7);
  const note2 = mat('notebook_navy', 0x3A4554, 0.7);
  const note3 = mat('notebook_rust', 0x8A5A44, 0.7);
  const pen = mat('pen_cup', 0xE4D9C8, 0.55);
  const ink = mat('pen_ink', 0x2C3A44, 0.4, 0.3);

  const fabrics = [
    mat('chair_fabric', 0xD5D0C7, 0.9, 0, { map: tex('fabric', fabricMap) }),
    mat('chair_fabric_b', 0xC9C3B8, 0.9, 0, { map: tex('fabric', fabricMap) }),
    mat('chair_fabric_c', 0xD2D5CE, 0.9, 0, { map: tex('fabric', fabricMap) }),
  ];
  const fabric = fabrics[(s.n - 1) % fabrics.length];

  // Desktop in front of the seat (local +Z is the facing direction, toward the window).
  box(g, oak, 1.46, 0.038, 0.74, 0, DESK_Y, 0.62);
  box(g, dark, 1.42, 0.014, 0.70, 0, DESK_Y - 0.026, 0.62);
  // Pedestal / drawer on the right, so the station reads as a private desk.
  box(g, oak, 0.38, 0.58, 0.64, 0.50, 0.29, 0.62);
  box(g, dark, 0.33, 0.012, 0.018, 0.50, 0.44, 0.305);
  box(g, dark, 0.33, 0.012, 0.018, 0.50, 0.30, 0.305);
  box(g, metal, 0.08, 0.01, 0.012, 0.50, 0.44, 0.295);
  box(g, metal, 0.08, 0.01, 0.012, 0.50, 0.30, 0.295);
  // Slim legs on the left
  for (const x of [-0.64, -0.22]) {
    box(g, dark, 0.038, 0.69, 0.038, x, 0.345, 0.34);
    box(g, dark, 0.038, 0.69, 0.038, x, 0.345, 0.88);
  }
  // Shallow cable tray under the top
  box(g, dark, 0.7, 0.03, 0.12, -0.2, DESK_Y - 0.05, 0.62);

  // Chair (blob sits at the origin). A little yaw and slide so seats are not squared up.
  const chair = new THREE.Group();
  chair.position.set((rnd() - 0.5) * 0.06, 0, (rnd() - 0.5) * 0.05);
  chair.rotation.y = (rnd() - 0.5) * 0.14;
  g.add(chair);
  cyl(chair, fabric, 0.23, 0.255, 0.065, 0, 0.40, 0.02, 18);
  box(chair, fabric, 0.38, 0.38, 0.048, 0, 0.63, -0.22, 0);
  const back = chair.children[chair.children.length - 1];
  back.rotation.x = -0.12;
  cyl(chair, metal, 0.025, 0.025, 0.36, 0, 0.20, 0.02, 8);
  for (const a of [0.15, 2.2, 4.25]) {
    const lx = Math.cos(a) * 0.16, lz = 0.02 + Math.sin(a) * 0.16;
    box(chair, metal, 0.28, 0.018, 0.03, lx, 0.03, lz, a);
  }

  // Laptop, screen named so building.js can light it when the bot is working.
  const lid = new THREE.Group();
  lid.position.set(-0.14 + (rnd() - 0.5) * 0.06, DESK_Y + 0.02, 0.60 + (rnd() - 0.5) * 0.04);
  lid.rotation.y = Math.PI;  // screen faces the seat
  box(lid, laptop, 0.32, 0.012, 0.22, 0, 0.006, 0);
  const screenG = new THREE.Group();
  screenG.position.set(0, 0.012, -0.11);
  screenG.rotation.x = -0.28 - rnd() * 0.18;
  box(screenG, laptop, 0.32, 0.21, 0.008, 0, 0.105, 0);
  box(screenG, bezel, 0.305, 0.195, 0.002, 0, 0.105, 0.005);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.18), new THREE.MeshStandardMaterial({
    name: 'night_screen', color: 0x14171B, emissive: 0x9FD0FF, emissiveIntensity: 0, roughness: 0.3,
  }));
  scr.name = `laptop_screen_${String(s.n).padStart(2, '0')}`;
  scr.position.set(0, 0.105, 0.007);
  screenG.add(scr);
  lid.add(screenG);
  g.add(lid);

  // Lived-in desktop: mug, plant, papers, sometimes a notebook and a pen cup.
  const mugColors = [0xF6F5F2, 0xE8D5C4, 0x7A8B7A, 0x6B6E76, 0xC97B63, 0xD8C4A8, 0x4A5A6A, 0xEDE6DA];
  const mugMat = mat(`mug_${s.n}`, mugColors[(s.n + 2) % mugColors.length], 0.38, 0.05);
  const mx = 0.24 + (rnd() - 0.5) * 0.08, mz = 0.38 + (rnd() - 0.5) * 0.08;
  cyl(g, mugMat, 0.035, 0.03, 0.08, mx, DESK_Y + 0.05, mz, 14);
  // A small handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 10, Math.PI), mugMat);
  handle.position.set(mx + 0.035, DESK_Y + 0.05, mz);
  handle.rotation.set(0, Math.PI / 2, 0);
  g.add(handle);

  const pots = [potA, potB, potC];
  const leaves = [leafA, leafB, leafC];
  const px = 0.46 + (rnd() - 0.5) * 0.06, pz = 0.78 + (rnd() - 0.5) * 0.06;
  const kind = Math.floor(rnd() * 3);
  const potM = pots[kind], leafM = leaves[(kind + s.n) % 3];
  if (kind === 0) {
    cyl(g, potM, 0.04, 0.035, 0.07, px, DESK_Y + 0.045, pz, 12);
    cyl(g, leafM, 0.055, 0.015, 0.08, px, DESK_Y + 0.12, pz, 8);
    cyl(g, leaves[(kind + 1) % 3], 0.04, 0.01, 0.06, px + 0.02, DESK_Y + 0.13, pz - 0.015, 7);
  } else if (kind === 1) {
    cyl(g, potM, 0.048, 0.042, 0.09, px, DESK_Y + 0.055, pz, 12);
    cyl(g, leafM, 0.08, 0.02, 0.14, px, DESK_Y + 0.16, pz, 8);
    cyl(g, leaves[(kind + 2) % 3], 0.05, 0.012, 0.09, px - 0.025, DESK_Y + 0.155, pz + 0.01, 7);
  } else {
    cyl(g, potM, 0.042, 0.038, 0.08, px, DESK_Y + 0.05, pz, 12);
    for (const [dx, dz, h, r] of [[0, 0, 0.16, 0.02], [0.02, 0.015, 0.12, 0.015], [-0.018, -0.01, 0.13, 0.016]]) {
      cyl(g, leafM, 0.01, r, h, px + dx, DESK_Y + 0.09 + h / 2, pz + dz, 6);
    }
  }

  const stacks = 1 + Math.floor(rnd() * 3);
  let py = DESK_Y + 0.01;
  const sx = -0.42 + (rnd() - 0.5) * 0.1, sz = 0.78 + (rnd() - 0.5) * 0.08;
  const papers = [paper, paper2, paper3];
  for (let i = 0; i < stacks; i++) {
    const t = 0.006 + rnd() * 0.01, w = 0.16 + rnd() * 0.05, d = 0.12 + rnd() * 0.04;
    box(g, papers[i % 3], w, t, d, sx + (rnd() - 0.5) * 0.02, py + t / 2, sz, (rnd() - 0.5) * 0.2);
    py += t;
  }
  if (rnd() < 0.7) {
    const nm = [note, note2, note3][s.n % 3];
    box(g, nm, 0.15, 0.012, 0.20, 0.08 + (rnd() - 0.5) * 0.1, DESK_Y + 0.016, 0.42 + (rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.25);
  }
  if (rnd() < 0.75) {
    const cx = 0.38 + (rnd() - 0.5) * 0.08, cz = 0.50 + (rnd() - 0.5) * 0.08;
    cyl(g, pen, 0.028, 0.026, 0.07, cx, DESK_Y + 0.045, cz, 10);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rnd();
      cyl(g, ink, 0.004, 0.004, 0.11, cx + Math.cos(a) * 0.01, DESK_Y + 0.09, cz + Math.sin(a) * 0.01, 6, 0.15 * (rnd() - 0.5), 0.15 * (rnd() - 0.5));
    }
  }

  // Nameplate stand at the front-left of the desk
  const plate = new THREE.Group();
  plate.name = 'nameplate';
  plate.position.set(-0.48, DESK_Y + 0.005, 0.35);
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

  // Soft contact shadows travel with the station, so empty desks leave no ghost shadow.
  g.add(contactShadow(1.15, 0.7, 0, 0.62, 0.22));
  g.add(contactShadow(0.42, 0.42, chair.position.x, chair.position.z, 0.16));

  return g;
}

function buildPantry() {
  const g = new THREE.Group();
  g.name = 'style_pantry';
  const oak = mat('oak', 0xC9A57C, 0.52, 0.02, { map: tex('wood', woodMap) });
  const white = mat('bar_white', 0xEBE9E4, 0.6);
  const dark = mat('desk_dark', 0x2A2724, 0.45, 0.12);
  const steel = mat('steel', 0x9AA0A6, 0.3, 0.55);
  const leaf = mat('leaf', 0x3F7A48, 0.7);
  const pot = mat('pot', 0xF1EFEB, 0.55);
  const tray = mat('tray', 0xD9D2C5, 0.55);
  const tinA = mat('tin_a', 0x8C6A4A, 0.5, 0.1);
  const tinB = mat('tin_b', 0x6A7A68, 0.5, 0.1);
  const tinC = mat('tin_c', 0xC4B49A, 0.55);
  const bottle = mat('bottle', 0x8A9AA0, 0.25, 0.2);
  const fruit = mat('fruit', 0xD27A4A, 0.55);
  const fruitG = mat('fruit_g', 0xC9B25A, 0.55);
  const mugA = mat('mug', 0xF6F5F2, 0.4);
  const mugB = mat('mug_b', 0xE8D5C4, 0.4);
  const mugC = mat('mug_c', 0x7A8B7A, 0.4);
  const mugD = mat('mug_d', 0xC97B63, 0.4);

  // Small service cart near the existing coffee bar (4.6, -5.1)
  const cartX = 6.15, cartZ = -5.05;
  box(g, white, 0.85, 0.04, 0.48, cartX, 1.00, cartZ);
  box(g, white, 0.85, 0.04, 0.48, cartX, 0.52, cartZ);
  box(g, white, 0.85, 0.03, 0.48, cartX, 0.14, cartZ);
  for (const x of [-0.38, 0.38]) for (const z of [-0.20, 0.20]) {
    box(g, dark, 0.03, 1.00, 0.03, cartX + x, 0.50, cartZ + z);
  }
  // Kettle
  cyl(g, steel, 0.07, 0.08, 0.16, cartX - 0.26, 1.10, cartZ + 0.04, 16);
  cyl(g, dark, 0.03, 0.03, 0.04, cartX - 0.26, 1.20, cartZ + 0.04, 8);
  // Tray of mixed mugs, slightly irregular
  box(g, tray, 0.28, 0.012, 0.20, cartX + 0.02, 1.026, cartZ + 0.04);
  cyl(g, mugA, 0.035, 0.03, 0.08, cartX - 0.04, 1.07, cartZ + 0.08, 14);
  cyl(g, mugB, 0.035, 0.03, 0.08, cartX + 0.08, 1.07, cartZ + 0.06, 14);
  cyl(g, mugC, 0.033, 0.028, 0.075, cartX + 0.05, 1.068, cartZ - 0.04, 14);
  cyl(g, mugD, 0.035, 0.03, 0.08, cartX + 0.16, 1.07, cartZ + 0.02, 14);
  // Canisters and a snack tin
  cyl(g, tinA, 0.045, 0.045, 0.12, cartX + 0.30, 1.08, cartZ - 0.10, 14);
  cyl(g, tinB, 0.04, 0.04, 0.10, cartX + 0.22, 1.07, cartZ - 0.12, 14);
  box(g, oak, 0.16, 0.07, 0.12, cartX + 0.32, 1.055, cartZ + 0.10);
  // Bottle and a small bowl of fruit
  cyl(g, bottle, 0.025, 0.028, 0.18, cartX - 0.08, 1.11, cartZ - 0.14, 12);
  cyl(g, dark, 0.012, 0.012, 0.04, cartX - 0.08, 1.22, cartZ - 0.14, 8);
  cyl(g, tray, 0.06, 0.05, 0.03, cartX - 0.32, 1.03, cartZ - 0.12, 12);
  cyl(g, fruit, 0.022, 0.022, 0.022, cartX - 0.33, 1.06, cartZ - 0.11, 8);
  cyl(g, fruitG, 0.02, 0.02, 0.02, cartX - 0.30, 1.055, cartZ - 0.14, 8);
  // Lower shelf: tins and a folded cloth
  box(g, tinC, 0.14, 0.08, 0.10, cartX - 0.18, 0.58, cartZ + 0.04);
  box(g, tinA, 0.12, 0.07, 0.10, cartX + 0.02, 0.575, cartZ - 0.06, 0.15);
  box(g, mugB, 0.16, 0.03, 0.12, cartX + 0.22, 0.545, cartZ + 0.08, -0.2);
  g.add(contactShadow(0.95, 0.55, cartX, cartZ, 0.2));

  // A little plant at the end of the bar run
  cyl(g, pot, 0.07, 0.06, 0.12, 3.85, 0.16, -4.55, 12);
  cyl(g, leaf, 0.14, 0.03, 0.28, 3.85, 0.42, -4.55, 10);
  g.add(contactShadow(0.28, 0.28, 3.85, -4.55, 0.14));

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
  const w = 1280, h = 1024;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${FLOOR_RGB.join(',')})`;
  g.fillRect(0, 0, w, h);
  // Stone joints aligned to the baked floor (1.6 m by 1.5 m).
  g.fillStyle = 'rgba(60,50,40,0.035)';
  const toX = (x) => ((x - PATCH.x0) / (PATCH.x1 - PATCH.x0)) * w;
  const toY = (z) => ((z - PATCH.z0) / (PATCH.z1 - PATCH.z0)) * h;
  for (let x = -8; x <= 8; x += 1.6) {
    if (x > PATCH.x0 && x < PATCH.x1) g.fillRect(Math.round(toX(x)), 0, 1, h);
  }
  for (let z = -6; z <= 6; z += 1.5) {
    if (z > PATCH.z0 && z < PATCH.z1) g.fillRect(0, Math.round(toY(z)), w, 1);
  }
  // Fine grain, same idea as the lounge patches.
  const img = g.getImageData(0, 0, w, h);
  const d = img.data, rnd = mulberry(3);
  for (let i = 0; i < d.length; i += 4) {
    const v = (rnd() - 0.5) * 4;
    d[i] += v; d[i + 1] += v; d[i + 2] += v;
  }
  // Feathered coverage over the two hidden tables and the pouf band between them.
  const soft = (v, a, b, feather) => {
    if (v >= a && v <= b) return 1;
    const da = a - v, db = v - b;
    if (da > 0 && da < feather) return 1 - da / feather;
    if (db > 0 && db < feather) return 1 - db / feather;
    return 0;
  };
  for (let y = 0; y < h; y++) {
    const z = PATCH.z0 + (y + 0.5) / h * (PATCH.z1 - PATCH.z0);
    for (let x = 0; x < w; x++) {
      const wx = PATCH.x0 + (x + 0.5) / w * (PATCH.x1 - PATCH.x0);
      const coverX = soft(wx, -6.95, 2.30, 0.85);
      const band = Math.max(
        soft(z, -3.55, -1.05, 0.75),
        soft(z, 0.65, 3.20, 0.75),
        soft(z, -1.05, 0.65, 0.7) * 0.88,
      );
      const a = Math.max(0, Math.min(1, coverX * band));
      d[(y * w + x) * 4 + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(PATCH.x1 - PATCH.x0, PATCH.z1 - PATCH.z0).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, name: 'style_patch_stations', transparent: true, depthWrite: false }),
  );
  mesh.name = 'style_patch_stations';
  mesh.position.set((PATCH.x0 + PATCH.x1) / 2, 0.003, (PATCH.z0 + PATCH.z1) / 2);
  mesh.userData.bakedName = 'style_patch_stations';
  mesh.renderOrder = -1;
  return mesh;
}

function contactShadow(w, d, x, z, a = 0.2) {
  const key = `shadow_${w.toFixed(2)}_${d.toFixed(2)}_${a}`;
  if (!MATS[key]) {
    MATS[key] = new THREE.MeshBasicMaterial({
      name: key, color: 0xffffff, map: tex('contact', contactMap),
      transparent: true, opacity: a, depthWrite: false,
    });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), MATS[key]);
  m.position.set(x, 0.0045, z);
  m.renderOrder = -1;
  return m;
}

function contactMap() {
  const s = 128, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s * 0.5);
  grd.addColorStop(0, 'rgba(30,24,18,1)');
  grd.addColorStop(0.45, 'rgba(30,24,18,0.45)');
  grd.addColorStop(1, 'rgba(30,24,18,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function woodMap() {
  const s = 512, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#C9A57C';
  g.fillRect(0, 0, s, s);
  const rnd = mulberry(42);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * s, w = 2 + rnd() * 16;
    const dark = rnd() < 0.5;
    g.fillStyle = dark ? `rgba(90,55,25,${0.04 + rnd() * 0.07})` : `rgba(255,230,190,${0.04 + rnd() * 0.06})`;
    g.beginPath();
    g.ellipse(x, s / 2, w, s * (0.7 + rnd() * 0.4), (rnd() - 0.5) * 0.08, 0, Math.PI * 2);
    g.fill();
  }
  const img = g.getImageData(0, 0, s, s), d = img.data;
  for (let y = 0, i = 0; y < s; y++) {
    for (let x = 0; x < s; x++, i += 4) {
      const v = (rnd() - 0.5) * 10 + Math.sin(x * 0.2 + Math.sin(y * 0.03) * 4) * 3;
      d[i] += v; d[i + 1] += v * 0.9; d[i + 2] += v * 0.7;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(2, 1);
  return t;
}

function fabricMap() {
  const s = 128, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#E8E4DC';
  g.fillRect(0, 0, s, s);
  const img = g.getImageData(0, 0, s, s), d = img.data, rnd = mulberry(9);
  for (let y = 0, i = 0; y < s; y++) {
    for (let x = 0; x < s; x++, i += 4) {
      const weave = ((x & 1) ? 6 : -3) + ((y & 1) ? -3 : 5);
      const v = weave + (rnd() - 0.5) * 8;
      d[i] += v; d[i + 1] += v; d[i + 2] += v;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 4;
  return t;
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
