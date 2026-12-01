// Private architectural workstations and boutique stocked tea pantry on top of floor_open.
// Preserves all STATIONS positions (yaw = Math.PI, local +Z facing window, lid.rotation.y = Math.PI),
// laptop_screen_01..08 naming, nameplate updates, Ora's director_lamp toggle, and occupied-only visibility.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STATIONS, planFor, shortName } from '../data/office-plan.js';
import { getMaterials, makeContactShadow, buildBotanicalPlant, mulberry } from './materials.js';

const HIDE = ['table_1', 'table_2', 'poufs', 'laptops', 'mugs'];
const SEAT_Y = 0.42;
const DESK_Y = 0.73;

function addMesh(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz, 'YXZ');
  parent.add(m);
  return m;
}

function rbox(parent, mat, w, h, d, x, y, z, r = 0.012, ry = 0) {
  const rad = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  return addMesh(parent, new RoundedBoxGeometry(w, h, d, 2, rad), mat, x, y, z, 0, ry, 0);
}

function box(parent, mat, w, h, d, x, y, z, ry = 0) {
  return addMesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, ry, 0);
}

function cyl(parent, mat, rTop, rBot, h, x, y, z, seg = 16, rx = 0, rz = 0) {
  return addMesh(parent, new THREE.CylinderGeometry(rTop, rBot, h, seg), mat, x, y, z, rx, 0, rz);
}

