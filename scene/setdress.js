// Floor-specific architectural set dressing & spatial storytelling for the three distinct floors:
//  - 1F 发文 (style_media): warm editorial content & media studio
//  - 2F 调研 (style_library): dense, intimate walnut research library (only 2 desks, zero emptiness)
//  - 3F 运营 (style_sofa): executive operations floor + stocked boutique tea pantry & hospitality lounge
// Walkable aisles (desk aisle z -2.4..0.7, tea/lounge walk x 2.3..3.4, and idle.js waypoints) stay clear.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getMaterials, makeWovenRug, makeContactShadow, buildBotanicalPlant, mulberry } from './materials.js';

const BOOKS = [0xEAE2D4, 0xCFC4B1, 0x9C907E, 0x5E5850, 0x33312E, 0xB5956B, 0x764D3A, 0x4E6156, 0x866150, 0x455365];
const BOOK_MATS = new Map();
const ART_TEX = new Map();

function bookMat(idx) {
  const key = idx % BOOKS.length;
  if (!BOOK_MATS.has(key)) {
    BOOK_MATS.set(key, new THREE.MeshStandardMaterial({ name: `sd_book_${key}`, color: BOOKS[key], roughness: 0.76, metalness: 0.02 }));
  }
  return BOOK_MATS.get(key);
}

/** Build per-floor set dressing into the existing style groups (created if missing). */
export function installSetDress(open) {
  if (!open || open.userData.setdress) return;
  open.userData.setdress = true;
  attach(open, 'style_media', fillMedia);
  attach(open, 'style_library', fillLibrary);
  attach(open, 'style_sofa', fillSofa);
}

function attach(open, name, build) {
  let g = open.getObjectByName(name);
  if (!g) {
    g = new THREE.Group();
    g.name = name;
    g.visible = false;
    open.add(g);
  }
  const src = new THREE.Group();
  build(open, src);
  g.add(flatten(src, name + '_fill'));
}

// =====================================================================
// 1F 发文 (style_media): Warm Editorial Content & Media Studio
// Occupied desks: 1 (Nico), 3 (Vera), 5 (Zane), 7 (Amber)
// Empty slots dressed: 2 (-3.55,-3.45), 4 (1.45,-3.45), 6 (-3.55,1.85), 8 (1.45,1.85)
// =====================================================================

function fillMedia(open, g) {
  const M = getMaterials();

  // Large oatmeal-and-terracotta ribbed bouclé studio rug grounding the work hall
  g.add(makeWovenRug({
    name: 'media_hall', x0: -6.28, z0: -2.14, x1: 2.02, z1: 0.78,
    base: '#CBB198', accent: '#9B6F56', border: '#845D47', pattern: 'boucle',
  }));

  // Desk 2 slot: Fluted oak & travertine editorial archive sideboard + brass globe lamp + print stacks
  credenza(g, -3.55, -3.72, 1.34, 0.40, 0.68, 0, M.oak, M.travertine, 3);
  tableGlobeLamp(g, -3.12, 0.68, -3.72);
  paperStacks(g, -3.88, 0.68, -3.66, 4, 11);
  vinylCrate(g, -2.72, -3.50, 0.22);

  // Desk 4 slot: Editorial mood & storyboard ("选题板") + ceramic vessel + lush olive tree
  pinBoard(g, 1.46, -3.82, 0.08);
  vinylCrate(g, 0.96, -3.48, -0.18);
  buildBotanicalPlant(g, { x: 1.98, z: -3.44, scale: 0.95, seed: 8, kind: 'calathea', potStyle: 'ceramicClay' });

  // Desk 6 slot: Studio equipment & proof cabinet + studio camera/lens case + snake plant
  studioCabinet(g, -3.58, 1.96, 0.92, 0.42, 0.96, Math.PI);
  paperStacks(g, -3.32, 0.96, 1.84, 3, 19);
  cameraCase(g, -3.78, 0.96, 1.98, 0.14);
  buildBotanicalPlant(g, { x: -4.22, z: 1.72, scale: 1.05, seed: 14, kind: 'snake', potStyle: 'ceramicCream' });

  // Desk 8 slot: Studio grading/preview media console + potted ficus
  mediaConsole(g, 1.46, 1.98, Math.PI);
  buildBotanicalPlant(g, { x: 2.06, z: 1.56, scale: 0.92, seed: 6, kind: 'calathea', potStyle: 'ceramicSage' });

  // Low travertine-topped window gallery bench along back window (clear of tree_3)
  credenza(g, -2.35, -5.56, 5.6, 0.34, 0.44, 0, M.smokedOak, M.travertine, 0);
  buildBotanicalPlant(g, { x: -4.65, y: 0.44, z: -5.54, scale: 0.85, seed: 3, kind: 'calathea', potStyle: 'ceramicCream', shadow: false });
  buildBotanicalPlant(g, { x: -1.45, y: 0.44, z: -5.52, scale: 0.78, seed: 17, kind: 'snake', potStyle: 'ceramicClay', shadow: false });
  buildBotanicalPlant(g, { x: 0.12, y: 0.44, z: -5.56, scale: 0.82, seed: 9, kind: 'calathea', potStyle: 'ceramicDark', shadow: false });
  paperStacks(g, -3.15, 0.44, -5.50, 5, 5);
  ceramicVaseGroup(g, -2.15, 0.44, -5.54);

  // Back architectural studio credenza along front cutaway (z = 5.38, low height 0.64m)
  credenza(g, -2.2, 5.38, 5.8, 0.40, 0.64, Math.PI, M.oak, M.travertine, 4);
  framedPrint(g, -0.55, 0.94, 5.26, Math.PI, 0.44, 0.56, 0);
  framedPrint(g, -1.25, 0.90, 5.26, Math.PI, 0.36, 0.46, 2);
  ceramicVaseGroup(g, -3.50, 0.64, 5.36);
  paperStacks(g, -2.45, 0.64, 5.34, 4, 29);

  // Corner botanical trees, warm studio floor lamp, and architectural bins
  buildBotanicalPlant(g, { x: -7.25, z: 4.35, scale: 1.38, seed: 4, kind: 'olive', potStyle: 'ceramicClay' });
  buildBotanicalPlant(g, { x: -7.22, z: -5.22, scale: 1.10, seed: 28, kind: 'ficus', potStyle: 'ceramicCream' });
  buildBotanicalPlant(g, { x: -4.80, z: 5.05, scale: 0.96, seed: 12, kind: 'calathea', potStyle: 'ceramicSage' });
  buildBotanicalPlant(g, { x: 0.55, z: 5.10, scale: 0.92, seed: 22, kind: 'snake', potStyle: 'ceramicDark' });
  brassFloorLamp(g, -6.95, 2.95);
  wasteBin(g, -6.95, -4.15);
  wasteBin(g, 1.98, 0.95);
}

