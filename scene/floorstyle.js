// Per-floor lounge corners & subtle accent materials on top of floor_open.
// Upgraded to use shared tactile PBR woods, woven fabrics, brushed brass, warm glowing floor lamps,
// and real shadow-receiving woven rugs that integrate with the full-room PBR architectural floors.
import * as THREE from 'three';
import { layoutForFloor } from '../data/office-plan.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getMaterials, makeWovenRug, makeContactShadow, buildBotanicalPlant, mulberry } from './materials.js';

// Muted editorial wool-and-ceramic accents (sRGB)
export const ACCENTS = ['#8F9E86', '#7A9692', '#8290A2', '#9992AB', '#B18E98', '#BC8D75', '#C2A36E'];
export const LAYOUTS = ['sofa', 'media', 'library', 'meeting'];

const GLB_LOUNGE = ['sofa', 'armchair_1', 'armchair_2', 'coffee_table'];
const BOOKS = ['#E5DDD0', '#C9BEAC', '#9B9080', '#5E5850', '#34322F', '#B39369', '#774F3B', '#4D5F55', '#876352'];
const WHITE = new THREE.Color(1, 1, 1);

// ---------------- which floor gets what ----------------

export function floorStyles(floors) {
  const used = new Set(), out = new Map();
  floors.forEach((f, i) => {
    let k = hash(f.id) % ACCENTS.length;
    if (floors.length <= ACCENTS.length) while (used.has(k)) k = (k + 1) % ACCENTS.length;
    used.add(k);
    out.set(f.id, { accent: ACCENTS[k], layout: layoutForFloor(f) || LAYOUTS[i % LAYOUTS.length] });
  });
  return out;
}

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// ---------------- on an instance ----------------

const targets = new WeakMap();

function collect(obj) {
  const t = { layouts: new Map(), glb: [], mats: [] };
  obj.traverse((o) => {
    const m = /^style_(sofa|media|library|meeting)$/.exec(o.name);
    if (m) t.layouts.set(m[1], o);
    if (GLB_LOUNGE.includes(o.name)) t.glb.push(o);
    if (o.isMesh) for (const mat of [].concat(o.material)) if (mat.userData?.accent && !t.mats.includes(mat)) t.mats.push(mat);
  });
  return t;
}

export function applyFloorStyle(obj, style) {
  if (!targets.has(obj)) targets.set(obj, collect(obj));
  const t = targets.get(obj);
  for (const [name, g] of t.layouts) g.visible = name === style.layout;
  for (const o of t.glb) o.visible = style.layout === 'sofa';
  const c = new THREE.Color(style.accent);
  for (const m of t.mats) tint(m, m.userData.accent, c);
}

export function styleObjects(obj) {
  if (!targets.has(obj)) targets.set(obj, collect(obj));
  const t = targets.get(obj);
  return [...t.layouts.values(), ...t.glb];
}

function tint(m, role, accent) {
  switch (role) {
    case 'fabric': m.color.copy(accent).multiplyScalar(0.88); break;
    case 'book': m.color.copy(accent).multiplyScalar(0.76); break;
    case 'screen': m.color.copy(accent).lerp(WHITE, 0.25).multiplyScalar(0.94); break;
    default: m.color.copy(accent);
  }
}

// ---------------- building the template ----------------

export function buildFloorStyles(open, lounges) {
  if (GLB_LOUNGE.some((n) => !open.getObjectByName(n)) || lounges.slice(0, 5).some((s) => !s)) return null;
  const k = new Kit(open);
  accentPot(k, open);
  sofaExtras(k, open);
  const layouts = { sofa: lounges.slice(0, 5).map((s) => ({ pos: s.pos.clone(), yaw: s.yaw })) };
  layouts.media = corner(k, open, 'media', mediaCorner);
  layouts.library = corner(k, open, 'library', libraryCorner);
  layouts.meeting = corner(k, open, 'meeting', meetingCorner);
  return { layouts };
}

