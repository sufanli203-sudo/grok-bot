// Floor-specific set dressing in the desk hall. Empty station slots and the
// open floor get real office furniture, so the three rooms no longer share
// one sparse layout. Groups are parented under style_media / style_library /
// style_sofa and follow those corners' visibility.
import * as THREE from 'three';

const FLOOR_RGB = [240, 235, 227];
const BOOKS = [0xECE6DA, 0xD3CABA, 0xABA294, 0x6B6762, 0x36363A, 0xBCA680, 0x7A5A48, 0x5A6A62, 0x8A6A5A];
const RUG_H = 0.011;

const MATS = {};
const TEX = {};
const GEOS = {};

function tex(name, make) {
  if (!TEX[name]) TEX[name] = make();
  return TEX[name];
}

function mat(name, color, roughness = 0.65, metalness = 0.04, extra = {}) {
  if (!MATS[name]) MATS[name] = new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...extra });
  return MATS[name];
}

function geo(name, make) {
  if (!GEOS[name]) GEOS[name] = make();
  return GEOS[name];
}

/** Build per-floor fill into the existing style groups (created if missing). */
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

// ---------------- the three floors ----------------

function fillMedia(open, g) {
  // Warm creative room: unused desk slots become storage and a pin board,
  // a clay rug breaks the floor, plants and paper sit along the window and back.
  rug(g, { kind: 'rect', x0: -6.15, z0: -2.08, x1: 1.85, z1: 0.72, r: 0.14, color: '#C9A78A', name: 'media_hall' });

  sideboard(g, -3.55, -3.72, 1.28, 0.34, 0.62, 0, 4);
  plant(g, -2.95, -3.42, 0.55, 21);
  stacks(g, -3.85, 0.64, -3.55, 3, 11);
  crate(g, -3.20, -3.48, 0.2);

  pinBoard(g, 1.48, -3.78, 0.08);
  crate(g, 1.05, -3.45, -0.15);
  plant(g, 1.95, -3.40, 0.45, 8);

  cabinet(g, -3.58, 1.95, 0.85, 0.38, 0.92, Math.PI, 3);
  stacks(g, -3.20, 0.94, 1.78, 2, 19);
  plant(g, -4.15, 1.70, 0.7, 14);

  mediaConsole(g, 1.48, 1.98, Math.PI);
  plant(g, 2.05, 1.58, 0.5, 6);

  // Slim window ledge with plants and a magazine pile (ends before tree_3).
  sideboard(g, -2.35, -5.58, 5.4, 0.28, 0.42, 0, 0);
  plant(g, -4.7, -5.55, 0.6, 3);
  plant(g, -1.4, -5.52, 0.42, 17);
  plant(g, 0.15, -5.58, 0.5, 9);
  stacks(g, -3.1, 0.44, -5.50, 4, 5);

  // Back credenza
  sideboard(g, -2.2, 5.38, 5.6, 0.36, 0.62, Math.PI, 2);
  plant(g, -4.7, 5.15, 0.85, 12);
  plant(g, 0.4, 5.20, 0.55, 22);
  frame(g, -0.6, 0.95, 5.18, Math.PI, 0.38, 0.48, 0);
  bin(g, -6.95, -4.15);
  bin(g, 1.95, 0.95);
  plant(g, -7.25, 4.35, 1.05, 4);
  plant(g, -7.20, -5.25, 0.7, 28);
}

function fillLibrary(open, g) {
  // This floor has only two desks and needs the most fill: shelves in the
  // empty grid, a reading table, archive along the window, a long back wall.
  rug(g, { kind: 'rect', x0: -6.45, z0: -2.25, x1: 2.05, z1: 0.88, r: 0.16, color: '#A7B09A', name: 'library_hall' });
  rug(g, { kind: 'rect', x0: -2.15, z0: -4.55, x1: 0.15, z1: -2.55, r: 0.1, color: '#B7B39E', name: 'library_read' });

  bookshelf(g, -6.05, -3.72, 1.32, 0, 13);
  plant(g, -5.35, -3.35, 0.45, 7);

  readingTable(g, -1.05, -3.62);
  cloneArmchair(open, g, -0.15, -4.42, -0.45);
  floorLamp(g, -1.75, -4.28);

  bookshelf(g, 1.45, -3.70, 1.22, 0, 29);
  cart(g, 2.05, -3.15, -0.4, 31);

  filing(g, -6.25, 2.00, Math.PI);
  filing(g, -5.72, 2.02, Math.PI + 0.04);
  plant(g, -6.85, 1.55, 0.6, 18);

  cart(g, -1.15, 1.95, Math.PI + 0.2, 41);
  plant(g, -0.55, 1.58, 0.5, 2);
  stacks(g, -1.45, 0.02, 1.55, 3, 44);

  bookshelf(g, 1.42, 1.98, 1.28, Math.PI, 37);

  // Window catalog run, and a tall shelf wall at the back (clear of tree_2).
  lowShelf(g, -2.4, -5.56, 5.6, 0, 51);
  bookshelf(g, -3.9, 5.36, 2.2, Math.PI, 61);
  bookshelf(g, -1.5, 5.38, 2.2, Math.PI, 71);
  bookshelf(g, 0.85, 5.34, 2.0, Math.PI, 81);
  plant(g, -5.55, 5.15, 0.9, 16);
  plant(g, 2.05, 5.10, 0.7, 25);
  plant(g, -5.15, 4.85, 0.8, 33);
  bin(g, -7.05, -4.20);
  frame(g, -7.92, 1.42, 2.38, Math.PI / 2, 0.34, 0.50, 1);
}