// =====================================================================
// 2F 调研 (style_library): Dense, Warm Heritage Walnut Research Library
// Occupied desks: 2 (Ivy), 6 (Quinn) — only 2 desks, richly enveloped!
// Empty slots dressed: 1, 3, 4, 5, 7, 8
// =====================================================================

function fillLibrary(open, g) {
  const M = getMaterials();

  // Grand heritage Kilim/Persian-inspired woven wool carpet uniting the entire 2F study hall
  g.add(makeWovenRug({
    name: 'library_hall', x0: -6.58, z0: -2.28, x1: 2.15, z1: 0.94,
    base: '#938C78', accent: '#6B4E3B', border: '#465345', pattern: 'kilim',
  }));
  // Matching woven study rug under the window reading nook beside Ivy
  g.add(makeWovenRug({
    name: 'library_read', x0: -2.22, z0: -4.60, x1: 0.35, z1: -2.50,
    base: '#A79982', accent: '#75543E', border: '#545E4F', pattern: 'kilim',
  }));

  // Desk 1 slot: Heritage walnut 4-tier bookcase + brass banker lamp on top
  walnutBookcase(g, -6.05, -3.74, 1.42, 0, 13, 1.42);
  buildBotanicalPlant(g, { x: -5.18, z: -3.38, scale: 0.85, seed: 7, kind: 'calathea', potStyle: 'ceramicSage' });

  // Desk 3 slot: Intimate window reading nook (round walnut table, glowing banker lamp, reading armchair, brass floor lamp)
  readingTable(g, -1.05, -3.62);
  cloneArmchair(open, g, -0.10, -4.40, -0.48);
  brassFloorLamp(g, -1.80, -4.28);

  // Desk 4 slot: Tall walnut research bookcase + rolling brass-and-walnut book trolley
  walnutBookcase(g, 1.44, -3.72, 1.28, 0, 29, 1.42);
  libraryCart(g, 2.02, -3.12, -0.35, 31);

  // Desk 5 slot: Pair of archival map & card-catalog chests (walnut + olive steel + brass pulls) + tall Ficus
  archivalCabinet(g, -6.28, 2.00, Math.PI);
  archivalCabinet(g, -5.72, 2.02, Math.PI + 0.03);
  tableGlobeLamp(g, -6.28, 1.08, 2.00);
  buildBotanicalPlant(g, { x: -6.92, z: 1.56, scale: 1.15, seed: 18, kind: 'ficus', potStyle: 'ceramicClay' });

  // Desk 7 slot: Rolling library book trolley + stacked reference folios + potted Calathea
  libraryCart(g, -1.12, 1.96, Math.PI + 0.18, 41);
  buildBotanicalPlant(g, { x: -0.48, z: 1.58, scale: 0.90, seed: 2, kind: 'calathea', potStyle: 'ceramicCream' });
  folioStack(g, -1.55, 0.008, 1.58, 4, 44);

  // Desk 8 slot: Tall walnut research bookcase framing the edge before the lounge walkway (x = 2.3..3.4 clear!)
  walnutBookcase(g, 1.42, 1.98, 1.32, Math.PI, 37, 1.44);

  // Continuous low walnut catalog shelf along the back window wall (5.8m)
  lowWalnutShelf(g, -2.4, -5.56, 5.8, 0, 51);
  ceramicVaseGroup(g, -4.45, 0.74, -5.55);
  brassGlobeAccent(g, -0.35, 0.74, -5.55);

  // Grand 3-bay heritage walnut library wall along the front cutaway (z = 5.36, height 1.28m)
  walnutBookcase(g, -3.95, 5.36, 2.25, Math.PI, 61, 1.28);
  walnutBookcase(g, -1.52, 5.38, 2.25, Math.PI, 71, 1.28);
  walnutBookcase(g, 0.85, 5.34, 2.05, Math.PI, 81, 1.28);

  // Botanical trees & framed botanical/topographic prints on the left wainscoting wall
  buildBotanicalPlant(g, { x: -5.65, z: 5.05, scale: 1.25, seed: 16, kind: 'olive', potStyle: 'ceramicClay' });
  buildBotanicalPlant(g, { x: 2.08, z: 5.05, scale: 1.12, seed: 25, kind: 'ficus', potStyle: 'ceramicDark' });
  buildBotanicalPlant(g, { x: -7.15, z: 3.95, scale: 1.05, seed: 33, kind: 'calathea', potStyle: 'ceramicSage' });
  wasteBin(g, -7.05, -4.20);
  framedPrint(g, -7.94, 1.52, 2.85, Math.PI / 2, 0.44, 0.60, 1);
  framedPrint(g, -7.94, 1.52, 3.65, Math.PI / 2, 0.44, 0.60, 3);
}

// =====================================================================
// 3F 运营 (style_sofa): Executive Ops Lounge & Stocked Boutique 茶水间
// Occupied desks: 2 (Ora — director!), 5 (Leo), 7 (Reed)
// Empty slots dressed: 1, 3, 4, 6, 8
// =====================================================================