// PBR floors & rugs are physically lit at night by daylight.js practical lights; no unlit night patch swaps needed.
export function styleNightMaps() {
  return new Map();
}

class Kit {
  constructor(open) {
    this.open = open;
    this.P = getMaterials();
    this.made = new Map();
  }

  accent(role, baseMat = this.P.boucle, props = {}) {
    const key = `accent_${role}`;
    if (!this.made.has(key)) {
      const m = baseMat.clone();
      m.name = key;
      m.userData = { accent: role };
      Object.assign(m, props);
      this.made.set(key, m);
    }
    return this.made.get(key);
  }

  plain(name, color, roughness = 0.76) {
    if (!this.made.has(name)) this.made.set(name, new THREE.MeshStandardMaterial({ name, color, roughness }));
    return this.made.get(name);
  }

  add(parent, geo, mat, x, y, z, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz, 'YXZ');
    parent.add(m);
    return m;
  }

  rbox(w, h, d, r) {
    return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  }

  group(parent, x, z, yaw = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    parent.add(g);
    return g;
  }
}

function corner(k, open, name, build) {
  const g = new THREE.Group();
  g.name = `style_${name}`;
  g.visible = false;
  const seats = build(k, g);
  open.add(g);
  return seats.map(([x, y, z, yaw]) => ({ pos: new THREE.Vector3(x, y, z), yaw }));
}

// ---------------- the four lounge corners ----------------

// 3F 运营 (sofa): plush circular woven wool rug + bouclé cushions + draped throw + grounded shadows under GLB sofa/chairs.
function sofaExtras(k, open) {
  const P = k.P;
  const g = new THREE.Group();
  g.name = 'style_sofa';
  const sofa = open.getObjectByName('sofa');
  const sp = sofa.position;

  // Tailored bouclé throw cushions fitted relative to the actual sofa bounds
  open.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(open.matrixWorld).invert();
  const sbox = new THREE.Box3();
  sofa.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const tb = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(invRoot, o.matrixWorld));
    sbox.union(tb);
  });
  const sc = sbox.isEmpty() ? sp : sbox.getCenter(new THREE.Vector3());
  const sw = sbox.isEmpty() ? 2.7 : (sbox.max.x - sbox.min.x);
  const halfW = sw * 0.41;

  const cushion = k.rbox(0.42, 0.40, 0.14, 0.065);
  k.add(g, cushion, k.accent('fabric', P.boucle), sc.x - halfW, 0.655, sc.z - 0.14, 0.24, -0.28);
  k.add(g, cushion, P.clayFab, sc.x + halfW, 0.655, sc.z - 0.14, -0.24, -0.28);
  k.add(g, k.rbox(0.36, 0.34, 0.12, 0.055), P.linen, sc.x - halfW * 0.64, 0.63, sc.z - 0.18, 0.12, -0.24);

  // Folded woven throw blanket over the right armrest
  const armX = sbox.isEmpty() ? sp.x + 1.24 : sbox.max.x - 0.12;
  const armY = sbox.isEmpty() ? 0.78 : Math.min(0.84, sbox.max.y * 0.82);
  k.add(g, k.rbox(0.32, 0.055, 0.68, 0.025), P.sageFab, armX, armY, sc.z + 0.02, 0.06, 0, -0.05);
  k.add(g, k.rbox(0.055, 0.38, 0.64, 0.02), P.sageFab, armX + 0.14, armY - 0.20, sc.z + 0.02, 0.04, 0, -0.08);

  // Circular textured wool lounge rug centered under the GLB sofa & coffee table
  const roundRug = buildRoundWoolRug(2.20, 5.30, 2.28, '#D8CFC2', '#B7AA98');
  g.add(roundRug);

  // Soft contact shadows under the GLB lounge pieces
  g.add(makeContactShadow(sw + 0.2, 1.15, sc.x, sc.z, 0.26, 0.019));
  g.add(makeContactShadow(1.45, 1.45, 5.30, 2.40, 0.22, 0.019));

  open.add(g);
}