/** Hide communal tables and install eight bespoke private stations plus the tea pantry. Mutates spots.desks. */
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
  const M = getMaterials();
  const g = new THREE.Group();
  g.name = `station_${String(s.n).padStart(2, '0')}`;
  g.visible = false;
  g.position.set(s.x, 0, s.z);
  g.rotation.y = s.yaw;
  const rnd = mulberry(s.n * 997 + 17);

  // Alternate subtle oak / smoked-oak / walnut desktop tones so desks feel handcrafted, not cloned
  const deskWood = s.n === 2 ? M.walnut : (s.n % 2 === 0 ? M.smokedOak : M.oak);
  const blotterMats = [M.leatherDark, M.woolDark, M.leather, M.oliveCabinet];
  const blotterMat = blotterMats[(s.n - 1) % blotterMats.length];
  const chairFabrics = [M.boucle, M.linen, M.sageFab, M.clayFab];
  const chairFab = chairFabrics[(s.n - 1) % chairFabrics.length];

  // ---- Architectural Private Desk (local +Z faces window) ----
  // Chamfered solid wood desktop
  rbox(g, deskWood, 1.50, 0.040, 0.76, 0, DESK_Y, 0.62, 0.011);
  // Dark recessed under-frame apron
  box(g, M.obsidian, 1.40, 0.022, 0.66, 0, DESK_Y - 0.028, 0.62);

  // Leather desk blotter mat centered under laptop & hands
  rbox(g, blotterMat, 0.72, 0.006, 0.36, -0.10, DESK_Y + 0.022, 0.56, 0.003);

  // Right-hand architectural drawer pedestal with fluted reveals & brass pulls
  rbox(g, deskWood, 0.39, 0.60, 0.66, 0.51, 0.31, 0.62, 0.010);
  box(g, M.obsidian, 0.35, 0.04, 0.60, 0.51, 0.02, 0.62);
  for (const dy of [0.46, 0.28]) {
    box(g, M.obsidian, 0.35, 0.008, 0.012, 0.51, dy, 0.292);
    box(g, M.brass, 0.10, 0.012, 0.016, 0.51, dy + 0.045, 0.286);
  }

  // Left-side architectural trestle A-frame legs with brushed brass leveling feet
  for (const lz of [0.34, 0.88]) {
    cyl(g, M.obsidian, 0.019, 0.015, 0.69, -0.65, 0.355, lz, 10, 0, 0.06);
    cyl(g, M.brass, 0.017, 0.017, 0.032, -0.67, 0.016, lz, 10);
  }
  // Crossbar tie rod & concealed cable channel
  box(g, M.obsidian, 0.026, 0.026, 0.54, -0.65, 0.18, 0.61);
  box(g, M.obsidian, 0.74, 0.036, 0.11, -0.20, DESK_Y - 0.055, 0.76);

  // ---- Sculpted Ergonomic Task Chair (blob sits at local origin) ----
  const chair = new THREE.Group();
  chair.position.set((rnd() - 0.5) * 0.05, 0, (rnd() - 0.5) * 0.04);
  chair.rotation.y = (rnd() - 0.5) * 0.14;
  g.add(chair);

  // Contoured cushioned seat pan + wood outer shell
  rbox(chair, M.walnut, 0.46, 0.026, 0.44, 0, 0.365, 0.02, 0.012);
  rbox(chair, chairFab, 0.45, 0.068, 0.43, 0, 0.405, 0.02, 0.028);
  // Gently curved mid-back shell with timber backplate
  const backGrp = new THREE.Group();
  backGrp.position.set(0, 0.64, -0.20);
  backGrp.rotation.x = -0.14;
  rbox(backGrp, M.walnut, 0.44, 0.36, 0.024, 0, 0, -0.018, 0.012);
  rbox(backGrp, chairFab, 0.42, 0.34, 0.046, 0, 0, 0.012, 0.022);
  chair.add(backGrp);
  // Curved aluminum armrests
  for (const sx of [-1, 1]) {
    box(chair, M.charcoal, 0.022, 0.18, 0.022, sx * 0.23, 0.47, -0.02);
    rbox(chair, M.obsidian, 0.044, 0.022, 0.24, sx * 0.23, 0.56, 0.01, 0.008);
  }
  // Gas-lift column & 5-star caster base
  cyl(chair, M.charcoal, 0.024, 0.028, 0.31, 0, 0.21, 0.02, 10);
  cyl(chair, M.obsidian, 0.045, 0.048, 0.045, 0, 0.065, 0.02, 12);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.25;
    const arm = box(chair, M.charcoal, 0.24, 0.02, 0.026, Math.cos(a) * 0.12, 0.055, 0.02 + Math.sin(a) * 0.12, -a);
    arm.rotation.z = -0.08;
    cyl(chair, M.obsidian, 0.022, 0.022, 0.022, Math.cos(a) * 0.22, 0.022, 0.02 + Math.sin(a) * 0.22, 8);
  }

  // ---- Sleek Unibody Aluminum Laptop (screen faces seat: lid.rotation.y = Math.PI) ----
  const lid = new THREE.Group();
  lid.position.set(-0.12 + (rnd() - 0.5) * 0.05, DESK_Y + 0.024, 0.58 + (rnd() - 0.5) * 0.03);
  lid.rotation.y = Math.PI;
  rbox(lid, M.aluminum, 0.33, 0.012, 0.23, 0, 0.006, 0, 0.004);
  // Dark recessed keyboard well & trackpad
  box(lid, M.obsidian, 0.27, 0.003, 0.105, 0, 0.0125, -0.025);
  box(lid, M.steel, 0.095, 0.002, 0.058, 0, 0.0125, 0.065);

  const screenG = new THREE.Group();
  screenG.position.set(0, 0.012, -0.112);
  screenG.rotation.x = -0.26 - rnd() * 0.16;
  rbox(screenG, M.aluminum, 0.33, 0.215, 0.008, 0, 0.108, 0, 0.003);
  box(screenG, M.obsidian, 0.312, 0.200, 0.002, 0, 0.108, 0.0048);
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.294, 0.184),
    new THREE.MeshStandardMaterial({
      name: 'night_screen',
      color: 0x161B22,
      emissive: 0xB8D9FF,
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.05,
    }),
  );
  scr.name = `laptop_screen_${String(s.n).padStart(2, '0')}`;
  scr.position.set(0, 0.108, 0.0068);
  screenG.add(scr);
  lid.add(screenG);
  g.add(lid);

  // ---- Lived-in Tactile Desktop Props ----
  // Glazed stoneware mug with saucer/coaster and dark coffee inside
  const mugMats = [M.ceramicCream, M.ceramicClay, M.ceramicSage, M.ceramicDark];
  const mugMat = mugMats[(s.n + 1) % mugMats.length];
  const mx = 0.27 + (rnd() - 0.5) * 0.06, mz = 0.42 + (rnd() - 0.5) * 0.06;
  cyl(g, M.walnut, 0.048, 0.048, 0.006, mx, DESK_Y + 0.023, mz, 14);
  cyl(g, mugMat, 0.034, 0.029, 0.082, mx, DESK_Y + 0.065, mz, 16);
  cyl(g, M.obsidian, 0.029, 0.029, 0.004, mx, DESK_Y + 0.098, mz, 12); // coffee inside
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 12, Math.PI), mugMat);
  handle.position.set(mx + 0.032, DESK_Y + 0.066, mz);
  handle.rotation.set(0, Math.PI / 2, 0);
  g.add(handle);

  // Real sculpted botanical desk plant (replaces ugly cones!)
  const px = 0.52 + (rnd() - 0.5) * 0.06, pz = 0.80 + (rnd() - 0.5) * 0.05;
  buildBotanicalPlant(g, { x: px, y: DESK_Y + 0.02, z: pz, scale: 0.88 + rnd() * 0.2, seed: s.n * 19, kind: 'desk', shadow: false });

  // Stacked archival folders & papers on back-left
  const papers = [M.paperWarm, M.paperCream, M.paperSlate];
  const stacks = 2 + Math.floor(rnd() * 3);
  let py = DESK_Y + 0.020;
  const sx = -0.45 + (rnd() - 0.5) * 0.08, sz = 0.78 + (rnd() - 0.5) * 0.06;
  for (let i = 0; i < stacks; i++) {
    const t = 0.007 + rnd() * 0.009, w = 0.17 + rnd() * 0.05, d = 0.13 + rnd() * 0.04;
    box(g, papers[i % 3], w, t, d, sx + (rnd() - 0.5) * 0.02, py + t / 2, sz, (rnd() - 0.5) * 0.18);
    py += t;
  }

  // Linen-bound notebook + brass pen resting casually
  if (rnd() < 0.82) {
    const coverMat = [M.oliveCabinet, M.leather, M.ceramicDark][s.n % 3];
    const nx = 0.14 + (rnd() - 0.5) * 0.07, nz = 0.44 + (rnd() - 0.5) * 0.06, nry = (rnd() - 0.5) * 0.28;
    rbox(g, coverMat, 0.155, 0.015, 0.21, nx, DESK_Y + 0.028, nz, 0.004, nry);
    cyl(g, M.brass, 0.004, 0.004, 0.14, nx + 0.02, DESK_Y + 0.039, nz, 6, Math.PI / 2, nry + 0.35);
  }

  // Ceramic pen tumbler with pens
  if (rnd() < 0.78) {
    const cx = 0.42 + (rnd() - 0.5) * 0.06, cz = 0.56 + (rnd() - 0.5) * 0.06;
    cyl(g, M.ceramicCream, 0.030, 0.027, 0.078, cx, DESK_Y + 0.059, cz, 14);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rnd();
      cyl(g, i === 0 ? M.brass : M.obsidian, 0.0038, 0.0038, 0.125, cx + Math.cos(a) * 0.01, DESK_Y + 0.10, cz + Math.sin(a) * 0.01, 6, 0.16 * (rnd() - 0.5), 0.16 * (rnd() - 0.5));
    }
  }

  // ---- Refined Machined Walnut & Brass Nameplate Stand ----
  const plate = new THREE.Group();
  plate.name = 'nameplate';
  plate.position.set(-0.50, DESK_Y + 0.02, 0.35);
  rbox(plate, M.walnut, 0.23, 0.018, 0.058, 0, 0.009, 0, 0.004);
  box(plate, M.brass, 0.215, 0.005, 0.012, 0, 0.020, 0);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.205, 0.092), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  card.name = 'nameplate_card';
  card.position.set(0, 0.064, 0.002);
  card.rotation.x = -0.18;
  plate.add(card);
  g.add(plate);

  // ---- Executive Brass & Fluted-Glass Director Lamp (toggled on for Ora) ----
  const lamp = new THREE.Group();
  lamp.name = 'director_lamp';
  lamp.visible = false;
  lamp.position.set(0.24, DESK_Y + 0.02, 0.80);
  cyl(lamp, M.travertine, 0.062, 0.068, 0.026, 0, 0.013, 0, 20);
  cyl(lamp, M.brass, 0.052, 0.052, 0.008, 0, 0.029, 0, 18);
  cyl(lamp, M.brass, 0.010, 0.011, 0.31, 0, 0.185, 0, 10);
  // Curved brass gooseneck cap
  cyl(lamp, M.brass, 0.018, 0.014, 0.04, 0, 0.345, -0.02, 12, 0.35);
  // Domed architectural brass & glowing warm diffuser shade
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.105, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), M.brass);
  dome.position.set(0, 0.31, -0.045);
  dome.rotation.x = -0.18;
  lamp.add(dome);
  const diffuser = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), M.lampBulbWarm);
  diffuser.position.set(0, 0.28, -0.04);
  diffuser.userData.noShadow = true;
  lamp.add(diffuser);
  g.add(lamp);

  // Grounded soft contact shadows travel with the station
  g.add(makeContactShadow(1.65, 0.92, 0, 0.62, 0.25));
  g.add(makeContactShadow(0.56, 0.56, chair.position.x, chair.position.z, 0.18));

  return g;
}