function fillSofa(open, g) {
  const M = getMaterials();

  // Warm natural wool-and-jute rugs defining the executive desk aisle, window huddle nook & pantry
  g.add(makeWovenRug({
    name: 'ops_work_runner', x0: -6.20, z0: -1.86, x1: -0.35, z1: 0.56,
    base: '#CFC4B4', accent: '#A89782', border: '#8A7B69', pattern: 'boucle',
  }));
  g.add(makeWovenRug({
    name: 'ops_nook', x0: 0.48, z0: -4.48, x1: 2.28, z1: -2.52,
    base: '#CBB299', accent: '#9D7A5E', border: '#81624A', pattern: 'jute',
  }));
  g.add(makeWovenRug({
    name: 'ops_tea', x0: 5.52, z0: -5.32, x1: 7.56, z1: -3.88,
    base: '#D2C3AE', accent: '#AA967C', border: '#8D7A63', pattern: 'jute',
  }));

  // Desk 1 slot (beside Ora's director desk): Executive fluted walnut & travertine credenza
  credenza(g, -6.05, -3.72, 1.32, 0.40, 0.68, 0, M.walnut, M.travertine, 3);
  ceramicVaseGroup(g, -5.65, 0.68, -3.72);
  paperStacks(g, -6.42, 0.68, -3.65, 3, 15);
  buildBotanicalPlant(g, { x: -5.28, z: -3.38, scale: 0.88, seed: 10, kind: 'calathea', potStyle: 'ceramicCream' });

  // Desk 3 slot (giving Ora's executive desk prestige & breathing room): Sculptural Olive Tree in travertine planter
  buildBotanicalPlant(g, { x: -1.05, z: -3.58, scale: 1.32, seed: 20, kind: 'olive', potStyle: 'ceramicCream' });
  wasteBin(g, -1.58, -3.22);

  // Desk 4 slot: Executive 2-seat walnut & leather coffee huddle nook by the window
  meetingNook(g, 1.46, -3.62);

  // Desk 6 slot: Sleek matte-charcoal & oak executive file cabinet
  archivalCabinet(g, -3.68, 1.98, Math.PI, true);
  buildBotanicalPlant(g, { x: -3.08, z: 1.60, scale: 0.82, seed: 26, kind: 'snake', potStyle: 'ceramicSage' });

  // Desk 8 slot: Warm oak hospitality sideboard bridging desks & lounge
  credenza(g, 1.45, 1.98, 1.22, 0.38, 0.62, Math.PI, M.oak, M.travertine, 2);
  buildBotanicalPlant(g, { x: 2.02, z: 1.56, scale: 0.90, seed: 30, kind: 'calathea', potStyle: 'ceramicClay' });

  // Executive perimeter: multifunction printer, walnut coat valet + ceramic umbrella crock, low back credenza
  printerStation(g, -7.15, -5.26, Math.PI / 2);
  coatRack(g, -7.30, 4.10);
  umbrellaStand(g, -6.82, 3.96);
  credenza(g, -2.4, 5.38, 4.4, 0.38, 0.62, Math.PI, M.oak, M.travertine, 3);
  ceramicVaseGroup(g, -3.15, 0.62, 5.36);
  paperStacks(g, -1.75, 0.62, 5.35, 3, 42);
  buildBotanicalPlant(g, { x: -4.45, z: 5.05, scale: 1.15, seed: 35, kind: 'ficus', potStyle: 'ceramicClay' });
  buildBotanicalPlant(g, { x: -0.45, z: 5.10, scale: 0.92, seed: 39, kind: 'calathea', potStyle: 'ceramicSage' });
  buildBotanicalPlant(g, { x: -7.20, z: -4.15, scale: 0.95, seed: 27, kind: 'snake', potStyle: 'ceramicDark' });

  // Stocked Boutique 茶水间 & Lounge Styling
  waterDispenser(g, 7.42, -4.58);
  teaCaddyCabinet(g, 7.12, -5.38);
  pantryWallShelfProps(g);
  brassFloorLamp(g, 7.48, 1.40);
  sofaTableItems(g);
  wasteBin(g, 6.85, -3.15);
}

// =====================================================================
// Handcrafted Architectural Furniture Pieces
// =====================================================================

function grp(parent, x, z, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  parent.add(g);
  return g;
}

function addM(parent, geo, mat, x, y, z, ry = 0, rx = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz, 'YXZ');
  parent.add(m);
  return m;
}

function box(parent, mat, w, h, d, x, y, z, ry = 0) {
  return addM(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry);
}

function rbox(parent, mat, w, h, d, x, y, z, r = 0.012, ry = 0) {
  const rad = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  return addM(parent, new RoundedBoxGeometry(w, h, d, 2, rad), mat, x, y, z, ry);
}

function cyl(parent, mat, rT, rB, h, x, y, z, seg = 14, rx = 0, rz = 0) {
  return addM(parent, new THREE.CylinderGeometry(rT, rB, h, seg), mat, x, y, z, 0, rx, rz);
}

function credenza(g, x, z, L, D, H, yaw, bodyMat, topMat, doors = 2) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  // Recessed dark plinth base
  box(s, M.obsidian, L - 0.08, 0.06, D - 0.08, 0, 0.03, 0);
  // Main cabinet body
  rbox(s, bodyMat, L, H - 0.09, D, 0, 0.06 + (H - 0.09) / 2, 0, 0.01);
  // Honed travertine or timber cap
  rbox(s, topMat, L + 0.025, 0.032, D + 0.025, 0, H - 0.016, 0, 0.008);
  if (doors > 0) {
    const cw = L / doors;
    for (let i = 0; i < doors; i++) {
      const lx = -L / 2 + cw * (i + 0.5);
      if (i > 0) box(s, M.obsidian, 0.008, H - 0.14, 0.01, -L / 2 + cw * i, H / 2 + 0.01, D / 2 + 0.002);
      // Brushed brass door pull
      box(s, M.brass, 0.075, 0.012, 0.016, lx + cw * 0.22, H * 0.62, D / 2 + 0.008);
    }
  }
  const sw = Math.abs(Math.cos(yaw)) > 0.5 ? L + 0.18 : D + 0.18;
  const sd = Math.abs(Math.cos(yaw)) > 0.5 ? D + 0.18 : L + 0.18;
  g.add(makeContactShadow(sw, sd, x, z, 0.24));
}

function studioCabinet(g, x, z, L, D, H, yaw) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  box(s, M.obsidian, L - 0.06, 0.06, D - 0.06, 0, 0.03, 0);
  rbox(s, M.smokedOak, L, H - 0.08, D, 0, 0.06 + (H - 0.08) / 2, 0, 0.012);
  rbox(s, M.travertine, L + 0.02, 0.028, D + 0.02, 0, H - 0.014, 0, 0.008);
  for (const dy of [H * 0.64, H * 0.36]) {
    box(s, M.obsidian, L - 0.06, 0.010, 0.016, 0, dy, -D / 2 + 0.006);
    box(s, M.brass, 0.12, 0.012, 0.016, 0, dy + 0.05, -D / 2 - 0.006);
  }
  g.add(makeContactShadow(L + 0.16, D + 0.16, x, z, 0.24));
}