function buildRoundWoolRug(radius, cx, cz, baseHex, ringHex) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, S, S);
  const rnd = mulberry(808);
  const img = g.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0, i = 0; y < S; y++) {
    for (let x = 0; x < S; x++, i += 4) {
      const dx = x - S / 2, dy = y - S / 2;
      const r = Math.hypot(dx, dy);
      const braid = Math.sin(r * 0.65) * 6;
      const v = braid + (rnd() - 0.5) * 11;
      d[i] = Math.max(0, Math.min(255, d[i] + v));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.95));
    }
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = ringHex;
  g.lineWidth = 4;
  g.beginPath();
  g.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(S / 2, S / 2, S * 0.41, 0, Math.PI * 2);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const mat = new THREE.MeshStandardMaterial({
    name: 'pbr_round_wool_rug',
    map: tex,
    bumpMap: getMaterials().boucle.bumpMap,
    bumpScale: 0.015,
    roughness: 0.94,
    metalness: 0.0,
  });

  const grp = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.015, 0.016, 64), mat);
  disc.position.set(cx, 0.012, cz);
  disc.userData.floorSurface = true;
  disc.userData.keep = true;
  grp.add(disc);
  grp.add(makeContactShadow(radius * 2.12, radius * 2.12, cx, cz, 0.18, 0.0052));
  return grp;
}

// 1F 发文 (media): editorial screening corner with fluted walnut credenza, studio reference monitor,
// acoustic studio speaker monitors, warm woven rug, armchairs & oak bench.
function mediaCorner(k, g) {
  const P = k.P;
  const cx = 3.48, cz = 2.45, L = 2.75, D = 0.46, H = 0.48;

  // Fluted walnut & travertine media credenza
  k.add(g, k.rbox(D - 0.08, 0.06, L - 0.14, 0.01), P.obsidian, cx, 0.03, cz);
  k.add(g, k.rbox(D, H - 0.09, L, 0.012), P.walnut, cx, 0.06 + (H - 0.09) / 2, cz);
  k.add(g, k.rbox(D + 0.03, 0.032, L + 0.03, 0.008), P.travertine, cx, H - 0.016, cz);
  // Subtle vertical slats & brass pulls on front face (+X)
  for (let i = -8; i <= 8; i++) {
    k.add(g, new THREE.BoxGeometry(0.012, H - 0.14, 0.025), P.smokedOak, cx + D / 2 + 0.004, 0.06 + (H - 0.09) / 2, cz + i * 0.145);
  }
  for (const dz of [-0.55, 0.55]) {
    k.add(g, new THREE.BoxGeometry(0.016, 0.016, 0.12), P.brass, cx + D / 2 + 0.012, H - 0.12, cz + dz);
  }
  g.add(makeContactShadow(D + 0.25, L + 0.25, cx, cz, 0.26));

  // Large framed editorial screening display
  const sw = 1.98, sh = 1.12, sy = H + 0.18 + sh / 2, px = cx - 0.02;
  k.add(g, k.rbox(0.24, 0.014, 0.48, 0.006), P.obsidian, px, H + 0.007, cz);
  k.add(g, k.rbox(0.04, 0.20, 0.12, 0.01), P.obsidian, px - 0.02, H + 0.10, cz);
  k.add(g, k.rbox(0.036, sh + 0.044, sw + 0.044, 0.01), P.obsidian, px, sy, cz);
  const screen = new THREE.MeshBasicMaterial({ name: 'accent_screen', map: screenTexture(), toneMapped: false });
  screen.userData = { accent: 'screen' };
  k.add(g, new THREE.PlaneGeometry(sw, sh).rotateY(Math.PI / 2), screen, px + 0.019, sy, cz);

  // Pair of compact studio reference audio monitors flanking the screen on the credenza
  for (const sz of [-1.16, 1.16]) {
    k.add(g, k.rbox(0.18, 0.26, 0.16, 0.012), P.obsidian, cx + 0.02, H + 0.13, cz + sz);
    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 16), P.brass);
    woofer.rotation.z = Math.PI / 2;
    woofer.position.set(cx + 0.112, H + 0.09, cz + sz);
    g.add(woofer);
    const tweeter = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 14), P.steel);
    tweeter.rotation.z = Math.PI / 2;
    tweeter.position.set(cx + 0.112, H + 0.19, cz + sz);
    g.add(tweeter);
  }

  // Two armchairs turned toward the screen + upholstered bench
  const seats = [];
  for (const z of [1.75, 3.3]) {
    const x = 5.15, yaw = Math.atan2(cx - x, cz - z);
    armchair(k, g, x, z, yaw);
    seats.push(seatAt(x, z, yaw, 0.48, 0.05));
  }
  bench(k, g, 6.0, 0.5, 2.5, 0, P.oak, P.boucle);

  // Warm terracotta-ochre ribbed bouclé studio rug
  g.add(makeWovenRug({
    name: 'media_lounge', x0: 3.92, z0: 0.08, x1: 7.62, z1: 4.22,
    base: '#C4A58C', accent: '#9D7358', border: '#846049', pattern: 'boucle',
  }));

  return [[5.15, 0.46, 0.5, 0], [6.0, 0.46, 0.5, 0], [6.85, 0.46, 0.5, 0], ...seats];
}