function fillSofa(open, g) {
  // Ops floor: a stocked tea corner, a small meeting nook, coat and printer,
  // and a few lived-in pieces around the sofa that already belongs to this room.
  rug(g, { kind: 'rect', x0: 0.55, z0: -4.45, x1: 2.25, z1: -2.55, r: 0.1, color: '#CDB39A', name: 'ops_nook' });
  rug(g, { kind: 'rect', x0: 5.55, z0: -5.35, x1: 7.55, z1: -3.85, r: 0.1, color: '#D4C4AE', name: 'ops_tea' });

  sideboard(g, -6.05, -3.72, 1.22, 0.34, 0.64, 0, 2);
  plant(g, -5.45, -3.38, 0.5, 10);
  stacks(g, -6.45, 0.66, -3.55, 2, 15);

  plant(g, -1.05, -3.55, 0.75, 20);
  bin(g, -1.55, -3.20);

  meetingNook(g, 1.48, -3.62);

  filing(g, -3.70, 1.98, Math.PI);
  plant(g, -3.15, 1.58, 0.45, 26);

  sideboard(g, 1.45, 1.98, 1.15, 0.34, 0.58, Math.PI, 1);
  plant(g, 2.00, 1.58, 0.55, 30);

  printer(g, -7.15, -5.28, Math.PI / 2);
  coatRack(g, -7.30, 4.10);
  umbrella(g, -6.85, 3.95);
  sideboard(g, -2.4, 5.38, 4.2, 0.34, 0.58, Math.PI, 1);
  plant(g, -4.3, 5.15, 0.8, 35);
  plant(g, -0.5, 5.18, 0.55, 39);
  plant(g, -7.20, -4.15, 0.65, 27);

  cooler(g, 7.42, -4.58);
  teaShelf(g, 7.12, -5.38);
  floorLamp(g, 7.52, 1.42);
  sofaTableItems(g);
  bin(g, 6.85, -3.15);
}

// ---------------- pieces ----------------

function oak() { return mat('oak', 0xC9A57C, 0.52, 0.02, { map: tex('wood', woodMap) }); }
function white() { return mat('bar_white', 0xEBE9E4, 0.62); }
function dark() { return mat('desk_dark', 0x2A2724, 0.48, 0.1); }
function black() { return mat('black', 0x1C1C1E, 0.4, 0.15); }
function steel() { return mat('steel', 0x9AA0A6, 0.32, 0.5); }
function fabric() { return mat('fabric_warm', 0xC9C5BE, 0.88, 0, { map: tex('fabric', fabricMap) }); }
function graphite() { return mat('graphite', 0x3A3A3C, 0.7); }

function add(g, geo, m, x, y, z, ry = 0, rx = 0) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, 0, 'YXZ');
  mesh.castShadow = false;
  g.add(mesh);
  return mesh;
}

function box(g, m, w, h, d, x, y, z, ry = 0) {
  return add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, ry);
}

function cyl(g, m, rT, rB, h, x, y, z, seg = 16, rx = 0) {
  return add(g, new THREE.CylinderGeometry(rT, rB, h, seg), m, x, y, z, 0, rx);
}