function walnutBookcase(g, x, z, L, yaw, seed, H = 1.38) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw), D = 0.36, T = 0.024;
  const rnd = mulberry(seed);
  box(s, M.obsidian, L - 0.06, 0.06, D - 0.06, 0, 0.03, 0);
  rbox(s, M.walnut, L, T, D, 0, 0.06 + T / 2, 0, 0.005);
  rbox(s, M.walnut, L + 0.024, 0.032, D + 0.024, 0, H - 0.016, 0, 0.008);
  box(s, M.smokedOak, L, H - 0.09, 0.014, 0, H / 2, D / 2 - 0.007);
  const n = Math.max(1, Math.round(L / 0.78)), cw = L / n;
  for (let i = 0; i <= n; i++) {
    box(s, M.walnut, T, H - 0.09, D, -L / 2 + T / 2 + i * (L - T) / n, H / 2, 0);
  }
  const shelfCount = H > 1.35 ? 3 : 2;
  const stepH = (H - 0.14) / (shelfCount + 0.2);
  for (let i = 0; i < n; i++) {
    const a = -L / 2 + i * cw + T, b = a + cw - T;
    for (let lv = 0; lv < shelfCount; lv++) {
      const y0 = 0.08 + lv * stepH;
      if (lv > 0) box(s, M.walnut, cw - T, T, D - 0.02, (a + b) / 2, y0, 0);
      shelfBooks(s, a, b, y0 + T / 2, stepH - 0.04, D, rnd);
    }
  }
  const sw = Math.abs(Math.cos(yaw)) > 0.5 ? L + 0.18 : D + 0.18;
  const sd = Math.abs(Math.cos(yaw)) > 0.5 ? D + 0.18 : L + 0.18;
  g.add(makeContactShadow(sw, sd, x, z, 0.26));
}

function lowWalnutShelf(g, x, z, L, yaw, seed) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw), D = 0.34, H = 0.74, T = 0.022;
  const rnd = mulberry(seed);
  box(s, M.obsidian, L - 0.06, 0.05, D - 0.06, 0, 0.025, 0);
  rbox(s, M.walnut, L, H - 0.07, D, 0, 0.05 + (H - 0.07) / 2, 0, 0.008);
  rbox(s, M.travertine, L + 0.024, 0.028, D + 0.024, 0, H - 0.014, 0, 0.008);
  const mid = 0.38;
  box(s, M.walnut, L - 0.04, T, D - 0.02, 0, mid, 0);
  const n = Math.max(2, Math.round(L / 0.92)), cw = L / n;
  for (let i = 0; i < n; i++) {
    const a = -L / 2 + i * cw + 0.03, b = a + cw - 0.06;
    shelfBooks(s, a, b, 0.06, 0.28, D, rnd);
    shelfBooks(s, a, b, mid + 0.02, 0.28, D, rnd);
  }
  g.add(makeContactShadow(L + 0.18, D + 0.18, x, z, 0.24));
}

function shelfBooks(s, x0, x1, y0, h, D, rnd) {
  const M = getMaterials();
  const back = -D / 2 + 0.024;
  if (rnd() < 0.16) {
    // Archival banker box or lying folio stack
    if (rnd() < 0.45) {
      rbox(s, M.paperCream, Math.min(0.28, x1 - x0 - 0.06), Math.min(0.20, h - 0.03), 0.22, (x0 + x1) / 2, y0 + 0.10, back + 0.12, 0.006);
      box(s, M.brass, 0.06, 0.024, 0.006, (x0 + x1) / 2, y0 + 0.11, back + 0.232);
    } else {
      let y = y0;
      for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) {
        const t = 0.026 + rnd() * 0.014, w = 0.18 + rnd() * 0.06, d = 0.15 + rnd() * 0.05;
        box(s, bookMat(Math.floor(rnd() * BOOKS.length)), w, t, d, x0 + 0.06 + w / 2 + (rnd() - 0.5) * 0.02, y + t / 2, back + d / 2, (rnd() - 0.5) * 0.14);
        y += t;
      }
    }
    return;
  }
  const stop = x1 - 0.014 - (rnd() < 0.45 ? 0.06 + rnd() * 0.18 : 0);
  let x = x0 + 0.01 + rnd() * 0.035;
  while (true) {
    const t = 0.018 + rnd() * 0.022, bh = Math.min(h - 0.02, 0.17 + rnd() * 0.11), d = 0.15 + rnd() * 0.06;
    if (x + t > stop) break;
    box(s, bookMat(Math.floor(rnd() * BOOKS.length)), t, bh, d, x + t / 2, y0 + bh / 2, back + d / 2);
    x += t + (rnd() < 0.12 ? 0.006 : 0.0018);
  }
}

function paperStacks(g, x, y, z, n, seed) {
  const M = getMaterials();
  const rnd = mulberry(seed);
  const papers = [M.paperWarm, M.paperCream, M.paperSlate];
  let py = y;
  for (let i = 0; i < n; i++) {
    const t = 0.009 + rnd() * 0.012, w = 0.19 + rnd() * 0.06, d = 0.14 + rnd() * 0.04;
    box(g, papers[i % 3], w, t, d, x + (rnd() - 0.5) * 0.025, py + t / 2, z, (rnd() - 0.5) * 0.22);
    py += t;
  }
}

function folioStack(g, x, y, z, n, seed) {
  const rnd = mulberry(seed);
  let py = y;
  for (let i = 0; i < n; i++) {
    const t = 0.024 + rnd() * 0.014, w = 0.26 + rnd() * 0.06, d = 0.20 + rnd() * 0.05;
    box(g, bookMat(i + seed), w, t, d, x + (rnd() - 0.5) * 0.02, py + t / 2, z, (rnd() - 0.5) * 0.24);
    py += t;
  }
  g.add(makeContactShadow(0.38, 0.34, x, z, 0.18));
}

function vinylCrate(g, x, z, yaw) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  rbox(s, M.oak, 0.34, 0.22, 0.26, 0, 0.11, 0, 0.008);
  box(s, M.obsidian, 0.30, 0.012, 0.22, 0, 0.215, 0);
  for (let i = 0; i < 6; i++) {
    box(s, bookMat(i + 2), 0.014, 0.24, 0.21, -0.10 + i * 0.036, 0.22, 0, (i % 2 ? 0.04 : -0.03));
  }
  g.add(makeContactShadow(0.42, 0.34, x, z, 0.18));
}