// 2F 调研 (library): warm walnut L-shaped bookcases, leather-cushioned reading bench,
// reading armchair + brass/linen glowing floor lamp + bouclé ottoman + heritage kilim carpet.
function libraryCorner(k, g) {
  const P = k.P;
  const rnd = mulberry(11);
  shelf(k, g, (3.12 + 7.35) / 2, 0.27, 7.35 - 3.12, 0, rnd);
  shelf(k, g, 3.30, (0.45 + 3.75) / 2, 3.75 - 0.45, Math.PI / 2, rnd);
  bench(k, g, 3.97, 2.15, 2.45, Math.PI / 2, P.walnut, P.leather);

  const cx = 6.68, cz = 2.85, yaw = -0.69;
  armchair(k, g, cx, cz, yaw);
  floorLamp(k, g, 7.36, 2.08);
  ottoman(k, g, 5.75, 3.72);

  // Sculpted stoneware vase & botanical planter on the long walnut library credenza
  buildBotanicalPlant(g, { x: 6.72, y: 0.78, z: 0.27, scale: 0.72, seed: 31, kind: 'calathea', potStyle: 'ceramicClay', shadow: false });
  const vase = new THREE.LatheGeometry([[0, 0], [0.052, 0], [0.072, 0.06], [0.068, 0.14], [0.032, 0.23], [0.03, 0.27], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  k.add(g, vase, P.ceramicCream, 4.18, 0.78, 0.26);
  const vase2 = new THREE.LatheGeometry([[0, 0], [0.04, 0], [0.055, 0.05], [0.045, 0.13], [0.025, 0.17], [0, 0.17]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
  k.add(g, vase2, P.ceramicSage, 4.36, 0.78, 0.29);

  // Rich heritage woven kilim-inspired study rug
  g.add(makeWovenRug({
    name: 'library_lounge', x0: 4.10, z0: 0.75, x1: 7.55, z1: 4.25,
    base: '#9E8A72', accent: '#6F4F3B', border: '#4A5546', pattern: 'kilim',
  }));

  return [[3.97, 0.46, 1.3, Math.PI / 2], [3.97, 0.46, 2.15, Math.PI / 2], [3.97, 0.46, 3.0, Math.PI / 2], seatAt(cx, cz, yaw, 0.48, 0.05), [5.75, 0.41, 3.72, 0.3]];
}

// Meeting corner fallback: sculpted walnut racetrack table, tailored chairs, braided wool rug
function meetingCorner(k, g) {
  const P = k.P;
  const cx = 5.55, cz = 2.05, L = 2.4, W = 1.1, top = 0.74;
  const geo = new THREE.ExtrudeGeometry(roundRect(L, W, W / 2), { depth: 0.028, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 16 });
  geo.rotateX(Math.PI / 2);
  k.add(g, geo, P.walnut, cx, top - 0.006, cz);
  for (const s of [-1, 1]) {
    k.add(g, new THREE.CylinderGeometry(0.055, 0.07, top - 0.05, 20), P.obsidian, cx + s * 0.62, (top - 0.05) / 2 + 0.012, cz);
    k.add(g, k.rbox(0.14, 0.024, 0.74, 0.01), P.brass, cx + s * 0.62, 0.012, cz);
  }
  g.add(makeContactShadow(L + 0.3, W + 0.3, cx, cz, 0.24));

  const seats = [];
  for (const x of [cx - 0.8, cx, cx + 0.8]) { chair(k, g, x, cz - W / 2 - 0.47, 0); seats.push([x, 0.47, cz - W / 2 - 0.47, 0]); }
  chair(k, g, cx - L / 2 - 0.5, cz, Math.PI / 2); seats.push([cx - L / 2 - 0.5, 0.47, cz, Math.PI / 2]);
  chair(k, g, cx + L / 2 + 0.5, cz, -Math.PI / 2); seats.push([cx + L / 2 + 0.5, 0.47, cz, -Math.PI / 2]);
  for (const x of [cx - 0.42, cx + 0.42]) chair(k, g, x, cz + W / 2 + 0.3, Math.PI);

  g.add(makeWovenRug({
    name: 'meeting_lounge', x0: 3.35, z0: 0.42, x1: 7.75, z1: 3.68,
    base: '#C9C0B2', accent: '#A69885', border: '#8A7E6E', pattern: 'jute',
  }));
  return seats;
}

// ---------------- upgraded furniture pieces ----------------

function seatAt(x, z, yaw, y, fwd) {
  return [x + Math.sin(yaw) * fwd, y, z + Math.cos(yaw) * fwd, yaw];
}

function armchair(k, g, x, z, yaw) {
  const a = k.open.getObjectByName('armchair_1').clone(true);
  a.position.set(x, 0, z);
  a.rotation.set(0, yaw, 0);
  g.add(a);
  g.add(makeContactShadow(1.08, 1.04, x, z, 0.24, 0.018));
}

function bench(k, g, x, z, L, yaw, woodMat, cushionMat) {
  const P = k.P;
  const b = k.group(g, x, z, yaw), D = 0.48;
  k.add(b, k.rbox(L, 0.04, D, 0.014), woodMat, 0, 0.32, 0);
  k.add(b, k.rbox(L - 0.04, 0.115, D - 0.04, 0.05), cushionMat, 0, 0.395, 0);
  const leg = new THREE.CylinderGeometry(0.017, 0.013, 0.305, 12);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lx = sx * (L / 2 - 0.10), lz = sz * (D / 2 - 0.08);
    k.add(b, leg, P.obsidian, lx, 0.1525, lz);
    k.add(b, new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), P.brass, lx, 0.015, lz);
  }
  const sw = Math.abs(Math.cos(yaw)) > 0.5 ? L + 0.16 : D + 0.16;
  const sd = Math.abs(Math.cos(yaw)) > 0.5 ? D + 0.16 : L + 0.16;
  g.add(makeContactShadow(sw, sd, x, z, 0.20, 0.018));
}

function chair(k, g, x, z, yaw) {
  const P = k.P;
  const c = k.group(g, x, z, yaw);
  k.add(c, k.rbox(0.48, 0.07, 0.46, 0.03), P.woolDark, 0, 0.43, 0.01);
  k.add(c, k.rbox(0.46, 0.33, 0.055, 0.024), P.woolDark, 0, 0.73, -0.215, 0, -0.1);
  const leg = new THREE.CylinderGeometry(0.012, 0.010, 0.395, 10);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(c, leg, P.obsidian, sx * 0.2, 0.1975, sz * 0.18);
  const post = new THREE.CylinderGeometry(0.009, 0.009, 0.16, 8);
  for (const sx of [-1, 1]) k.add(c, post, P.obsidian, sx * 0.18, 0.54, -0.205);
  g.add(makeContactShadow(0.58, 0.58, x, z, 0.18, 0.018));
}

function shelf(k, g, x, z, L, yaw, rnd) {
  const P = k.P;
  const s = k.group(g, x, z, yaw), D = 0.38, H = 0.78, T = 0.024;
  k.add(s, k.rbox(L - 0.06, 0.055, D - 0.06, 0.008), P.obsidian, 0, 0.028, -0.015);
  k.add(s, k.rbox(L, T, D, 0.004), P.walnut, 0, 0.055 + T / 2, 0);
  k.add(s, k.rbox(L + 0.018, 0.032, D + 0.018, 0.008), P.walnut, 0, H - 0.016, 0);
  k.add(s, k.rbox(L, H - 0.08, 0.014, 0.003), P.smokedOak, 0, 0.055 + (H - 0.08) / 2, -D / 2 + 0.007);
  const n = Math.max(1, Math.round(L / 0.82)), cw = L / n;
  for (let i = 0; i <= n; i++) k.add(s, k.rbox(T, H - 0.08, D, 0.004), P.walnut, -L / 2 + T / 2 + i * (L - T) / n, 0.055 + (H - 0.08) / 2, 0);
  const mid = 0.055 + T + (H - 0.08 - T) / 2;
  k.add(s, k.rbox(L - T, T, D - 0.015, 0.004), P.walnut, 0, mid, 0.0075);
  for (let i = 0; i < n; i++) {
    const a = -L / 2 + i * cw + T, b = a + cw - T;
    books(k, s, a, b, 0.055 + T, mid - T / 2 - (0.055 + T), D, rnd);
    books(k, s, a, b, mid + T / 2, H - 0.032 - (mid + T / 2), D, rnd);
  }
  const sw = Math.abs(Math.cos(yaw)) > 0.5 ? L + 0.16 : D + 0.16;
  const sd = Math.abs(Math.cos(yaw)) > 0.5 ? D + 0.16 : L + 0.16;
  g.add(makeContactShadow(sw, sd, x, z, 0.24));
}

function books(k, s, x0, x1, y0, h, D, rnd) {
  const pick = () => (rnd() < 0.12 ? k.accent('book', k.P.linen, { roughness: 0.78 }) : k.plain(`book_${Math.floor(rnd() * BOOKS.length)}`, BOOKS[Math.floor(rnd() * BOOKS.length)]));
  const back = -D / 2 + 0.022;
  if (rnd() < 0.18) {
    let y = y0;
    for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) {
      const t = 0.026 + rnd() * 0.014, w = 0.20 + rnd() * 0.05, d = 0.16 + rnd() * 0.05;
      k.add(s, new THREE.BoxGeometry(w, t, d), pick(), x0 + 0.04 + w / 2 + (rnd() - 0.5) * 0.02, y + t / 2, back + d / 2, (rnd() - 0.5) * 0.12);
      y += t;
    }
    return;
  }
  const stop = x1 - 0.01 - (rnd() < 0.5 ? 0.08 + rnd() * 0.26 : 0);
  let x = x0 + 0.008 + rnd() * 0.04;
  while (true) {
    const t = 0.02 + rnd() * 0.024, bh = Math.min(h - 0.025, 0.18 + rnd() * 0.11), d = 0.16 + rnd() * 0.07;
    if (x + t > stop) break;
    k.add(s, new THREE.BoxGeometry(t, bh, d), pick(), x + t / 2, y0 + bh / 2, back + d / 2);
    x += t + (rnd() < 0.12 ? 0.006 : 0.0015);
  }
}

// Warm architectural brass & pleated-linen floor lamp with glowing warm bulb
function floorLamp(k, g, x, z) {
  const P = k.P;
  k.add(g, new THREE.CylinderGeometry(0.15, 0.165, 0.024, 28), P.travertine, x, 0.012, z);
  k.add(g, new THREE.CylinderGeometry(0.012, 0.012, 1.32, 10), P.brass, x, 0.024 + 0.66, z);
  const shade = k.add(g, new THREE.CylinderGeometry(0.15, 0.20, 0.28, 32, 1, true), P.lampShadeWarm, x, 1.44, z);
  shade.userData.noShadow = true;
  const bulb = k.add(g, new THREE.SphereGeometry(0.052, 12, 10), P.lampBulbWarm, x, 1.41, z);
  bulb.userData.noShadow = true;
  g.add(makeContactShadow(0.42, 0.42, x, z, 0.20, 0.018));
}

function ottoman(k, g, x, z) {
  const P = k.P;
  const prof = [[0, 0], [0.27, 0], [0.295, 0.02], [0.31, 0.12], [0.31, 0.30], [0.295, 0.375], [0.26, 0.405], [0, 0.41]];
  k.add(g, new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 32), k.accent('fabric', P.boucle), x, 0, z);
  k.add(g, new THREE.CylinderGeometry(0.28, 0.28, 0.025, 28), P.walnut, x, 0.0125, z);
  g.add(makeContactShadow(0.72, 0.72, x, z, 0.22, 0.018));
}