function shadow(g, w, d, x, z, a = 0.2) {
  const key = `sh_${w.toFixed(2)}_${d.toFixed(2)}_${a}`;
  if (!MATS[key]) {
    MATS[key] = new THREE.MeshBasicMaterial({
      name: key, color: 0xffffff, map: tex('contact', contactMap),
      transparent: true, opacity: a, depthWrite: false,
    });
  }
  const mesh = add(g, geo(`plane_${w}_${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), MATS[key], x, 0.0048, z);
  mesh.renderOrder = -1;
  mesh.userData.keep = true;
  return mesh;
}

function sideboard(g, x, z, L, D, H, yaw, doors = 2) {
  const s = group(g, x, z, yaw);
  box(s, white(), L, H - 0.06, D, 0, (H - 0.06) / 2 + 0.02, 0);
  box(s, oak(), L + 0.02, 0.03, D + 0.02, 0, H - 0.015, 0);
  box(s, black(), L - 0.06, 0.04, D - 0.08, 0, 0.02, 0);
  const n = Math.max(1, doors);
  const cw = L / n;
  for (let i = 0; i < n; i++) {
    const lx = -L / 2 + cw * (i + 0.5);
    box(s, dark(), 0.006, H - 0.16, 0.01, lx, H / 2, D / 2 + 0.002);
    box(s, black(), 0.04, 0.01, 0.01, lx + 0.12, H * 0.5, D / 2 + 0.004);
  }
  shadow(g, L + 0.1, D + 0.1, x, z, 0.2);
}

function cabinet(g, x, z, L, D, H, yaw) {
  const s = group(g, x, z, yaw);
  box(s, oak(), L, H, D, 0, H / 2, 0);
  box(s, dark(), L - 0.06, 0.012, 0.02, 0, H * 0.62, -D / 2 + 0.01);
  box(s, dark(), L - 0.06, 0.012, 0.02, 0, H * 0.38, -D / 2 + 0.01);
  box(s, black(), 0.06, 0.01, 0.012, 0, H * 0.62, -D / 2 + 0.002);
  box(s, black(), 0.06, 0.01, 0.012, 0, H * 0.38, -D / 2 + 0.002);
  shadow(g, L + 0.08, D + 0.08, x, z, 0.2);
}

function bookshelf(g, x, z, L, yaw, seed) {
  const s = group(g, x, z, yaw), D = 0.32, H = 1.28, T = 0.022;
  const rnd = mulberry(seed);
  box(s, white(), L, T, D, 0, 0.04, 0);
  box(s, oak(), L + 0.014, 0.028, D + 0.014, 0, H - 0.014, 0);
  box(s, white(), L, H - 0.08, 0.012, 0, H / 2, D / 2 - 0.006);
  const n = Math.max(1, Math.round(L / 0.85)), cw = L / n;
  for (let i = 0; i <= n; i++) box(s, white(), T, H - 0.08, D, -L / 2 + T / 2 + i * (L - T) / n, H / 2, 0);
  const levels = [0.06, 0.45, 0.84];
  for (let i = 0; i < n; i++) {
    const a = -L / 2 + i * cw + T, b = a + cw - T;
    for (const y0 of levels) {
      box(s, white(), cw - T, T, D - 0.02, (a + b) / 2, y0, 0);
      books(s, a, b, y0 + T / 2, 0.32, D, rnd);
    }
  }
  shadow(g, L + 0.1, D + 0.1, x, z, 0.22);
}

function lowShelf(g, x, z, L, yaw, seed) {
  const s = group(g, x, z, yaw), D = 0.30, H = 0.72, T = 0.02;
  const rnd = mulberry(seed);
  box(s, white(), L, H - 0.05, D, 0, (H - 0.05) / 2 + 0.02, 0);
  box(s, oak(), L + 0.016, 0.026, D + 0.016, 0, H - 0.013, 0);
  const mid = 0.36;
  box(s, white(), L - 0.04, T, D - 0.02, 0, mid, 0);
  const n = Math.max(2, Math.round(L / 0.9)), cw = L / n;
  for (let i = 0; i < n; i++) {
    const a = -L / 2 + i * cw + 0.02, b = a + cw - 0.04;
    books(s, a, b, 0.05, 0.26, D, rnd);
    books(s, a, b, mid + 0.02, 0.26, D, rnd);
  }
  shadow(g, L + 0.1, D + 0.1, x, z, 0.2);
}

function books(s, x0, x1, y0, h, D, rnd) {
  const pick = () => mat(`book_${Math.floor(rnd() * BOOKS.length)}`, BOOKS[Math.floor(rnd() * BOOKS.length)], 0.78);
  const back = -D / 2 + 0.02;
  if (rnd() < 0.18) {
    let y = y0;
    for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) {
      const t = 0.024 + rnd() * 0.014, w = 0.16 + rnd() * 0.06, d = 0.14 + rnd() * 0.05;
      box(s, pick(), w, t, d, x0 + 0.05 + w / 2 + (rnd() - 0.5) * 0.02, y + t / 2, back + d / 2, (rnd() - 0.5) * 0.12);
      y += t;
    }
    return;
  }
  const stop = x1 - 0.01 - (rnd() < 0.5 ? 0.08 + rnd() * 0.2 : 0);
  let x = x0 + 0.006 + rnd() * 0.04;
  while (true) {
    const t = 0.018 + rnd() * 0.022, bh = Math.min(h - 0.02, 0.16 + rnd() * 0.1), d = 0.14 + rnd() * 0.06;
    if (x + t > stop) break;
    box(s, pick(), t, bh, d, x + t / 2, y0 + bh / 2, back + d / 2);
    x += t + (rnd() < 0.12 ? 0.006 : 0.0016);
  }
}

function stacks(g, x, y, z, n, seed) {
  const rnd = mulberry(seed);
  const papers = [mat('paper', 0xF4F0E6, 0.85), mat('paper_cream', 0xE8E0D0, 0.85), mat('paper_grey', 0xD8D4CC, 0.85)];
  let py = y;
  for (let i = 0; i < n; i++) {
    const t = 0.008 + rnd() * 0.012, w = 0.18 + rnd() * 0.06, d = 0.13 + rnd() * 0.04;
    box(g, papers[i % 3], w, t, d, x + (rnd() - 0.5) * 0.03, py + t / 2, z, (rnd() - 0.5) * 0.22);
    py += t;
  }
}

function crate(g, x, z, yaw) {
  const m = mat('crate', 0xB89A6E, 0.7);
  box(g, m, 0.28, 0.16, 0.22, x, 0.09, z, yaw);
  box(g, dark(), 0.26, 0.01, 0.20, x, 0.165, z, yaw);
  stacks(g, x, 0.18, z, 2, Math.floor(x * 40 + z * 10));
  shadow(g, 0.34, 0.28, x, z, 0.14);
}

function filing(g, x, z, yaw) {
  const s = group(g, x, z, yaw);
  const L = 0.42, D = 0.52, H = 1.05;
  box(s, steel(), L, H, D, 0, H / 2, 0);
  for (const y of [0.22, 0.48, 0.74]) {
    box(s, dark(), L - 0.04, 0.01, 0.016, 0, y, -D / 2 + 0.01);
    box(s, black(), 0.08, 0.012, 0.012, 0, y, -D / 2 + 0.002);
  }
  shadow(g, L + 0.08, D + 0.08, x, z, 0.2);
}

function cart(g, x, z, yaw, seed) {
  const s = group(g, x, z, yaw), rnd = mulberry(seed);
  const L = 0.62, D = 0.38;
  box(s, oak(), L, 0.02, D, 0, 0.92, 0);
  box(s, oak(), L, 0.02, D, 0, 0.48, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(s, black(), 0.025, 0.92, 0.025, sx * (L / 2 - 0.04), 0.46, sz * (D / 2 - 0.04));
    cyl(s, black(), 0.03, 0.03, 0.04, sx * (L / 2 - 0.04), 0.03, sz * (D / 2 - 0.04), 10);
  }
  books(s, -L / 2 + 0.04, L / 2 - 0.04, 0.50, 0.32, D, rnd);
  stacks(s, 0.08, 0.94, 0.0, 2, seed + 3);
  shadow(g, L + 0.1, D + 0.1, x, z, 0.16);
}

function printer(g, x, z, yaw) {
  const s = group(g, x, z, yaw);
  const body = mat('printer', 0xC8CAD0, 0.4, 0.15);
  box(s, body, 0.52, 0.36, 0.48, 0, 0.26, 0);
  box(s, body, 0.46, 0.08, 0.18, 0, 0.50, -0.08);
  box(s, dark(), 0.40, 0.012, 0.28, 0, 0.45, 0.06);
  box(s, mat('panel', 0x1A1C20, 0.3), 0.16, 0.04, 0.10, 0.12, 0.48, -0.16);
  box(s, mat('paper', 0xF4F0E6, 0.85), 0.28, 0.02, 0.20, 0, 0.47, 0.22);
  shadow(g, 0.6, 0.56, x, z, 0.2);
}

function cooler(g, x, z) {
  const s = group(g, x, z, 0.15);
  box(s, white(), 0.32, 0.92, 0.32, 0, 0.47, 0);
  box(s, dark(), 0.18, 0.02, 0.08, 0, 0.72, -0.16);
  cyl(s, mat('spigot', 0x8A9096, 0.3, 0.5), 0.012, 0.012, 0.04, 0, 0.68, -0.17, 8);
  const bottle = mat('bottle_blu', 0x6A8FA8, 0.22, 0.15);
  cyl(s, bottle, 0.12, 0.13, 0.36, 0, 1.14, 0, 18);
  cyl(s, bottle, 0.045, 0.05, 0.08, 0, 1.36, 0, 12);
  cyl(s, mat('paper', 0xF4F0E6, 0.85), 0.05, 0.05, 0.02, 0, 0.22, -0.18, 10);
  shadow(g, 0.42, 0.42, x, z, 0.2);
}

function teaShelf(g, x, z) {
  const s = group(g, x, z, 0.08);
  box(s, white(), 0.42, 0.72, 0.30, 0, 0.38, 0);
  box(s, oak(), 0.44, 0.025, 0.32, 0, 0.75, 0);
  box(s, white(), 0.40, 0.016, 0.28, 0, 0.40, 0);
  cyl(s, mat('tin_a', 0x8C6A4A, 0.5), 0.04, 0.04, 0.11, -0.1, 0.82, 0.02, 12);
  cyl(s, mat('tin_b', 0x6A7A68, 0.5), 0.038, 0.038, 0.09, 0.0, 0.81, -0.04, 12);
  cyl(s, mat('mug_c', 0x7A8B7A, 0.4), 0.032, 0.028, 0.07, 0.12, 0.80, 0.04, 12);
  box(s, oak(), 0.14, 0.08, 0.10, -0.08, 0.45, 0.0);
  box(s, mat('tin_c', 0xC4B49A, 0.55), 0.12, 0.07, 0.10, 0.10, 0.445, 0.02, 0.2);
  shadow(g, 0.5, 0.38, x, z, 0.18);
}

function coatRack(g, x, z) {
  const s = group(g, x, z, 0.3);
  cyl(s, dark(), 0.08, 0.09, 0.03, 0, 0.02, 0, 12);
  cyl(s, dark(), 0.016, 0.016, 1.55, 0, 0.80, 0, 8);
  for (const a of [0.2, 1.5, 2.6, 3.9]) {
    const arm = box(s, dark(), 0.22, 0.012, 0.012, Math.cos(a) * 0.1, 1.48, Math.sin(a) * 0.1, a);
    arm.rotation.z = 0.15;
  }
  // One hanging coat, slightly askew, not a row of identical ones.
  const coat = mat('coat', 0x3A3F4A, 0.85);
  box(s, coat, 0.28, 0.55, 0.08, 0.10, 1.10, 0.02, 0.25);
  box(s, coat, 0.12, 0.28, 0.06, 0.22, 1.18, 0.02, 0.4);
  shadow(g, 0.4, 0.4, x, z, 0.16);
}

function umbrella(g, x, z) {
  const s = group(g, x, z, -0.2);
  cyl(s, mat('ceramic', 0xE4DED4, 0.55), 0.09, 0.08, 0.22, 0, 0.12, 0, 14);
  const shaft = mat('umbra', 0x2A3038, 0.4, 0.1);
  const cloth = mat('umbra_c', 0x4A5560, 0.7);
  cyl(s, shaft, 0.008, 0.008, 0.72, 0.02, 0.50, 0.01, 6, 0.12);
  add(s, new THREE.ConeGeometry(0.07, 0.10, 10), cloth, 0.06, 0.88, 0.04, 0, 0.2);
  cyl(s, shaft, 0.007, 0.007, 0.65, -0.03, 0.46, -0.01, 6, -0.18);
  shadow(g, 0.28, 0.28, x, z, 0.12);
}

function bin(g, x, z) {
  cyl(g, mat('bin', 0x4A4C4F, 0.45, 0.1), 0.09, 0.10, 0.28, x, 0.15, z, 14);
  cyl(g, dark(), 0.095, 0.095, 0.02, x, 0.30, z, 14);
  shadow(g, 0.26, 0.26, x, z, 0.14);
}

function floorLamp(g, x, z) {
  cyl(g, black(), 0.15, 0.16, 0.018, x, 0.009, z, 24);
  cyl(g, black(), 0.011, 0.011, 1.3, x, 0.668, z, 10);
  cyl(g, mat('fabric_light', 0xE2DFDA, 0.85), 0.16, 0.19, 0.26, x, 1.43, z, 28);
  shadow(g, 0.4, 0.4, x, z, 0.16);
}

function readingTable(g, x, z) {
  const s = group(g, x, z, 0.08);
  add(s, new THREE.CylinderGeometry(0.48, 0.48, 0.04, 32), oak(), 0, 0.72, 0);
  cyl(s, dark(), 0.05, 0.06, 0.70, 0, 0.35, 0, 12);
  cyl(s, dark(), 0.16, 0.16, 0.03, 0, 0.02, 0, 16);
  // Lamp and a couple of books already open on the table.
  cyl(s, dark(), 0.05, 0.06, 0.02, 0.18, 0.75, 0.10, 12);
  cyl(s, dark(), 0.01, 0.01, 0.22, 0.18, 0.86, 0.10, 8);
  add(s, new THREE.ConeGeometry(0.07, 0.07, 14, 1, true), mat('lamp_shade', 0xE8E0D4, 0.5), 0.18, 0.98, 0.10, 0, 0.3);
  box(s, mat('book_read', 0x6B6762, 0.75), 0.18, 0.02, 0.24, -0.12, 0.75, -0.04, 0.3);
  box(s, mat('paper', 0xF4F0E6, 0.85), 0.14, 0.006, 0.20, -0.10, 0.764, -0.02, 0.15);
  shadow(g, 1.05, 1.05, x, z, 0.2);
}

function meetingNook(g, x, z) {
  const s = group(g, x, z, -0.12);
  box(s, oak(), 0.95, 0.04, 0.55, 0, 0.72, 0);
  for (const sx of [-1, 1]) {
    cyl(s, dark(), 0.03, 0.03, 0.70, sx * 0.32, 0.35, 0.12, 10);
    cyl(s, dark(), 0.03, 0.03, 0.70, sx * 0.32, 0.35, -0.12, 10);
  }
  chair(s, -0.15, -0.52, 0.2);
  chair(s, 0.22, 0.50, Math.PI - 0.25);
  box(s, mat('notebook', 0x3D5A4C, 0.7), 0.14, 0.012, 0.20, 0.08, 0.746, 0.04, 0.18);
  cyl(s, mat('mug_d', 0xC97B63, 0.4), 0.032, 0.028, 0.07, -0.22, 0.78, -0.06, 12);
  shadow(g, 1.15, 0.75, x, z, 0.18);
}

function chair(g, x, z, yaw) {
  const c = group(g, x, z, yaw);
  box(c, graphite(), 0.46, 0.06, 0.44, 0, 0.43, 0.01);
  box(c, graphite(), 0.44, 0.32, 0.05, 0, 0.72, -0.20);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cyl(c, black(), 0.011, 0.011, 0.40, sx * 0.18, 0.20, sz * 0.16, 8);
  }
}

function mediaConsole(g, x, z, yaw) {
  const s = group(g, x, z, yaw);
  sideboard(s, 0, 0, 1.15, 0.36, 0.50, 0, 2);
  // A modest second screen on the console, not a neon wall.
  box(s, black(), 0.62, 0.38, 0.04, 0, 0.82, -0.02);
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.32),
    new THREE.MeshStandardMaterial({ name: 'console_screen', color: 0x1A1D22, roughness: 0.35 }),
  );
  scr.position.set(0, 0.82, -0.042);
  scr.rotation.y = Math.PI;
  s.add(scr);
  s.position.set(x, 0, z);
  s.rotation.y = yaw;
}

function pinBoard(g, x, z, yaw) {
  const s = group(g, x, z, yaw);
  box(s, oak(), 0.92, 0.72, 0.04, 0, 1.15, 0);
  box(s, dark(), 0.04, 1.15, 0.04, -0.36, 0.58, 0);
  box(s, dark(), 0.04, 1.15, 0.04, 0.36, 0.58, 0);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.66),
    new THREE.MeshBasicMaterial({ map: tex('cork', corkMap) }),
  );
  board.position.set(0, 1.15, 0.022);
  board.userData.keep = true;
  s.add(board);
  const back = board.clone();
  back.rotation.y = Math.PI;
  back.position.z = -0.022;
  back.userData.keep = true;
  s.add(back);
  shadow(g, 0.95, 0.2, x, z, 0.16);
}

function frame(g, x, y, z, yaw, w, h, seed) {
  const s = group(g, x, z, yaw);
  s.position.y = 0;
  box(s, oak(), w + 0.04, h + 0.04, 0.03, 0, y, 0);
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex(`art_${seed}`, () => artMap(seed)) }),
  );
  art.position.set(0, y, 0.016);
  art.userData.keep = true;
  s.add(art);
}

function plant(g, x, z, scale, seed) {
  const rnd = mulberry(seed);
  const potMats = [mat('pot', 0xF1EFEB, 0.58), mat('pot_clay', 0xC4A484, 0.7), mat('pot_sage', 0x8A9A86, 0.65)];
  const leafMats = [mat('leaf', 0x3F7A48, 0.72), mat('leaf_deep', 0x2E5A38, 0.74), mat('leaf_lime', 0x5B8F4E, 0.7)];
  const pot = potMats[seed % 3], leaf = leafMats[(seed + 1) % 3];
  const ph = 0.16 * scale, pr = 0.09 * scale;
  cyl(g, pot, pr, pr * 0.88, ph, x, ph / 2, z, 12);
  const kind = seed % 3;
  if (kind === 0) {
    cyl(g, leaf, 0.16 * scale, 0.03 * scale, 0.32 * scale, x, ph + 0.16 * scale, z, 8);
    cyl(g, leafMats[(seed + 2) % 3], 0.10 * scale, 0.02 * scale, 0.22 * scale, x + 0.04 * scale, ph + 0.16 * scale, z - 0.03 * scale, 7);
  } else if (kind === 1) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + rnd();
      const dx = Math.cos(a) * 0.05 * scale, dz = Math.sin(a) * 0.05 * scale;
      const h = (0.28 + rnd() * 0.18) * scale;
      cyl(g, leaf, 0.012 * scale, 0.03 * scale, h, x + dx, ph + h / 2, z + dz, 6, (rnd() - 0.5) * 0.3);
    }
  } else {
    cyl(g, leaf, 0.14 * scale, 0.04 * scale, 0.22 * scale, x, ph + 0.14 * scale, z, 8);
    for (const [dx, dz] of [[0.05, 0.03], [-0.04, 0.02], [0.01, -0.05]]) {
      cyl(g, leafMats[seed % 3], 0.07 * scale, 0.015 * scale, 0.16 * scale, x + dx * scale, ph + 0.14 * scale, z + dz * scale, 7);
    }
  }
  shadow(g, 0.28 * scale + 0.15, 0.28 * scale + 0.15, x, z, 0.14);
}

function sofaTableItems(g) {
  const x = 5.30, z = 2.40, y = 0.385;
  box(g, mat('book_read', 0x6B6762, 0.75), 0.18, 0.02, 0.24, x - 0.18, y + 0.012, z + 0.08, 0.25);
  box(g, mat('book_2', 0xBCA680, 0.75), 0.16, 0.016, 0.22, x - 0.16, y + 0.032, z + 0.06, 0.4);
  cyl(g, mat('tray', 0xD9D2C5, 0.55), 0.09, 0.08, 0.02, x + 0.16, y + 0.012, z - 0.08, 16);
  cyl(g, mat('mug', 0xF6F5F2, 0.4), 0.032, 0.028, 0.07, x + 0.16, y + 0.05, z - 0.08, 12);
  box(g, mat('paper', 0xF4F0E6, 0.85), 0.14, 0.006, 0.18, x + 0.02, y + 0.005, z + 0.16, -0.3);
}

function cloneArmchair(open, g, x, z, yaw) {
  const src = open.getObjectByName('armchair_1');
  if (!src) return;
  const a = src.clone(true);
  a.traverse((o) => { if (o.name) o.name = 'dress_' + o.name; if (o.isMesh) o.userData.keep = true; });
  a.position.set(x, 0, z);
  a.rotation.set(0, yaw, 0);
  g.add(a);
  shadow(g, 0.95, 0.9, x, z, 0.2);
}

function group(parent, x, z, yaw) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  parent.add(g);
  return g;
}

function rug(g, spec) {
  const cx = (spec.x0 + spec.x1) / 2, cz = (spec.z0 + spec.z1) / 2;
  const w = spec.x1 - spec.x0, d = spec.z1 - spec.z0;
  const map = rugMap(spec);
  const matR = new THREE.MeshBasicMaterial({ name: `style_rug_${spec.name}`, map, transparent: true, depthWrite: false });
  const m = add(g, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), matR, cx, RUG_H, cz);
  m.userData.bakedName = `style_rug_${spec.name}`;
  m.userData.keep = true;
  m.renderOrder = -1;
  // A thin felt edge so the rug has a bit of thickness.
  const edge = mat(`rug_edge_${spec.name}`, 0x8A7A68, 1, 0);
  const t = 0.012;
  box(g, edge, w, t, t, cx, t / 2, spec.z0);
  box(g, edge, w, t, t, cx, t / 2, spec.z1);
  box(g, edge, t, t, d, spec.x0, t / 2, cz);
  box(g, edge, t, t, d, spec.x1, t / 2, cz);
}

function rugMap(spec) {
  const ppm = 96;
  const W = Math.max(16, Math.round((spec.x1 - spec.x0) * ppm));
  const H = Math.max(16, Math.round((spec.z1 - spec.z0) * ppm));
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = spec.color;
  g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H), data = img.data, rnd = mulberry(hash(spec.name));
  for (let y = 0, i = 0; y < H; y++) {
    for (let x = 0; x < W; x++, i += 4) {
      const weave = ((x & 1) ? 5 : -3) + ((y & 1) ? -2 : 4);
      const v = weave + (rnd() - 0.5) * 7;
      data[i] += v; data[i + 1] += v; data[i + 2] += v;
      // Rounded-rect alpha so the rug is not a sharp rectangle.
      const u = x / (W - 1), vv = y / (H - 1);
      const px = Math.abs(u - 0.5) * 2, pz = Math.abs(vv - 0.5) * 2;
      const r = 0.06;
      let a = 1;
      const ex = (px - (1 - r)) / r, ez = (pz - (1 - r)) / r;
      if (ex > 0 && ez > 0) a = Math.max(0, 1 - Math.hypot(ex, ez));
      else if (ex > 0) a = Math.max(0, 1 - ex);
      else if (ez > 0) a = Math.max(0, 1 - ez);
      data[i + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(0,0,0,0.08)';
  g.lineWidth = 2;
  const inset = 0.16 * ppm;
  roundRectPath(g, inset, inset, W - inset * 2, H - inset * 2, 8);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function corkMap() {
  const W = 512, H = 384;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#C9A678';
  g.fillRect(0, 0, W, H);
  const rnd = mulberry(77);
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (rnd() - 0.5) * 28;
    d[i] += v; d[i + 1] += v * 0.85; d[i + 2] += v * 0.55;
  }
  g.putImageData(img, 0, 0);
  // Paper scraps, no readable Latin text. One small 选题 label.
  const scraps = [
    ['#F4F0E6', 40, 50, 90, 70, -8],
    ['#E8D5C4', 160, 40, 80, 64, 6],
    ['#DCE4D4', 300, 80, 100, 70, -4],
    ['#F0E4C8', 70, 180, 110, 80, 10],
    ['#E6D8D0', 250, 200, 95, 75, -12],
    ['#D4C8B8', 380, 160, 70, 90, 5],
  ];
  for (const [col, x, y, w, h, rot] of scraps) {
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate(rot * Math.PI / 180);
    g.fillStyle = col;
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.08)';
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.restore();
  }
  g.fillStyle = '#2A2724';
  g.font = '700 36px "Noto Sans SC", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('选题', 256, 40);
  const pins = [[70, 55], [195, 48], [345, 90], [120, 190], [290, 210], [410, 170]];
  for (const [x, y] of pins) {
    g.fillStyle = ['#C45C4A', '#4A6A8A', '#C4A24A', '#5A7A5A'][Math.floor(rnd() * 4)];
    g.beginPath();
    g.arc(x, y, 5, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function artMap(seed) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const rnd = mulberry(90 + seed * 17);
  const palettes = [
    ['#EDE6DA', '#C9A57C', '#8A9A86', '#6B6762'],
    ['#E8E4DC', '#8E9DB1', '#C79F89', '#ABA294'],
    ['#F2EEE6', '#9CAA93', '#CDB27F', '#5A5A58'],
  ];
  const pal = palettes[seed % palettes.length];
  g.fillStyle = pal[0];
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = pal[1 + (i % (pal.length - 1))];
    g.globalAlpha = 0.35 + rnd() * 0.35;
    const w = 40 + rnd() * 140, h = 30 + rnd() * 120;
    g.beginPath();
    g.ellipse(rnd() * S, rnd() * S, w, h, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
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
  for (let i = 0; i < 80; i++) {
    const x = rnd() * s, w = 2 + rnd() * 16;
    g.fillStyle = rnd() < 0.5 ? `rgba(90,55,25,${0.04 + rnd() * 0.07})` : `rgba(255,230,190,${0.04 + rnd() * 0.06})`;
    g.beginPath();
    g.ellipse(x, s / 2, w, s * 0.85, (rnd() - 0.5) * 0.08, 0, Math.PI * 2);
    g.fill();
  }
  const img = g.getImageData(0, 0, s, s), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (rnd() - 0.5) * 10;
    d[i] += v; d[i + 1] += v * 0.9; d[i + 2] += v * 0.7;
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
  for (let y = 0, i = 0; y < s; y++) for (let x = 0; x < s; x++, i += 4) {
    const v = ((x & 1) ? 6 : -3) + ((y & 1) ? -3 : 5) + (rnd() - 0.5) * 8;
    d[i] += v; d[i + 1] += v; d[i + 2] += v;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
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

function flatten(src, name) {
  const out = new THREE.Group();
  out.name = name;
  src.updateMatrixWorld(true);
  const buckets = new Map(), keep = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.keep) { keep.push(o); return; }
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

function roundRectPath(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