function cameraCase(g, x, y, z, yaw) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  s.position.y = y;
  rbox(s, M.obsidian, 0.26, 0.16, 0.18, 0, 0.08, 0, 0.016);
  box(s, M.brass, 0.04, 0.024, 0.01, -0.07, 0.12, 0.092);
  box(s, M.brass, 0.04, 0.024, 0.01, 0.07, 0.12, 0.092);
  rbox(s, M.leather, 0.11, 0.022, 0.024, 0, 0.172, 0, 0.006);
}

function archivalCabinet(g, x, z, yaw, charcoalStyle = false) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  const L = 0.46, D = 0.54, H = 1.06;
  const bodyMat = charcoalStyle ? M.charcoal : M.oliveCabinet;
  box(s, M.obsidian, L - 0.04, 0.05, D - 0.04, 0, 0.025, 0);
  rbox(s, bodyMat, L, H - 0.06, D, 0, 0.05 + (H - 0.06) / 2, 0, 0.01);
  rbox(s, M.walnut, L + 0.02, 0.028, D + 0.02, 0, H - 0.014, 0, 0.008);
  for (const y of [0.24, 0.50, 0.76]) {
    box(s, M.obsidian, L - 0.05, 0.010, 0.014, 0, y, -D / 2 + 0.006);
    box(s, M.brass, 0.09, 0.014, 0.016, 0, y + 0.08, -D / 2 - 0.006);
  }
  g.add(makeContactShadow(L + 0.14, D + 0.14, x, z, 0.24));
}

function libraryCart(g, x, z, yaw, seed) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw), rnd = mulberry(seed);
  const L = 0.66, D = 0.40;
  rbox(s, M.walnut, L, 0.026, D, 0, 0.90, 0, 0.006);
  rbox(s, M.walnut, L, 0.026, D, 0, 0.46, 0, 0.006);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cyl(s, M.brass, 0.012, 0.012, 0.92, sx * (L / 2 - 0.04), 0.47, sz * (D / 2 - 0.04), 8);
    cyl(s, M.obsidian, 0.028, 0.028, 0.036, sx * (L / 2 - 0.04), 0.028, sz * (D / 2 - 0.04), 10);
  }
  shelfBooks(s, -L / 2 + 0.05, L / 2 - 0.05, 0.48, 0.34, D, rnd);
  folioStack(s, 0.06, 0.915, 0.0, 2, seed + 3);
  g.add(makeContactShadow(L + 0.16, D + 0.16, x, z, 0.20));
}

function printerStation(g, x, z, yaw) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  // Low walnut printer stand + refined matte-stone multifunction printer
  rbox(s, M.walnut, 0.58, 0.46, 0.54, 0, 0.23, 0, 0.012);
  rbox(s, M.creamCabinet, 0.50, 0.30, 0.46, 0, 0.61, 0, 0.016);
  rbox(s, M.obsidian, 0.44, 0.03, 0.34, 0, 0.77, -0.02, 0.006);
  box(s, M.obsidian, 0.16, 0.04, 0.09, 0.13, 0.78, -0.18);
  box(s, M.paperWarm, 0.28, 0.016, 0.20, 0, 0.77, 0.18);
  g.add(makeContactShadow(0.68, 0.64, x, z, 0.24));
}

function waterDispenser(g, x, z) {
  const M = getMaterials();
  const s = grp(g, x, z, 0.15);
  rbox(s, M.creamCabinet, 0.34, 0.94, 0.34, 0, 0.47, 0, 0.018);
  rbox(s, M.obsidian, 0.22, 0.16, 0.06, 0, 0.72, -0.15, 0.008);
  cyl(s, M.brass, 0.010, 0.010, 0.04, -0.03, 0.74, -0.175, 8);
  cyl(s, M.steel, 0.010, 0.010, 0.04, 0.03, 0.74, -0.175, 8);
  // Glass sparkling/filtered water reservoir carboy
  cyl(s, M.glassClear, 0.125, 0.135, 0.36, 0, 1.13, 0, 18);
  cyl(s, M.glassClear, 0.048, 0.052, 0.08, 0, 1.35, 0, 12);
  g.add(makeContactShadow(0.46, 0.46, x, z, 0.22));
}

function teaCaddyCabinet(g, x, z) {
  const M = getMaterials();
  const s = grp(g, x, z, 0.08);
  rbox(s, M.oak, 0.48, 0.76, 0.34, 0, 0.38, 0, 0.010);
  rbox(s, M.travertine, 0.50, 0.028, 0.36, 0, 0.774, 0, 0.008);
  cyl(s, M.ceramicClay, 0.042, 0.042, 0.115, -0.12, 0.845, 0.02, 14);
  cyl(s, M.brass, 0.044, 0.044, 0.012, -0.12, 0.908, 0.02, 14);
  cyl(s, M.ceramicSage, 0.038, 0.038, 0.095, 0.01, 0.835, -0.04, 14);
  cyl(s, M.ceramicCream, 0.045, 0.036, 0.065, 0.14, 0.820, 0.04, 14);
  g.add(makeContactShadow(0.58, 0.44, x, z, 0.20));
}

function pantryWallShelfProps(g) {
  // Props resting on the 3F floating walnut shelf over the zellige backsplash (y = 1.58, z = -5.70)
  const M = getMaterials();
  const y = 1.58, z = -5.70;
  cyl(g, M.ceramicCream, 0.036, 0.032, 0.08, 4.75, y + 0.04, z, 14);
  cyl(g, M.ceramicCream, 0.036, 0.032, 0.08, 4.86, y + 0.04, z, 14);
  cyl(g, M.ceramicSage, 0.036, 0.032, 0.08, 4.97, y + 0.04, z, 14);
  cyl(g, M.ceramicClay, 0.052, 0.052, 0.14, 5.45, y + 0.07, z, 14);
  cyl(g, M.brass, 0.054, 0.054, 0.014, 5.45, y + 0.145, z, 14);
  cyl(g, M.ceramicDark, 0.048, 0.048, 0.12, 5.62, y + 0.06, z, 14);
  cyl(g, M.glassClear, 0.042, 0.046, 0.15, 6.25, y + 0.075, z, 14);
  buildBotanicalPlant(g, { x: 6.95, y, z: z + 0.02, scale: 0.65, seed: 88, kind: 'desk', potStyle: 'ceramicClay', shadow: false });
}