// Boutique hospitality tea pantry & rolling service credenza near the coffee bar
function buildPantry() {
  const M = getMaterials();
  const g = new THREE.Group();
  g.name = 'style_pantry';

  const cartX = 6.20, cartZ = -5.12;
  // Architectural fluted-oak & honed-travertine tea bar credenza with brushed brass frame
  rbox(g, M.walnut, 0.92, 0.04, 0.50, cartX, 0.54, cartZ, 0.008);
  rbox(g, M.walnut, 0.92, 0.032, 0.50, cartX, 0.15, cartZ, 0.008);
  rbox(g, M.travertine, 0.96, 0.042, 0.54, cartX, 1.00, cartZ, 0.010);
  for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) {
    cyl(g, M.brass, 0.015, 0.015, 1.00, cartX + x, 0.50, cartZ + z, 10);
  }

  // Gooseneck brushed-steel pour-over kettle with walnut handle
  cyl(g, M.obsidian, 0.062, 0.076, 0.145, cartX - 0.28, 1.095, cartZ + 0.05, 18);
  cyl(g, M.walnut, 0.018, 0.018, 0.022, cartX - 0.28, 1.18, cartZ + 0.05, 10);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.012, 0.12, 8), M.obsidian);
  spout.position.set(cartX - 0.36, 1.11, cartZ + 0.05);
  spout.rotation.z = 0.62;
  g.add(spout);

  // Walnut tea service tray with artisan ceramic teapot & varied stoneware cups
  rbox(g, M.walnut, 0.34, 0.016, 0.24, cartX + 0.02, 1.030, cartZ + 0.04, 0.004);
  cyl(g, M.ceramicDark, 0.048, 0.054, 0.082, cartX - 0.06, 1.078, cartZ + 0.05, 16);
  cyl(g, M.brass, 0.014, 0.014, 0.018, cartX - 0.06, 1.128, cartZ + 0.05, 10);
  cyl(g, M.ceramicCream, 0.030, 0.026, 0.065, cartX + 0.06, 1.070, cartZ + 0.08, 14);
  cyl(g, M.ceramicSage, 0.030, 0.026, 0.065, cartX + 0.13, 1.070, cartZ + 0.02, 14);
  cyl(g, M.ceramicClay, 0.028, 0.024, 0.060, cartX + 0.05, 1.068, cartZ - 0.03, 14);

  // Apothecary tea canisters (brass lids) & walnut biscuit/pastry box
  cyl(g, M.ceramicClay, 0.046, 0.046, 0.13, cartX + 0.32, 1.088, cartZ - 0.11, 16);
  cyl(g, M.brass, 0.048, 0.048, 0.014, cartX + 0.32, 1.158, cartZ - 0.11, 16);
  cyl(g, M.ceramicSage, 0.042, 0.042, 0.11, cartX + 0.22, 1.078, cartZ - 0.13, 16);
  cyl(g, M.brass, 0.044, 0.044, 0.014, cartX + 0.22, 1.138, cartZ - 0.13, 16);
  rbox(g, M.oak, 0.18, 0.075, 0.13, cartX + 0.33, 1.060, cartZ + 0.10, 0.008);

  // Glass water carafe & stoneware fruit bowl with warm citrus
  cyl(g, M.glassClear, 0.032, 0.038, 0.19, cartX - 0.10, 1.12, cartZ - 0.14, 14);
  cyl(g, M.walnut, 0.018, 0.018, 0.026, cartX - 0.10, 1.225, cartZ - 0.14, 10);
  cyl(g, M.ceramicCream, 0.078, 0.052, 0.042, cartX - 0.32, 1.044, cartZ - 0.13, 16);
  const citrusA = new THREE.MeshStandardMaterial({ color: 0xCF783E, roughness: 0.52 });
  const citrusB = new THREE.MeshStandardMaterial({ color: 0xCFA846, roughness: 0.52 });
  addMesh(g, new THREE.SphereGeometry(0.026, 10, 8), citrusA, cartX - 0.34, 1.075, cartZ - 0.12);
  addMesh(g, new THREE.SphereGeometry(0.024, 10, 8), citrusB, cartX - 0.30, 1.072, cartZ - 0.15);
  addMesh(g, new THREE.SphereGeometry(0.023, 10, 8), citrusA, cartX - 0.31, 1.088, cartZ - 0.11);

  // Lower shelf: ceramic bowls, tea tins, and neatly folded Belgian linen towels
  rbox(g, M.ceramicCream, 0.16, 0.08, 0.12, cartX - 0.22, 0.60, cartZ + 0.04, 0.008);
  rbox(g, M.ceramicSage, 0.14, 0.075, 0.11, cartX + 0.02, 0.598, cartZ - 0.05, 0.008, 0.14);
  rbox(g, M.linen, 0.20, 0.038, 0.15, cartX + 0.25, 0.578, cartZ + 0.06, 0.012, -0.15);
  rbox(g, M.boucle, 0.18, 0.034, 0.14, cartX + 0.25, 0.614, cartZ + 0.06, 0.012, -0.05);

  g.add(makeContactShadow(1.12, 0.68, cartX, cartZ, 0.24));

  // Lush botanical plant framing the start of the bar run
  buildBotanicalPlant(g, { x: 3.82, z: -4.60, scale: 0.92, seed: 55, kind: 'calathea', potStyle: 'ceramicCream' });

  // Refined walnut-and-brass architectural pedestal sign: 茶水间
  const sign = new THREE.Group();
  sign.position.set(5.55, 0, -3.55);
  cyl(sign, M.travertine, 0.065, 0.075, 0.032, 0, 0.016, 0, 16);
  cyl(sign, M.brass, 0.012, 0.012, 1.02, 0, 0.52, 0, 10);
  rbox(sign, M.walnut, 0.46, 0.21, 0.028, 0, 1.07, 0, 0.006);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.175), new THREE.MeshBasicMaterial({ map: signTexture('茶水间') }));
  board.position.set(0, 1.07, 0.016);
  sign.add(board);
  const boardB = board.clone();
  boardB.rotation.y = Math.PI;
  boardB.position.z = -0.016;
  sign.add(boardB);
  g.add(sign);
  g.add(makeContactShadow(0.28, 0.28, 5.55, -3.55, 0.16));

  return g;
}

function signTexture(text) {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 136;
  const g = c.getContext('2d');
  g.fillStyle = '#F3ECE0';
  g.fillRect(0, 0, 320, 136);
  g.strokeStyle = '#B89458';
  g.lineWidth = 4;
  g.strokeRect(10, 10, 300, 116);
  g.fillStyle = '#24201C';
  g.font = '700 52px "Noto Sans SC", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 160, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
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
  c.width = 320; c.height = 148;
  const g = c.getContext('2d');
  g.fillStyle = '#F7F1E6';
  g.fillRect(0, 0, 320, 148);
  // Subtle archival brass hairline border
  g.strokeStyle = '#C8B494';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 304, 132);
  g.fillStyle = '#1E1B18';
  g.font = '700 48px "Noto Sans SC", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(shortName(bot.name), 160, 56);
  // Delicate brass divider rule
  g.fillStyle = '#B89458';
  g.fillRect(118, 86, 84, 3);
  g.fillStyle = '#6A6158';
  g.font = '500 28px "Noto Sans SC", sans-serif';
  g.fillText(plan.role || '', 160, 112);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  const prev = card.material.map;
  card.material = new THREE.MeshBasicMaterial({ map: t });
  if (prev) prev.dispose();
}