function accentPot(k, open) {
  const tree = open.getObjectByName('tree_1');
  if (!tree) return;
  tree.traverse((o) => {
    if (o.isMesh && (o.material.name === 'pot_white' || o.material.name === 'pbr_ceramic_cream')) {
      o.material = k.accent('pot', k.P.ceramicCream);
    }
  });
}

// Quiet editorial warm sunset/horizon photograph on the 1F media monitor
function screenTexture() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 360;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, '#1D1B1A'); sky.addColorStop(0.65, '#7E7266'); sky.addColorStop(1, '#C5AE92');
  g.fillStyle = sky; g.fillRect(0, 0, 640, 360);
  const sun = g.createRadialGradient(410, 208, 0, 410, 208, 150);
  sun.addColorStop(0, 'rgba(255,244,224,0.95)'); sun.addColorStop(0.14, 'rgba(255,220,170,0.65)'); sun.addColorStop(1, 'rgba(255,200,140,0)');
  g.fillStyle = sun; g.fillRect(0, 0, 640, 360);
  const ridges = [[0.60, '#5E534A', '#443C36', 0.05], [0.71, '#3D3530', '#292420', 0.07], [0.83, '#221E1B', '#141210', 0.05]];
  ridges.forEach(([y0, c0, c1, a], i) => {
    const gr = g.createLinearGradient(0, 360 * y0, 0, 360);
    gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, 360);
    for (let x = 0; x <= 640; x += 8) g.lineTo(x, 360 * (y0 + a * Math.sin(x / 640 * Math.PI * (1.3 + i * 0.7) + i * 1.9) + a * 0.4 * Math.sin(x / 640 * Math.PI * 4.1 + i)));
    g.lineTo(640, 360);
    g.closePath();
    g.fill();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -h / 2);
  s.lineTo(x, -h / 2); s.absarc(x, -y, r, -Math.PI / 2, 0, false);
  s.lineTo(w / 2, y); s.absarc(x, y, r, 0, Math.PI / 2, false);
  s.lineTo(-x, h / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w / 2, -y); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