function coatRack(g, x, z) {
  const M = getMaterials();
  const s = grp(g, x, z, 0.3);
  cyl(s, M.travertine, 0.12, 0.135, 0.035, 0, 0.018, 0, 16);
  cyl(s, M.walnut, 0.018, 0.022, 1.58, 0, 0.82, 0, 10);
  for (const a of [0.2, 1.6, 2.9, 4.3]) {
    const arm = box(s, M.brass, 0.22, 0.014, 0.014, Math.cos(a) * 0.10, 1.52, Math.sin(a) * 0.10, a);
    arm.rotation.z = 0.22;
  }
  // One tailored wool coat draped casually
  rbox(s, M.woolDark, 0.28, 0.56, 0.09, 0.10, 1.12, 0.02, 0.035, 0.24);
  rbox(s, M.woolDark, 0.12, 0.30, 0.07, 0.22, 1.19, 0.02, 0.028, 0.38);
  g.add(makeContactShadow(0.42, 0.42, x, z, 0.18));
}

function umbrellaStand(g, x, z) {
  const M = getMaterials();
  const s = grp(g, x, z, -0.2);
  cyl(s, M.ceramicCream, 0.10, 0.088, 0.28, 0, 0.14, 0, 16);
  cyl(s, M.brass, 0.102, 0.102, 0.014, 0, 0.28, 0, 16);
  cyl(s, M.walnut, 0.009, 0.009, 0.74, 0.02, 0.52, 0.01, 6, 0.12);
  addM(s, new THREE.ConeGeometry(0.065, 0.12, 12), M.woolDark, 0.06, 0.88, 0.04, 0, 0.18);
  cyl(s, M.obsidian, 0.008, 0.008, 0.66, -0.03, 0.48, -0.01, 6, -0.18);
  g.add(makeContactShadow(0.30, 0.30, x, z, 0.14));
}

function wasteBin(g, x, z) {
  const M = getMaterials();
  cyl(g, M.charcoal, 0.095, 0.082, 0.28, x, 0.14, z, 16);
  cyl(g, M.brass, 0.097, 0.097, 0.016, x, 0.28, z, 16);
  g.add(makeContactShadow(0.28, 0.28, x, z, 0.16));
}

function brassFloorLamp(g, x, z) {
  const M = getMaterials();
  cyl(g, M.travertine, 0.155, 0.165, 0.024, x, 0.012, z, 22);
  cyl(g, M.brass, 0.012, 0.012, 1.32, x, 0.68, z, 10);
  const shade = addM(g, new THREE.CylinderGeometry(0.15, 0.20, 0.28, 28, 1, true), M.lampShadeWarm, x, 1.44, z);
  shade.userData.noShadow = true;
  shade.userData.keep = true;
  const bulb = addM(g, new THREE.SphereGeometry(0.052, 12, 10), M.lampBulbWarm, x, 1.41, z);
  bulb.userData.noShadow = true;
  bulb.userData.keep = true;
  g.add(makeContactShadow(0.42, 0.42, x, z, 0.20));
}

function tableGlobeLamp(g, x, y, z) {
  const M = getMaterials();
  cyl(g, M.brass, 0.062, 0.070, 0.024, x, y + 0.012, z, 16);
  cyl(g, M.brass, 0.016, 0.020, 0.09, x, y + 0.065, z, 12);
  const globe = addM(g, new THREE.SphereGeometry(0.095, 16, 12), M.lampBulbWarm, x, y + 0.19, z);
  globe.userData.noShadow = true;
  globe.userData.keep = true;
}

function readingTable(g, x, z) {
  const M = getMaterials();
  const s = grp(g, x, z, 0.08);
  cyl(s, M.walnut, 0.50, 0.50, 0.038, 0, 0.72, 0, 32);
  cyl(s, M.obsidian, 0.045, 0.055, 0.69, 0, 0.35, 0, 14);
  cyl(s, M.brass, 0.20, 0.22, 0.028, 0, 0.014, 0, 20);
  // Classic brass & heritage green-glass banker's reading lamp
  cyl(s, M.brass, 0.06, 0.068, 0.022, 0.19, 0.75, 0.10, 14);
  cyl(s, M.brass, 0.010, 0.010, 0.24, 0.19, 0.87, 0.10, 8);
  const greenGlass = new THREE.MeshStandardMaterial({ color: 0x2F6B48, emissive: 0x2F7848, emissiveIntensity: 0.45, roughness: 0.25 });
  const hood = addM(s, new THREE.CylinderGeometry(0.055, 0.055, 0.17, 14, 1, false, 0, Math.PI), greenGlass, 0.19, 0.99, 0.09, 0, 0, Math.PI / 2);
  hood.userData.keep = true;
  const bulb = addM(s, new THREE.SphereGeometry(0.036, 10, 8), M.lampBulbWarm, 0.19, 0.96, 0.09);
  bulb.userData.noShadow = true;
  bulb.userData.keep = true;
  // Open reference folios
  box(s, bookMat(3), 0.20, 0.024, 0.26, -0.12, 0.752, -0.04, 0.28);
  box(s, M.paperWarm, 0.16, 0.008, 0.22, -0.10, 0.768, -0.02, 0.16);
  g.add(makeContactShadow(1.12, 1.12, x, z, 0.24));
}

function meetingNook(g, x, z) {
  const M = getMaterials();
  const s = grp(g, x, z, -0.12);
  rbox(s, M.walnut, 0.98, 0.04, 0.58, 0, 0.72, 0, 0.014);
  for (const sx of [-1, 1]) {
    cyl(s, M.obsidian, 0.022, 0.018, 0.70, sx * 0.34, 0.35, 0.16, 10);
    cyl(s, M.obsidian, 0.022, 0.018, 0.70, sx * 0.34, 0.35, -0.16, 10);
    cyl(s, M.brass, 0.019, 0.019, 0.03, sx * 0.34, 0.015, 0.16, 10);
    cyl(s, M.brass, 0.019, 0.019, 0.03, sx * 0.34, 0.015, -0.16, 10);
  }
  leatherChair(s, -0.16, -0.54, 0.2);
  leatherChair(s, 0.22, 0.52, Math.PI - 0.24);
  rbox(s, M.oliveCabinet, 0.15, 0.014, 0.20, 0.10, 0.748, 0.04, 0.004, 0.18);
  cyl(s, M.ceramicClay, 0.032, 0.028, 0.072, -0.22, 0.778, -0.06, 12);
  cyl(s, M.ceramicCream, 0.032, 0.028, 0.072, -0.12, 0.778, 0.10, 12);
  g.add(makeContactShadow(1.22, 0.85, x, z, 0.22));
}

function leatherChair(g, x, z, yaw) {
  const M = getMaterials();
  const c = grp(g, x, z, yaw);
  rbox(c, M.leather, 0.46, 0.065, 0.44, 0, 0.43, 0.01, 0.024);
  rbox(c, M.leather, 0.44, 0.30, 0.055, 0, 0.71, -0.20, 0.024);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cyl(c, M.walnut, 0.015, 0.012, 0.40, sx * 0.18, 0.20, sz * 0.16, 8);
  }
}

function mediaConsole(g, x, z, yaw) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  credenza(s, 0, 0, 1.24, 0.40, 0.54, 0, M.walnut, M.travertine, 2);
  // Studio grading reference monitor
  rbox(s, M.obsidian, 0.68, 0.42, 0.04, 0, 0.86, -0.02, 0.01);
  cyl(s, M.obsidian, 0.03, 0.035, 0.12, 0, 0.60, -0.02, 10);
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.36),
    new THREE.MeshBasicMaterial({ map: editorialMonitorTex() }),
  );
  scr.position.set(0, 0.86, -0.043);
  scr.rotation.y = Math.PI;
  scr.userData.keep = true;
  s.add(scr);
  tableGlobeLamp(s, 0.46, 0.54, 0.04);
}

function pinBoard(g, x, z, yaw) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  rbox(s, M.walnut, 0.98, 0.76, 0.042, 0, 1.18, 0, 0.01);
  cyl(s, M.obsidian, 0.016, 0.018, 1.18, -0.38, 0.59, 0, 10);
  cyl(s, M.obsidian, 0.016, 0.018, 1.18, 0.38, 0.59, 0, 10);
  rbox(s, M.obsidian, 0.05, 0.024, 0.38, -0.38, 0.012, 0, 0.006);
  rbox(s, M.obsidian, 0.05, 0.024, 0.38, 0.38, 0.012, 0, 0.006);

  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(0.90, 0.68),
    new THREE.MeshBasicMaterial({ map: corkMap() }),
  );
  board.position.set(0, 1.18, 0.023);
  board.userData.keep = true;
  s.add(board);
  const back = board.clone();
  back.rotation.y = Math.PI;
  back.position.z = -0.023;
  back.userData.keep = true;
  s.add(back);
  g.add(makeContactShadow(1.04, 0.44, x, z, 0.20));
}

function framedPrint(g, x, y, z, yaw, w, h, seed) {
  const M = getMaterials();
  const s = grp(g, x, z, yaw);
  rbox(s, M.walnut, w + 0.05, h + 0.05, 0.032, 0, y, 0, 0.006);
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: artMap(seed) }),
  );
  art.position.set(0, y, 0.018);
  art.userData.keep = true;
  s.add(art);
}

function ceramicVaseGroup(g, x, y, z) {
  const M = getMaterials();
  const v1 = new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.07, 0.07], [0.058, 0.16], [0.03, 0.23], [0, 0.23]].map(([rx, ry]) => new THREE.Vector2(rx, ry)), 18);
  const v2 = new THREE.LatheGeometry([[0, 0], [0.04, 0], [0.056, 0.05], [0.042, 0.12], [0.026, 0.15], [0, 0.15]].map(([rx, ry]) => new THREE.Vector2(rx, ry)), 16);
  addM(g, v1, M.ceramicCream, x, y, z);
  addM(g, v2, M.ceramicClay, x + 0.14, y, z + 0.04);
}

function brassGlobeAccent(g, x, y, z) {
  const M = getMaterials();
  cyl(g, M.walnut, 0.06, 0.07, 0.025, x, y + 0.012, z, 14);
  cyl(g, M.brass, 0.01, 0.01, 0.10, x, y + 0.06, z, 8);
  addM(g, new THREE.SphereGeometry(0.095, 16, 12), M.creamCabinet, x, y + 0.19, z);
  const ring = addM(g, new THREE.TorusGeometry(0.112, 0.007, 8, 22, Math.PI * 1.2), M.brass, x, y + 0.19, z, 0, 0, -0.35);
  ring.rotation.y = 0.5;
}

function sofaTableItems(g) {
  const M = getMaterials();
  const x = 5.30, z = 2.40, y = 0.388;
  box(g, bookMat(3), 0.20, 0.022, 0.26, x - 0.18, y + 0.011, z + 0.08, 0.25);
  box(g, bookMat(5), 0.17, 0.018, 0.23, x - 0.16, y + 0.031, z + 0.06, 0.40);
  cyl(g, M.walnut, 0.11, 0.10, 0.018, x + 0.17, y + 0.009, z - 0.08, 18);
  cyl(g, M.ceramicCream, 0.032, 0.028, 0.068, x + 0.14, y + 0.048, z - 0.09, 14);
  cyl(g, M.ceramicSage, 0.030, 0.026, 0.064, x + 0.22, y + 0.046, z - 0.05, 14);
  // Small stoneware sculptural bowl
  cyl(g, M.ceramicClay, 0.068, 0.045, 0.038, x + 0.02, y + 0.019, z + 0.17, 16);
}

function cloneArmchair(open, g, x, z, yaw) {
  const src = open.getObjectByName('armchair_1');
  if (!src) return;
  const a = src.clone(true);
  a.traverse((o) => { if (o.name) o.name = 'dress_' + o.name; if (o.isMesh) o.userData.keep = true; });
  a.position.set(x, 0, z);
  a.rotation.set(0, yaw, 0);
  g.add(a);
  g.add(makeContactShadow(1.05, 1.0, x, z, 0.24));
}

// =====================================================================
// Editorial Canvas Artwork (Chinese copy, zero English lorem, warm tones)
// =====================================================================

function corkMap() {
  if (ART_TEX.has('cork')) return ART_TEX.get('cork');
  const W = 512, H = 384;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#C9B395';
  g.fillRect(0, 0, W, H);
  const rnd = mulberry(77);
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (rnd() - 0.5) * 20;
    d[i] += v; d[i + 1] += v * 0.92; d[i + 2] += v * 0.78;
  }
  g.putImageData(img, 0, 0);

  // Curated editorial layout cards & photographic color swatches
  const cards = [
    ['#F6F1E8', 34, 62, 108, 124, -4, '#B97C5E', '选题'],
    ['#EAE2D5', 166, 56, 126, 92, 3, '#6F826C', '封面'],
    ['#F3ECE0', 318, 64, 152, 114, -2, '#536476', '排版'],
    ['#EFE6D8', 54, 212, 146, 112, 5, '#C49A62', '热点'],
    ['#F4EFE6', 228, 184, 112, 134, -6, '#845D49', '图文'],
    ['#E8DEC8', 362, 206, 114, 118, 4, '#5E6B59', '复盘'],
  ];
  for (const [bg, x, y, w, h, rot, sw, label] of cards) {
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate((rot * Math.PI) / 180);
    g.shadowColor = 'rgba(30,22,14,0.22)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    g.fillStyle = bg;
    g.fillRect(-w / 2, -h / 2, w, h);
    g.shadowColor = 'transparent';
    g.fillStyle = sw;
    g.fillRect(-w / 2 + 10, -h / 2 + 10, w - 20, h * 0.46);
    g.fillStyle = '#332E29';
    g.font = '700 20px "Noto Sans SC", sans-serif';
    g.textAlign = 'left';
    g.fillText(label, -w / 2 + 12, h * 0.24);
    g.fillStyle = 'rgba(60,52,44,0.28)';
    g.fillRect(-w / 2 + 12, h * 0.34, w * 0.55, 4);
    g.restore();
    // Brass pushpin
    g.fillStyle = '#C29B56';
    g.beginPath();
    g.arc(x + w / 2, y + 8, 5, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#2B2520';
  g.font = '700 28px "Noto Sans SC", sans-serif';
  g.textAlign = 'center';
  g.fillText('本周内容选题板', 256, 34);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  ART_TEX.set('cork', t);
  return t;
}

function editorialMonitorTex() {
  if (ART_TEX.has('mon')) return ART_TEX.get('mon');
  const c = document.createElement('canvas');
  c.width = 512; c.height = 300;
  const g = c.getContext('2d');
  g.fillStyle = '#181716';
  g.fillRect(0, 0, 512, 300);
  // Subtle editorial layout preview (warm photography spread + timeline)
  g.fillStyle = '#262422';
  g.fillRect(16, 16, 320, 200);
  const grad = g.createLinearGradient(28, 28, 320, 200);
  grad.addColorStop(0, '#B98E6B');
  grad.addColorStop(1, '#4B574C');
  g.fillStyle = grad;
  g.fillRect(28, 28, 148, 176);
  g.fillStyle = '#EFE8DC';
  g.fillRect(190, 28, 134, 176);
  g.fillStyle = '#2A2622';
  g.fillRect(204, 48, 86, 12);
  g.fillStyle = '#9A9086';
  g.fillRect(204, 74, 102, 6);
  g.fillRect(204, 88, 92, 6);
  g.fillRect(204, 102, 78, 6);
  // Right sidebar swatches
  g.fillStyle = '#22201E';
  g.fillRect(350, 16, 146, 200);
  ['#C89F7A', '#839481', '#B57B63', '#5C6778'].forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(366, 32 + i * 42, 114, 28);
  });
  // Bottom editing timeline strip
  g.fillStyle = '#22201E';
  g.fillRect(16, 230, 480, 54);
  g.fillStyle = '#8FA08A';
  g.fillRect(30, 244, 140, 12);
  g.fillStyle = '#C89B62';
  g.fillRect(180, 244, 110, 12);
  g.fillStyle = '#6E7F91';
  g.fillRect(60, 264, 210, 10);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  ART_TEX.set('mon', t);
  return t;
}

function artMap(seed) {
  const key = `art_${seed}`;
  if (ART_TEX.has(key)) return ART_TEX.get(key);
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const rnd = mulberry(90 + seed * 31);
  // Archival gallery matte border
  g.fillStyle = '#F2ECE1';
  g.fillRect(0, 0, S, S);
  const pad = 22;
  const palettes = [
    ['#E8DFD1', '#B88462', '#6C7D67', '#3E3A35'],
    ['#E5DDD0', '#6B7E8C', '#C09678', '#4A4640'],
    ['#ECE4D7', '#7F8F77', '#C39E68', '#3F3C38'],
    ['#E9E1D3', '#8D5F49', '#5A6B5C', '#34302C'],
  ];
  const pal = palettes[seed % palettes.length];
  g.fillStyle = pal[0];
  g.fillRect(pad, pad, S - pad * 2, S - pad * 2);

  // Subtle architectural / botanical print composition
  g.save();
  g.beginPath();
  g.rect(pad, pad, S - pad * 2, S - pad * 2);
  g.clip();
  for (let i = 0; i < 4; i++) {
    g.fillStyle = pal[1 + (i % 3)];
    g.globalAlpha = 0.45 + rnd() * 0.35;
    g.beginPath();
    g.arc(pad + rnd() * (S - pad * 2), pad + rnd() * (S - pad * 2), 28 + rnd() * 68, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.72;
  g.strokeStyle = pal[3];
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(pad + 26, S - pad - 24);
  g.bezierCurveTo(S * 0.42, S * 0.56, S * 0.62, S * 0.42, S - pad - 28, pad + 32);
  g.stroke();
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  ART_TEX.set(key, t);
  return t;
}

// =====================================================================
// Static Mesh Batching (keeps draw calls low while preserving flags)
// =====================================================================

function flatten(src, name) {
  const out = new THREE.Group();
  out.name = name;
  src.updateMatrixWorld(true);
  const buckets = new Map(), keep = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.keep || o.userData.floorSurface || o.userData.noShadow) { keep.push(o); return; }
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push([o.geometry, o.matrixWorld.clone()]);
  });
  for (const [matM, parts] of buckets) out.add(new THREE.Mesh(merge(parts), matM));
  for (const o of keep) {
    o.matrixWorld.decompose(o.position, o.quaternion, o.scale);
    o.removeFromParent();
    out.add(o);
  }
  return out;
}

function merge(parts) {
  const geos = parts.map(([g, m]) => {
    const x = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(x.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') x.deleteAttribute(k);
    if (!x.attributes.normal) x.computeVertexNormals();
    return x.applyMatrix4(m);
  });
  const n = geos.reduce((s, g) => s + g.attributes.position.count, 0);
  const hasUv = geos.every((g) => g.attributes.uv);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const uv = hasUv ? new Float32Array(n * 2) : null;
  let o = 0, u = 0;
  for (const g of geos) {
    const count = g.attributes.position.count;
    pos.set(g.attributes.position.array, o);
    nor.set(g.attributes.normal.array, o);
    if (uv) { uv.set(g.attributes.uv.array, u); u += count * 2; }
    o += count * 3;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}
