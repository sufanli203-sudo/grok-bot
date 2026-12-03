// 100% custom-built Japanese-Nordic Architectural Courtyard & Glass Conservatory Studio ("木漏れ日庭院花房").
// Zero external GLB dependencies: sculpted floating garden island, three sunlit architectural wings
// (发文木屋工坊 / 调研静谧书房 / 运营玻璃花房), central raked-gravel garden, koi lily pond,
// swaying blush-maple & olive trees, stone garden lanterns, and catenary courtyard fairy string lights.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getPalette, worldUvBox, makeSoftShadow, bookMat, buildPottedPlant, mulberry } from './palette.js';

function addM(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz, 'YXZ');
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function box(parent, mat, w, h, d, x, y, z, tile = 2.4, cast = true, recv = true) {
  return addM(parent, worldUvBox(w, h, d, tile), mat, x, y, z, 0, 0, 0, cast, recv);
}

function rbox(parent, mat, w, h, d, x, y, z, r = 0.04, ry = 0, cast = true, recv = true) {
  const rad = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  return addM(parent, new RoundedBoxGeometry(w, h, d, 3, rad), mat, x, y, z, 0, ry, 0, cast, recv);
}

function cyl(parent, mat, rt, rb, h, x, y, z, seg = 16, cast = true, recv = true) {
  return addM(parent, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, 0, 0, 0, cast, recv);
}

/**
 * Builds the entire Courtyard Studio Estate and returns { root, wings, lounges, screenMats, swayNodes, koiList, nightLights, pondMesh }.
 */
export function buildEstate() {
  const P = getPalette();
  const root = new THREE.Group();
  root.name = 'atelier_estate';

  const screenMats = new Map(); // deskKey -> laptop screen MeshStandardMaterial
  const swayNodes = [];         // { obj, phase, amp }
  const koiList = [];           // { obj, cx, cz, rx, rz, speed, phase }
  const nightLights = [];       // PointLights for dusk/night practical glow

  // =========================================================================
  // 1. Floating Sculpted Garden Island Base & Raked Gravel Courtyard
  // =========================================================================
  // Rounded warm pale limestone architectural plinth base
  rbox(root, P.limestone, 21.8, 0.56, 17.8, 0, -0.34, 0, 0.24, 0, false, true);
  // Subtle recessed dark-earth shadow trim beneath plinth
  rbox(root, P.timberDark, 21.0, 0.14, 17.0, 0, -0.66, 0, 0.16, 0, false, false);
  // Soft sage-moss garden terrace top
  rbox(root, P.mossTurf, 21.4, 0.08, 17.4, 0, -0.02, 0, 0.18, 0, false, true);

  // Central raked pale gravel courtyard (枯山水庭院) with limestone edging
  box(root, P.rakedGravel, 10.6, 0.035, 9.6, -2.0, 0.025, 2.8, 3.0, false, true);
  // Slim limestone courtyard border curbs
  box(root, P.limestone, 10.72, 0.06, 0.10, -2.0, 0.035, 7.62, 2.0, true, true);
  box(root, P.limestone, 0.10, 0.06, 9.72, -7.32, 0.035, 2.8, 2.0, true, true);

  // Organic pale limestone stepping stones weaving between all 3 wings & garden pond
  const stones = [
    [-5.8, 0.35, 0.44], [-4.8, 0.85, 0.38], [-3.7, 1.25, 0.42], [-2.5, 1.45, 0.40],
    [-1.4, 1.35, 0.42], [-0.4, 0.85, 0.38], [0.5, 0.15, 0.42], [1.4, -0.75, 0.40],
    [0.8, 1.45, 0.38], [1.8, 1.85, 0.44], [2.4, 2.65, 0.38],
    [-1.0, 2.25, 0.38], [-0.6, 3.05, 0.42], [1.2, 4.10, 0.40], [2.1, 4.45, 0.42],
  ];
  for (const [sx, sz, sr] of stones) {
    cyl(root, P.limestone, sr, sr * 1.05, 0.055, sx, 0.052, sz, 14, false, true);
  }

  // =========================================================================
  // 2. Wing 1 (Back-Left): 发文木屋工坊 (Editorial Timber Craft Studio)
  // =========================================================================
  const w1 = new THREE.Group();
  w1.name = 'wing_media';
  const y1 = 0.22;
  // Raised hinoki floor + engawa veranda step wrapping front & right
  rbox(w1, P.deckWood, 8.6, 0.16, 8.2, -5.6, 0.08, -3.7, 0.04, 0, true, true);
  box(w1, P.hinokiFloor, 7.6, 0.12, 7.2, -5.8, y1 - 0.06, -4.0, 2.4, true, true);
  // Warm oatmeal woven studio rug
  rbox(w1, P.rugOatmeal, 5.8, 0.018, 4.8, -5.9, y1 + 0.01, -3.7, 0.008, 0, false, true);

  // Back wall (z = -7.6) & Left wall (x = -9.6) in chalky warm cream plaster + shoji/timber garden windows
  buildStudioWallWithWindows(w1, P, {
    axis: 'x', pos: -7.6, from: -9.73, to: -1.9, yBase: y1, h: 2.55, thick: 0.24, wallMat: P.plasterCream,
    windows: [{ a: -8.6, b: -6.2, y0: 0.72, y1: 2.15 }, { a: -5.0, b: -2.8, y0: 0.72, y1: 2.15 }],
  });
  buildStudioWallWithWindows(w1, P, {
    axis: 'z', pos: -9.6, from: -7.6, to: -0.35, yBase: y1, h: 2.55, thick: 0.24, wallMat: P.plasterCream,
    windows: [{ a: -6.0, b: -3.4, y0: 0.76, y1: 2.12 }],
  });
  // Timber corner post at engawa veranda corner (-1.95, -0.45)
  box(w1, P.timberWarm, 0.14, 2.65, 0.14, -2.0, y1 + 1.32, -0.45, 1.6);
  // Exposed timber eaves & seamless 45-deg mitered cutaway cedar-shingle hip roof over back-left edges ONLY
  buildCutawayPitchedRoof(w1, P, {
    x0: -10.35, x1: -1.55, z0: -8.35, z1: -0.05, cutX: -8.45, cutZ: -6.45,
    yBase: y1 + 2.55, roofMat: P.cedarRoof, beamMat: P.timberWarm, pitch: 0.28,
  });

  // 4 Crafted Pale-Oak Desks (Nico 1, Vera 2, Zane 3, Amber 4) + 1 Guest Desk slot
  const mediaDesks = [
    { x: -7.65, y: y1, z: -5.25, yaw: Math.PI, key: 'media_1' },
    { x: -4.35, y: y1, z: -5.25, yaw: Math.PI, key: 'media_2' },
    { x: -7.65, y: y1, z: -2.25, yaw: Math.PI, key: 'media_3' },
    { x: -4.35, y: y1, z: -2.25, yaw: Math.PI, key: 'media_4' },
    { x: -2.65, y: y1, z: -3.85, yaw: -Math.PI / 2, key: 'media_5', optional: true },
  ];
  mediaDesks.forEach((d, idx) => {
    if (!d.optional) {
      const scr = buildCraftDesk(w1, P, { ...d, woodMat: idx % 2 === 0 ? P.timberLight : P.timberWarm, chairMat: idx % 2 === 0 ? P.fabricOat : P.fabricSage, seed: idx + 1 });
      screenMats.set(d.key, scr);
    }
  });

  // Low hinoki window bench with potted herbs & ceramics along back wall
  rbox(w1, P.timberWarm, 5.4, 0.36, 0.42, -5.8, y1 + 0.18, -7.12, 0.025);
  buildPottedPlant(w1, { x: -8.0, y: y1 + 0.36, z: -7.12, scale: 0.85, kind: 'mini', pot: 'ceramicCream', seed: 11 });
  buildPottedPlant(w1, { x: -3.9, y: y1 + 0.36, z: -7.12, scale: 0.90, kind: 'mini', pot: 'ceramicClay', seed: 12 });
  // Editorial storyboard easel ("本周选题") along left wall
  buildStoryboardEasel(w1, P, -9.02, y1, -1.55, Math.PI / 2 - 0.15);
  buildPottedPlant(w1, { x: -2.55, y: y1, z: -6.85, scale: 1.05, kind: 'tall', pot: 'ceramicClay', seed: 14 });
  buildFloorLamp(w1, P, -9.05, y1, -6.75, nightLights);

  root.add(w1);

  // =========================================================================
  // 3. Wing 2 (Back-Right): 静谧调研书房 (Serene Walnut Research Library)
  // =========================================================================
  const w2 = new THREE.Group();
  w2.name = 'wing_library';
  const y2 = 0.28;
  // Slightly elevated walnut study platform + front wooden steps
  rbox(w2, P.deckWood, 7.6, 0.22, 6.4, 2.9, 0.11, -4.6, 0.04, 0, true, true);
  box(w2, P.walnutFloor, 7.1, 0.12, 5.8, 2.9, y2 - 0.06, -4.7, 2.4, true, true);
  // Stepping tread down to gravel
  rbox(w2, P.deckWood, 2.6, 0.10, 0.42, 2.9, 0.07, -1.25, 0.02, 0, true, true);
  // Heritage woven kilim carpet
  rbox(w2, P.rugKilim, 5.8, 0.018, 4.1, 2.9, y2 + 0.01, -4.3, 0.008, 0, false, true);

  // Soft sage-cream limewash back wall (z = -7.6) with tall central library window + walnut wing wall on left (x = -0.65)
  buildStudioWallWithWindows(w2, P, {
    axis: 'x', pos: -7.6, from: -0.78, to: 6.55, yBase: y2, h: 2.62, thick: 0.24, wallMat: P.plasterSage,
    windows: [{ a: 1.75, b: 4.15, y0: 0.72, y1: 2.24 }],
  });
  buildStudioWallWithWindows(w2, P, {
    axis: 'z', pos: -0.65, from: -7.6, to: -3.2, yBase: y2, h: 2.62, thick: 0.22, wallMat: P.plasterSage,
    windows: [],
  });
  // Cutaway muted Nordic slate-shingle pitched roof along back edge ONLY (z in [-8.35, -6.35])
  buildCutawayPitchedRoof(w2, P, {
    x0: -1.15, x1: 7.05, z0: -8.35, z1: -6.30, cutX: -1.15, cutZ: -6.30,
    yBase: y2 + 2.62, roofMat: P.slateRoof, beamMat: P.timberWalnut, pitch: 0.30, backOnly: true,
  });

  // Floor-to-ceiling built-in walnut bookcases flanking the central library window + left bookcase
  buildBookcase(w2, P, 0.45, y2, -7.24, 1.95, 2.15, 0, 21);
  buildBookcase(w2, P, 5.35, y2, -7.24, 1.95, 2.15, 0, 22);
  buildBookcase(w2, P, -0.32, y2, -5.25, 2.85, 1.95, Math.PI / 2, 23);
  // Low walnut catalog bench under the central library window + brass globe
  rbox(w2, P.timberWalnut, 2.35, 0.52, 0.38, 2.95, y2 + 0.26, -7.22, 0.02);
  buildBrassGlobe(w2, P, 3.65, y2 + 0.52, -7.20);
  buildPottedPlant(w2, { x: 2.25, y: y2 + 0.52, z: -7.22, scale: 0.85, kind: 'mini', pot: 'ceramicSage', seed: 24 });

  // 2 Serene Walnut Research Desks (Ivy 1, Quinn 2) + cozy central Reading Table with green banker's lamp
  const libDesks = [
    { x: 1.35, y: y2, z: -4.95, yaw: Math.PI, key: 'lib_1' },
    { x: 4.55, y: y2, z: -4.95, yaw: Math.PI, key: 'lib_2' },
    { x: 1.05, y: y2, z: -2.65, yaw: Math.PI, key: 'lib_3', optional: true },
    { x: 4.85, y: y2, z: -2.65, yaw: Math.PI, key: 'lib_4', optional: true },
  ];
  libDesks.forEach((d, idx) => {
    if (!d.optional) {
      const scr = buildCraftDesk(w2, P, { ...d, woodMat: P.timberWalnut, chairMat: P.fabricClay, seed: idx + 20, hasBankerLamp: true });
      screenMats.set(d.key, scr);
    }
  });
  buildReadingNook(w2, P, 2.95, y2, -2.75, nightLights);
  // Warm midnight library study accent glow washing the walnut bookcases & research desks at night
  const libWash = new THREE.PointLight(0xFFC87A, 0, 9.2, 1.45);
  libWash.position.set(2.95, y2 + 2.15, -5.25);
  w2.add(libWash);
  nightLights.push({ light: libWash, base: 2.35 });
  buildPottedPlant(w2, { x: 6.05, y: y2, z: -2.55, scale: 1.15, kind: 'tall', pot: 'ceramicCream', seed: 25 });

  root.add(w2);

  // =========================================================================
  // 4. Wing 3 (Front-Right): 玻璃花房运营厅 & 手冲茶亭 (Glass Conservatory & Ops)
  // =========================================================================
  const w3 = new THREE.Group();
  w3.name = 'wing_ops';
  const y3 = 0.22;
  // Honed travertine-flagstone conservatory terrace + timber rim
  rbox(w3, P.limestone, 7.6, 0.22, 7.9, 6.2, 0.11, 3.4, 0.05, 0, true, true);
  box(w3, P.flagstone, 7.1, 0.04, 7.4, 6.2, y3, 3.4, 2.6, false, true);
  rbox(w3, P.rugGarden, 4.8, 0.018, 4.4, 6.4, y3 + 0.025, 3.8, 0.008, 0, false, true);

  // Signature Nordic-Japanese Glass Conservatory Pavilion Structure (back & right-back only so interior stays 100% open!)
  buildGlassConservatoryShell(w3, P, { x0: 2.75, x1: 9.65, z0: -0.35, z1: 7.05, yBase: y3, nightLights });

  // Ora's Director Executive Corner + Leo & Reed's Operations Desks
  const opsDesks = [
    { x: 7.55, y: y3 + 0.02, z: 1.95, yaw: Math.PI, key: 'ops_1', director: true },
    { x: 4.85, y: y3 + 0.02, z: 4.85, yaw: Math.PI, key: 'ops_2' },
    { x: 7.65, y: y3 + 0.02, z: 4.85, yaw: Math.PI, key: 'ops_3' },
    { x: 4.85, y: y3 + 0.02, z: 2.55, yaw: Math.PI, key: 'ops_4', optional: true },
  ];
  opsDesks.forEach((d, idx) => {
    if (!d.optional) {
      const scr = buildCraftDesk(w3, P, {
        ...d,
        woodMat: d.director ? P.timberWalnut : P.timberLight,
        chairMat: d.director ? P.linenCream : P.fabricSage,
        seed: idx + 40,
        directorLamp: !!d.director,
      });
      screenMats.set(d.key, scr);
    }
  });

  // Conservatory Pour-Over Coffee & Tea Bar at (4.45, y3, 0.55)
  buildPourOverTeaBar(w3, P, 4.45, y3 + 0.02, 0.55, nightLights);
  // Lush botanical conservatory trees (olive, ficus, citrus)
  buildPottedPlant(w3, { x: 9.05, y: y3 + 0.02, z: 0.45, scale: 1.25, kind: 'tall', pot: 'ceramicCream', seed: 41 });
  buildPottedPlant(w3, { x: 9.05, y: y3 + 0.02, z: 3.45, scale: 1.05, kind: 'olive', pot: 'ceramicClay', seed: 42 });
  buildPottedPlant(w3, { x: 3.35, y: y3 + 0.02, z: 6.35, scale: 1.15, kind: 'tall', pot: 'ceramicSage', seed: 43 });
  buildPottedPlant(w3, { x: 8.95, y: y3 + 0.02, z: 6.35, scale: 0.95, kind: 'olive', pot: 'ceramicCream', seed: 44 });

  root.add(w3);

  // =========================================================================
  // 5. Central Sunlit Courtyard: Koi Lily Pond, Maple Tree, Tea Deck, Lanterns & Fairy String Lights
  // =========================================================================
  buildKoiPond(root, P, -3.6, 5.1, koiList);
  buildOutdoorTeaDeck(root, P, -0.1, 3.6);

  // Sculpted Hero Japanese Blush-Maple Tree (front-left garden) & Courtyard Olive Tree (back-right garden)
  const heroMaple = buildHeroTree(root, P, { x: -8.35, z: 4.55, scale: 1.28, style: 'maple', seed: 71 });
  swayNodes.push({ obj: heroMaple.canopy, phase: 0.4, amp: 0.018 });
  const backOlive = buildHeroTree(root, P, { x: 8.45, z: -5.45, scale: 1.15, style: 'olive', seed: 77 });
  swayNodes.push({ obj: backOlive.canopy, phase: 2.1, amp: 0.015 });
  const sideMaple = buildHeroTree(root, P, { x: -8.95, z: 1.35, scale: 0.85, style: 'olive', seed: 83 });
  swayNodes.push({ obj: sideMaple.canopy, phase: 3.7, amp: 0.016 });

  // Soft sage garden shrubs & ornamental rocks along perimeter
  buildGardenBorderFlora(root, P);

  // 3 Carved Japanese Stone Garden Lanterns (石灯笼)
  buildStoneLantern(root, P, -6.25, 0.02, 2.65, nightLights);
  buildStoneLantern(root, P, -0.85, 0.02, 6.45, nightLights);
  buildStoneLantern(root, P,  1.85, 0.02, 0.25, nightLights);

  // Warm Courtyard Catenary Fairy String Lights draped between studio eave, courtyard post & glass conservatory
  buildCourtyardFairyLights(root, P, [
    new THREE.Vector3(-2.05, 2.72, -0.50),
    new THREE.Vector3(-0.35, 2.75, 2.65),
    new THREE.Vector3(2.82, 2.82, 0.15),
  ], nightLights);

  // Scenic idle lounge waypoints with exact ground/seat elevations & floorY for grounded status rings
  const lounges = [
    { pos: new THREE.Vector3(-0.78, 0.23, 3.45), floorY: 0.14, yaw: 0.65, sit: true },    // Courtyard tea cushion 1
    { pos: new THREE.Vector3( 0.58, 0.23, 3.55), floorY: 0.14, yaw: -0.75, sit: true },   // Courtyard tea cushion 2
    { pos: new THREE.Vector3(-0.10, 0.50, 4.65), floorY: 0.14, yaw: Math.PI, sit: true }, // Garden bench facing pond
    { pos: new THREE.Vector3( 4.15, 0.86, 1.33), floorY: 0.24, yaw: Math.PI, sit: true }, // Conservatory tea bar stool 1
    { pos: new THREE.Vector3( 5.05, 0.86, 1.33), floorY: 0.24, yaw: Math.PI, sit: true }, // Conservatory tea bar stool 2
    { pos: new THREE.Vector3(-2.45, 0.06, 3.25), floorY: 0.045, yaw: -1.1, sit: false },  // Pond-side viewing gravel
    { pos: new THREE.Vector3(-5.15, 0.17, 0.10), floorY: 0.16, yaw: 0.35, sit: false },   // Studio engawa veranda
    { pos: new THREE.Vector3( 2.87, 0.66, -1.97), floorY: 0.28, yaw: Math.PI, sit: true },// Study reading armchair
    { pos: new THREE.Vector3( 1.25, 0.07, 1.55), floorY: 0.05, yaw: -0.5, sit: false },   // Garden stepping path
    { pos: new THREE.Vector3(-1.35, 0.07, 1.35), floorY: 0.05, yaw: 0.7, sit: false },    // Central gravel stroll
  ];

  const wings = {
    all:     { label: '全景庭院', target: new THREE.Vector3(-0.15, 0.75, 0.35), zoom: 0.93 },
    media:   { label: '发文', target: new THREE.Vector3(-5.5, 0.9, -3.7), zoom: 1.52, desks: mediaDesks },
    library: { label: '调研', target: new THREE.Vector3(2.8, 0.9, -4.5), zoom: 1.62, desks: libDesks },
    ops:     { label: '运营', target: new THREE.Vector3(6.1, 0.9, 3.2), zoom: 1.52, desks: opsDesks },
  };

  return { root, wings, lounges, screenMats, swayNodes, koiList, nightLights };
}

// =========================================================================
// Architectural Sub-Builders
// =========================================================================

function buildStudioWallWithWindows(parent, P, { axis, pos, from, to, yBase, h, thick, wallMat, windows }) {
  const span = (mat, u0, u1, y0, y1, th = thick, tile = 2.0) => {
    const len = u1 - u0, ht = y1 - y0;
    if (len <= 0.01 || ht <= 0.01) return;
    const cu = (u0 + u1) / 2, cy = yBase + (y0 + y1) / 2;
    if (axis === 'x') box(parent, mat, len, ht, th, cu, cy, pos, tile);
    else box(parent, mat, th, ht, len, pos, cy, cu, tile);
  };
  const sorted = [...windows].sort((a, b) => a.a - b.a);
  let cur = from;
  for (const w of sorted) {
    span(wallMat, cur, w.a, 0, h);
    span(wallMat, w.a, w.b, 0, w.y0);
    span(wallMat, w.a, w.b, w.y1, h);
    // Warm timber window frame, sill & Japanese/Nordic grid mullions
    const ft = 0.055;
    span(P.timberWarm, w.a, w.b, w.y0, w.y0 + ft, thick + 0.05);
    span(P.timberWarm, w.a, w.b, w.y1 - ft, w.y1, thick + 0.05);
    span(P.timberWarm, w.a, w.a + ft, w.y0, w.y1, thick + 0.05);
    span(P.timberWarm, w.b - ft, w.b, w.y0, w.y1, thick + 0.05);
    // Projecting warm oak window sill
    span(P.timberLight, w.a - 0.06, w.b + 0.06, w.y0 - 0.03, w.y0 + 0.02, thick + 0.14);
    // Mullions
    const mid = (w.a + w.b) / 2;
    span(P.timberWarm, mid - 0.018, mid + 0.018, w.y0 + ft, w.y1 - ft, 0.05);
    const ty = w.y1 - 0.36;
    span(P.timberWarm, w.a + ft, w.b - ft, ty - 0.016, ty + 0.016, 0.05);
    // Translucent glass pane (noShadow so sunlight shines straight onto the interior floor!)
    const gw = w.b - w.a - ft * 2, gh = w.y1 - w.y0 - ft * 2;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), P.glassConservatory);
    if (axis === 'x') glass.position.set(mid, yBase + (w.y0 + w.y1) / 2, pos);
    else { glass.position.set(pos, yBase + (w.y0 + w.y1) / 2, mid); glass.rotation.y = Math.PI / 2; }
    glass.userData.noShadow = true;
    parent.add(glass);
    cur = w.b;
  }
  span(wallMat, cur, to, 0, h);
  // Warm wood baseboard & top timber beam cap
  span(P.timberWarm, from, to, 0, 0.10, thick + 0.03);
  span(P.timberWarm, from - 0.04, to + 0.04, h - 0.08, h + 0.02, thick + 0.05);
}

function extrudedSlab(ptsXZ, thickness, uvScale = 2.2) {
  const shape = new THREE.Shape();
  ptsXZ.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // extrusion [0..thickness] points along +Y, shape (x, -z) -> (x, +z)
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / uvScale, uv.getY(i) / uvScale);
  }
  return geo;
}

function buildCutawayPitchedRoof(parent, P, { x0, x1, z0, z1, cutX, cutZ, yBase, roofMat, beamMat, pitch, backOnly = false }) {
  const cosP = Math.cos(pitch), tanP = Math.tan(pitch);
  const backRun = cutZ - z0;
  const backLen = backRun / cosP;
  const backRise = backRun * tanP;

  if (backOnly) {
    const bp = new THREE.Group();
    bp.position.set(0, yBase - 0.12, z0);
    bp.rotation.x = -pitch;
    box(bp, P.timberLight, x1 - x0 - 0.06, 0.05, backLen, (x0 + x1) / 2, 0.025, backLen / 2, 2.2);
    box(bp, roofMat, x1 - x0, 0.12, backLen + 0.06, (x0 + x1) / 2, 0.11, backLen / 2, 2.2);
    for (let rx = x0 + 0.6; rx <= x1 - 0.4; rx += 1.25) {
      box(bp, beamMat, 0.075, 0.11, backLen - 0.06, rx, -0.05, backLen / 2, 1.8);
    }
    parent.add(bp);
    box(parent, beamMat, x1 - x0, 0.18, 0.14, (x0 + x1) / 2, yBase - 0.12 + backRise + 0.05, cutZ, 2.0);
    return;
  }

  // Seamless 45-degree hip-mitered L-cutaway roof (equal run on Back & Left slopes so miter meets identically!)
  const run = backRun;
  const len = backLen;
  const rise = backRise;
  const mX = x0 + run;
  const mZ = z0 + run;

  // Back mitered trapezoid roof slope (z_local 0..len, mitered along left diagonal)
  const bp = new THREE.Group();
  bp.position.set(0, yBase - 0.12, z0);
  bp.rotation.x = -pitch;
  addM(bp, extrudedSlab([[x0, 0], [x1, 0], [x1, len], [mX, len]], 0.05, 2.2), P.timberLight, 0, 0.0, 0);
  addM(bp, extrudedSlab([[x0, 0], [x1, 0], [x1, len], [mX, len]], 0.12, 2.2), roofMat, 0, 0.05, 0);
  for (let rx = mX + 0.55; rx <= x1 - 0.4; rx += 1.25) {
    box(bp, beamMat, 0.075, 0.11, len - 0.08, rx, -0.05, len / 2, 1.8);
  }
  parent.add(bp);

  // Left mitered trapezoid roof slope (x_local 0..len, mitered along back diagonal)
  const lp = new THREE.Group();
  lp.position.set(x0, yBase - 0.12, 0);
  lp.rotation.z = pitch;
  addM(lp, extrudedSlab([[0, z0], [len, mZ], [len, z1], [0, z1]], 0.05, 2.2), P.timberLight, 0, 0.0, 0);
  addM(lp, extrudedSlab([[0, z0], [len, mZ], [len, z1], [0, z1]], 0.12, 2.2), roofMat, 0, 0.05, 0);
  for (let rz = mZ + 0.55; rz <= z1 - 0.4; rz += 1.25) {
    box(lp, beamMat, len - 0.08, 0.11, 0.075, len / 2, -0.05, rz, 1.8);
  }
  parent.add(lp);

  // Clean cutaway ridge purlins meeting at (mX, yBase - 0.12 + rise + 0.06, mZ)
  const ridgeY = yBase - 0.12 + rise + 0.06;
  box(parent, beamMat, x1 - mX + 0.12, 0.18, 0.14, (mX + x1) / 2, ridgeY, mZ, 2.0);
  box(parent, beamMat, 0.14, 0.18, z1 - mZ + 0.12, mX, ridgeY, (mZ + z1) / 2, 2.0);

  // Diagonal hip-ridge cap beam sealing the 45-degree corner seam cleanly
  const p0 = new THREE.Vector3(x0, yBase - 0.12 + 0.15, z0);
  const p1 = new THREE.Vector3(mX, ridgeY + 0.08, mZ);
  const hipDir = new THREE.Vector3().subVectors(p1, p0);
  const hipLen = hipDir.length();
  const hipBeam = new THREE.Mesh(worldUvBox(0.14, 0.10, hipLen + 0.08, 1.8), beamMat);
  hipBeam.position.copy(p0).add(p1).multiplyScalar(0.5);
  hipBeam.lookAt(p1);
  hipBeam.castShadow = true;
  hipBeam.receiveShadow = true;
  parent.add(hipBeam);
}

function buildGlassConservatoryShell(parent, P, { x0, x1, z0, z1, yBase, nightLights = [] }) {
  const W = x1 - x0, D = z1 - z0;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const kneeH = 0.68, eaveH = 2.62;

  // Low cream stucco & limestone knee walls along Back (z0) & Back-Right (x1, z in [z0..z0+3.8])
  box(parent, P.plasterCream, W, kneeH, 0.22, cx, yBase + kneeH / 2, z0, 2.0);
  box(parent, P.limestone, W + 0.06, 0.06, 0.28, cx, yBase + kneeH + 0.03, z0, 2.0);
  box(parent, P.plasterCream, 0.22, kneeH, 4.1, x1, yBase + kneeH / 2, z0 + 2.05, 2.0);
  box(parent, P.limestone, 0.28, 0.06, 4.16, x1, yBase + kneeH + 0.03, z0 + 2.05, 2.0);

  // Slender pale-ash conservatory timber posts & glass panes along Back (z = z0)
  const postXs = [x0, x0 + W * 0.25, x0 + W * 0.5, x0 + W * 0.75, x1];
  for (const px of postXs) {
    box(parent, P.timberLight, 0.11, eaveH, 0.11, px, yBase + eaveH / 2, z0, 1.6);
  }
  box(parent, P.timberLight, W + 0.14, 0.12, 0.14, cx, yBase + eaveH, z0, 2.0);
  box(parent, P.timberLight, W, 0.06, 0.08, cx, yBase + 1.88, z0, 2.0);
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.16, eaveH - kneeH - 0.12), P.glassConservatory);
  backGlass.position.set(cx, yBase + (kneeH + eaveH) / 2, z0);
  backGlass.userData.noShadow = true;
  parent.add(backGlass);

  // Back-right glasshouse mullions (x = x1, z0..z0+4.0)
  for (const pz of [z0 + 1.35, z0 + 2.7, z0 + 4.05]) {
    box(parent, P.timberLight, 0.11, eaveH, 0.11, x1, yBase + eaveH / 2, pz, 1.6);
  }
  box(parent, P.timberLight, 0.14, 0.12, 4.15, x1, yBase + eaveH, z0 + 2.05, 2.0);
  const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.0, eaveH - kneeH - 0.12), P.glassConservatory);
  sideGlass.rotation.y = Math.PI / 2;
  sideGlass.position.set(x1, yBase + (kneeH + eaveH) / 2, z0 + 2.05);
  sideGlass.userData.noShadow = true;
  parent.add(sideGlass);

  // Signature Half-Cutaway Pitched Conservatory Glass Roof over the back strip (z in [z0-0.25 .. z0+1.95])
  // Leaves the front 5.1m wide open so Ora, Leo, Reed, and the tea bar are 100% unobstructed!
  const pitch = 0.32;
  const run = 2.15, len = run / Math.cos(pitch), rise = run * Math.tan(pitch);
  const roofG = new THREE.Group();
  roofG.position.set(0, yBase + eaveH + 0.04, z0 - 0.20);
  roofG.rotation.x = -pitch;
  for (const px of postXs) {
    box(roofG, P.timberLight, 0.09, 0.12, len, px, 0, len / 2, 1.8);
  }
  box(roofG, P.timberLight, W + 0.16, 0.09, 0.09, cx, 0.02, 0.04, 2.0);
  box(roofG, P.timberLight, W + 0.16, 0.09, 0.09, cx, 0.02, len / 2, 2.0);
  box(roofG, P.timberLight, W + 0.16, 0.13, 0.12, cx, 0.02, len - 0.04, 2.0);
  const roofPane = new THREE.Mesh(new THREE.PlaneGeometry(W, len - 0.10).rotateX(-Math.PI / 2), P.glassConservatory);
  roofPane.position.set(cx, 0.055, len / 2);
  roofPane.userData.noShadow = true;
  roofG.add(roofPane);
  parent.add(roofG);

  // Subtle decorative front corner timber pergola posts framing the garden opening
  box(parent, P.timberLight, 0.11, 2.35, 0.11, x0, yBase + 1.18, z0 + 2.4, 1.6);
  box(parent, P.timberLight, 0.10, 0.10, 2.45, x0, yBase + 2.38, z0 + 1.2, 1.8);
  // Hanging ceramic botanical planter suspended from the conservatory beam
  const hang = new THREE.Group();
  hang.position.set(x0 + 1.15, yBase + eaveH + rise * 0.45, z0 + 0.85);
  cyl(hang, P.brass, 0.006, 0.006, 0.65, 0, -0.32, 0, 6, false, false);
  buildPottedPlant(hang, { x: 0, y: -0.78, z: 0, scale: 0.72, kind: 'olive', pot: 'ceramicClay', seed: 99 });
  parent.add(hang);

  // Two delicate frosted rice-paper globe pendant lamps over the pour-over tea bar
  for (const px of [3.95, 5.10]) {
    const cordTop = yBase + eaveH + rise * 0.42;
    cyl(parent, P.brass, 0.005, 0.005, 0.72, px, cordTop - 0.36, z0 + 0.90, 6, false, false);
    addM(parent, new THREE.SphereGeometry(0.11, 14, 10), P.lampWarm, px, cordTop - 0.78, z0 + 0.90, 0, 0, 0, false, false);
  }
}

function buildCraftDesk(parent, P, { x, y, z, yaw, woodMat, chairMat, seed = 1, hasBankerLamp = false, directorLamp = false }) {
  const rnd = mulberry(seed * 131 + 7);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const deskY = 0.72;
  // Rounded solid wood tabletop (local +Z faces window/front of desk, bot sits at origin)
  rbox(g, woodMat, 1.48, 0.05, 0.74, 0, deskY, 0.60, 0.02);
  // Tapered Nordic wooden legs
  for (const lx of [-0.62, 0.62]) {
    for (const lz of [0.30, 0.88]) {
      cyl(g, woodMat, 0.026, 0.018, deskY - 0.02, lx, (deskY - 0.02) / 2, lz, 10);
    }
  }
  // Right-side drawer cubby with brass pull
  rbox(g, woodMat, 0.36, 0.34, 0.62, 0.48, deskY - 0.19, 0.60, 0.015);
  box(g, P.brass, 0.09, 0.016, 0.018, 0.48, deskY - 0.14, 0.285, 1.0, false, false);
  // Warm leather/linen desk pad
  rbox(g, P.leatherWarm, 0.68, 0.008, 0.36, -0.10, deskY + 0.028, 0.56, 0.004, 0, false, true);

  // Cozy Nordic curved-back wooden chair at local origin
  const ch = new THREE.Group();
  ch.position.set(0, 0, -0.02);
  rbox(ch, chairMat, 0.46, 0.07, 0.44, 0, 0.40, 0, 0.03);
  rbox(ch, woodMat, 0.46, 0.30, 0.05, 0, 0.68, -0.20, 0.02);
  for (const sx of [-0.18, 0.18]) for (const sz of [-0.16, 0.16]) {
    cyl(ch, woodMat, 0.018, 0.013, 0.38, sx, 0.19, sz, 8);
  }
  g.add(ch);

  // Laptop with emissive screen (brightens warmly when this bot is `working`)
  const lap = new THREE.Group();
  lap.position.set(-0.10, deskY + 0.034, 0.58);
  lap.rotation.y = Math.PI;
  rbox(lap, P.aluminum, 0.34, 0.014, 0.24, 0, 0.007, 0, 0.005, 0, false, true);
  const lid = new THREE.Group();
  lid.position.set(0, 0.014, -0.115);
  lid.rotation.x = -0.32;
  rbox(lid, P.aluminum, 0.34, 0.22, 0.010, 0, 0.11, 0, 0.004, 0, false, false);
  const scrMat = new THREE.MeshStandardMaterial({
    color: 0x35404A,
    emissive: 0xFFE3B3,
    emissiveIntensity: 0.08,
    roughness: 0.30,
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.185), scrMat);
  scr.position.set(0, 0.11, 0.006);
  lid.add(scr);
  lap.add(lid);
  g.add(lap);

  // Ceramic mug, stacked notes & mini succulent
  const mugMat = [P.ceramicCream, P.ceramicClay, P.ceramicSage][seed % 3];
  cyl(g, mugMat, 0.035, 0.030, 0.085, 0.28, deskY + 0.068, 0.44, 12, false, false);
  rbox(g, P.paperNote, 0.18, 0.018, 0.22, -0.48, deskY + 0.034, 0.72, 0.003, 0.15, false, false);
  buildPottedPlant(g, { x: 0.50, y: deskY + 0.025, z: 0.78, scale: 0.85 + rnd() * 0.2, kind: 'mini', pot: seed % 2 ? 'ceramicCream' : 'ceramicSage', seed });

  // Director's brass dome lamp OR study banker's lamp
  if (directorLamp) {
    cyl(g, P.brass, 0.06, 0.07, 0.025, 0.26, deskY + 0.038, 0.80, 14, false, false);
    cyl(g, P.brass, 0.012, 0.012, 0.34, 0.26, deskY + 0.21, 0.80, 8, false, false);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), P.brass);
    dome.position.set(0.26, deskY + 0.35, 0.76);
    g.add(dome);
    addM(g, new THREE.SphereGeometry(0.055, 10, 8), P.lampWarm, 0.26, deskY + 0.32, 0.76, 0, 0, 0, false, false);
  } else if (hasBankerLamp) {
    cyl(g, P.brass, 0.055, 0.065, 0.025, 0.24, deskY + 0.038, 0.78, 12, false, false);
    cyl(g, P.brass, 0.011, 0.011, 0.26, 0.24, deskY + 0.17, 0.78, 8, false, false);
    addM(g, new THREE.CylinderGeometry(0.055, 0.055, 0.17, 12, 1, false, 0, Math.PI), P.bankerGreen, 0.24, deskY + 0.30, 0.76, 0, 0, Math.PI / 2, false, false);
    addM(g, new THREE.SphereGeometry(0.038, 10, 8), P.lampWarm, 0.24, deskY + 0.27, 0.76, 0, 0, 0, false, false);
  }

  g.add(makeSoftShadow(1.75, 1.05, 0, 0.55, 0.18, 0.012));
  parent.add(g);
  return scrMat;
}

function buildBookcase(parent, P, x, y, z, w, h, ry, seed) {
  const rnd = mulberry(seed * 73 + 5);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const d = 0.36;
  rbox(g, P.timberWalnut, w, h, 0.03, 0, h / 2, -d / 2 + 0.015, 0.008);
  rbox(g, P.timberWalnut, w + 0.04, 0.04, d + 0.04, 0, h - 0.02, 0, 0.01);
  rbox(g, P.timberWalnut, w, 0.08, d, 0, 0.04, 0, 0.01);
  const bays = Math.max(2, Math.round(w / 0.85));
  const bw = w / bays;
  for (let i = 0; i <= bays; i++) {
    box(g, P.timberWalnut, 0.03, h, d, -w / 2 + 0.015 + i * (w - 0.03) / bays, h / 2, 0, 1.6);
  }
  const levels = Math.max(3, Math.floor(h / 0.42));
  const step = (h - 0.14) / levels;
  for (let lv = 0; lv < levels; lv++) {
    const sy = 0.09 + lv * step;
    if (lv > 0) box(g, P.timberWalnut, w - 0.04, 0.025, d - 0.02, 0, sy, 0, 1.6);
    for (let b = 0; b < bays; b++) {
      let bx = -w / 2 + b * bw + 0.05;
      const bMax = -w / 2 + (b + 1) * bw - 0.06 - (rnd() < 0.4 ? 0.12 : 0);
      while (bx + 0.03 < bMax) {
        const bt = 0.025 + rnd() * 0.024;
        const bh = Math.min(step - 0.06, 0.20 + rnd() * 0.12);
        box(g, bookMat(Math.floor(rnd() * 8)), bt, bh, 0.19, bx + bt / 2, sy + 0.015 + bh / 2, -0.02, 1.0, false, true);
        bx += bt + 0.005;
      }
    }
  }
  parent.add(g);
}

function buildStoryboardEasel(parent, P, x, y, z, ry) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  for (const sx of [-0.42, 0.42]) {
    cyl(g, P.timberWarm, 0.018, 0.022, 1.48, sx, 0.74, 0, 8);
  }
  rbox(g, P.timberWarm, 1.15, 0.84, 0.045, 0, 1.24, 0, 0.015);
  // Hand-drawn Chinese editorial storyboard canvas
  const c = document.createElement('canvas');
  c.width = 512; c.height = 360;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EFE6D6';
  ctx.fillRect(0, 0, 512, 360);
  ctx.fillStyle = '#53473C';
  ctx.font = '700 26px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('本周创作灵感墙', 256, 42);
  const cards = [
    ['#FAF5EB', 34, 68, 128, 120, '#D4846A', '推文'],
    ['#F3ECE0', 192, 62, 128, 114, '#7BA08A', '插画'],
    ['#FAF5EB', 350, 72, 128, 118, '#6E8EA6', '排期'],
    ['#F5EDE0', 58, 212, 168, 112, '#DFB06A', '趋势'],
    ['#FAF5EB', 274, 206, 184, 118, '#8E7FA8', '复盘'],
  ];
  for (const [bg, cx, cy, cw, ch, sw, txt] of cards) {
    ctx.fillStyle = bg; ctx.fillRect(cx, cy, cw, ch);
    ctx.fillStyle = sw; ctx.fillRect(cx + 12, cy + 12, cw - 24, ch * 0.45);
    ctx.fillStyle = '#433A31'; ctx.font = '600 18px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'left'; ctx.fillText(txt, cx + 14, cy + ch * 0.80);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.74), new THREE.MeshBasicMaterial({ map: tex }));
  board.position.set(0, 1.24, 0.025);
  g.add(board);
  parent.add(g);
}

function buildReadingNook(parent, P, x, y, z, nightLights) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  // Round walnut reading table + brass banker lamp
  cyl(g, P.timberWalnut, 0.56, 0.56, 0.04, 0, 0.68, 0, 28);
  cyl(g, P.timberWalnut, 0.055, 0.075, 0.66, 0, 0.33, 0, 14);
  cyl(g, P.brass, 0.22, 0.24, 0.03, 0, 0.015, 0, 20);
  cyl(g, P.brass, 0.06, 0.07, 0.025, 0.18, 0.71, -0.08, 12, false, false);
  cyl(g, P.brass, 0.011, 0.011, 0.28, 0.18, 0.86, -0.08, 8, false, false);
  addM(g, new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12, 1, false, 0, Math.PI), P.bankerGreen, 0.18, 0.99, -0.08, 0, 0, Math.PI / 2, false, false);
  addM(g, new THREE.SphereGeometry(0.04, 10, 8), P.lampWarm, 0.18, 0.96, -0.08, 0, 0, 0, false, false);
  // Plush cream reading armchair beside table
  const arm = new THREE.Group();
  arm.position.set(-0.08, 0, 0.78);
  arm.rotation.y = Math.PI;
  rbox(arm, P.linenCream, 0.78, 0.24, 0.76, 0, 0.28, 0, 0.08);
  rbox(arm, P.linenCream, 0.78, 0.44, 0.20, 0, 0.56, -0.28, 0.08);
  for (const s of [-0.34, 0.34]) rbox(arm, P.linenCream, 0.14, 0.32, 0.72, s, 0.46, 0, 0.06);
  for (const sx of [-0.28, 0.28]) for (const sz of [-0.26, 0.26]) cyl(arm, P.timberWalnut, 0.02, 0.015, 0.16, sx, 0.08, sz, 8);
  g.add(arm);
  g.add(makeSoftShadow(1.3, 1.3, 0, 0, 0.18, 0.012));

  const pt = new THREE.PointLight(0xFFD08A, 0, 5.5, 1.6);
  pt.position.set(0.18, 1.05, -0.08);
  g.add(pt);
  nightLights.push({ light: pt, base: 1.6 });
  parent.add(g);
}

function buildPourOverTeaBar(parent, P, x, y, z, nightLights) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  // Fluted oak counter + honed limestone top
  rbox(g, P.timberWarm, 2.55, 0.90, 0.64, 0, 0.45, 0, 0.02);
  rbox(g, P.limestone, 2.66, 0.055, 0.74, 0, 0.93, 0, 0.018);
  // Gooseneck pour-over kettle, stoneware teapot, cups & citrus bowl
  cyl(g, P.charcoalSoft, 0.07, 0.085, 0.16, -0.75, 1.04, 0.04, 16, false, false);
  cyl(g, P.ceramicSage, 0.065, 0.072, 0.10, -0.20, 1.01, 0.02, 16, false, false);
  cyl(g, P.ceramicCream, 0.036, 0.032, 0.075, 0.04, 1.00, 0.06, 12, false, false);
  cyl(g, P.ceramicClay, 0.036, 0.032, 0.075, 0.18, 1.00, -0.02, 12, false, false);
  cyl(g, P.ceramicCream, 0.11, 0.07, 0.055, 0.68, 0.985, 0.02, 16, false, false);
  for (const [dx, dz] of [[0.64, 0.0], [0.72, 0.04], [0.68, -0.04]]) {
    addM(g, new THREE.SphereGeometry(0.036, 10, 8), P.mapleApricot, dx, 1.025, dz, 0, 0, 0, false, false);
  }
  // 2 Wooden bar stools facing counter
  for (const sx of [-0.30, 0.60]) {
    cyl(g, P.timberLight, 0.19, 0.19, 0.05, sx, 0.62, 0.78, 18);
    cyl(g, P.timberWalnut, 0.025, 0.030, 0.60, sx, 0.30, 0.78, 10);
  }
  g.add(makeSoftShadow(2.85, 1.15, 0, 0.12, 0.18, 0.012));

  const pt = new THREE.PointLight(0xFFD28E, 0, 6.2, 1.5);
  pt.position.set(0, 1.85, 0.2);
  g.add(pt);
  nightLights.push({ light: pt, base: 1.8 });
  parent.add(g);
}

function buildBrassGlobe(parent, P, x, y, z) {
  cyl(parent, P.timberWalnut, 0.06, 0.07, 0.025, x, y + 0.012, z, 12, false, false);
  cyl(parent, P.brass, 0.01, 0.01, 0.10, x, y + 0.06, z, 8, false, false);
  addM(parent, new THREE.SphereGeometry(0.105, 14, 10), P.ceramicCream, x, y + 0.19, z, 0, 0, 0, false, false);
}

function buildFloorLamp(parent, P, x, y, z, nightLights) {
  cyl(parent, P.limestone, 0.16, 0.18, 0.03, x, y + 0.015, z, 18, false, false);
  cyl(parent, P.brass, 0.014, 0.014, 1.38, x, y + 0.72, z, 8, false, false);
  addM(parent, new THREE.CylinderGeometry(0.16, 0.22, 0.30, 20, 1, true), P.linenCream, x, y + 1.50, z, 0, 0, 0, false, false);
  addM(parent, new THREE.SphereGeometry(0.065, 10, 8), P.lampWarm, x, y + 1.46, z, 0, 0, 0, false, false);
  const pt = new THREE.PointLight(0xFFCF86, 0, 5.8, 1.6);
  pt.position.set(x, y + 1.48, z);
  parent.add(pt);
  nightLights.push({ light: pt, base: 1.5 });
}

function buildKoiPond(parent, P, cx, cz, koiList) {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  // Organic smooth limestone pond coping ring
  const coping = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.15, 0.16, 28), P.limestone);
  coping.scale.set(1.18, 1, 0.84);
  coping.position.y = 0.05;
  coping.receiveShadow = true;
  g.add(coping);
  // Recessed celadon-teal reflective water disc
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.80, 1.80, 0.06, 28), P.pondWater);
  water.scale.set(1.18, 1, 0.84);
  water.position.y = 0.11;
  water.receiveShadow = true;
  g.add(water);
  // Floating lily pads & 2 soft pink lotus blooms
  const pads = [[-0.95, -0.45, 0.32, true], [-0.55, -0.78, 0.24, false], [0.85, 0.55, 0.30, true], [1.18, 0.18, 0.22, false], [0.25, -0.82, 0.25, false]];
  for (const [px, pz, pr, hasLotus] of pads) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 0.02, 16, 1, false, 0, Math.PI * 1.82), P.lilyPad);
    pad.position.set(px, 0.145, pz);
    pad.rotation.y = px * 2.1;
    g.add(pad);
    if (hasLotus) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), P.lotusPink);
        petal.scale.set(0.65, 1.3, 0.45);
        petal.position.set(px + Math.cos(a) * 0.045, 0.185, pz + Math.sin(a) * 0.045);
        petal.rotation.z = Math.cos(a) * 0.35;
        g.add(petal);
      }
    }
  }
  // 2 Cute gentle koi fish swimming slowly under the water shimmer
  for (let k = 0; k < 2; k++) {
    const koi = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), k === 0 ? P.koiOrange : P.ceramicCream);
    body.scale.set(0.65, 0.5, 1.7);
    koi.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), P.koiOrange);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.18;
    koi.add(tail);
    koi.position.y = 0.115;
    g.add(koi);
    koiList.push({ obj: koi, rx: 0.95 - k * 0.22, rz: 0.62 - k * 0.12, speed: 0.35 + k * 0.14, phase: k * Math.PI });
  }
  parent.add(g);
}

function buildOutdoorTeaDeck(parent, P, cx, cz) {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  // Warm hinoki timber courtyard tea island deck
  rbox(g, P.deckWood, 2.75, 0.12, 2.55, 0, 0.08, 0.25, 0.05, 0, true, true);
  // Low round cedar tea table + stoneware cups
  cyl(g, P.timberWarm, 0.48, 0.48, 0.045, 0, 0.40, 0, 24);
  for (const a of [0.4, 2.5, 4.6]) cyl(g, P.timberWalnut, 0.022, 0.018, 0.38, Math.cos(a) * 0.28, 0.19, Math.sin(a) * 0.28, 8);
  cyl(g, P.ceramicCream, 0.048, 0.055, 0.08, -0.08, 0.46, -0.04, 12, false, false);
  cyl(g, P.ceramicSage, 0.032, 0.028, 0.055, 0.10, 0.45, 0.06, 12, false, false);
  // Two round woven floor cushions flanking tea table
  for (const [dx, dz, mat] of [[-0.68, -0.15, P.fabricOat], [0.68, -0.05, P.fabricClay]]) {
    cyl(g, mat, 0.26, 0.28, 0.09, dx, 0.18, dz, 18);
  }
  // Curved wooden garden bench along back edge facing pond/courtyard
  rbox(g, P.timberWarm, 1.65, 0.055, 0.44, 0, 0.42, 1.05, 0.02);
  rbox(g, P.linenCream, 1.54, 0.07, 0.38, 0, 0.48, 1.05, 0.03);
  for (const sx of [-0.66, 0.66]) rbox(g, P.timberWalnut, 0.06, 0.36, 0.36, sx, 0.24, 1.05, 0.01);
  parent.add(g);
}

function buildHeroTree(parent, P, { x, z, scale = 1, style = 'maple', seed = 1 }) {
  const rnd = mulberry(seed * 61 + 9);
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Sculpted organic branching timber trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.20 * scale, 1.85 * scale, 10), P.timberWalnut);
  trunk.position.y = 0.90 * scale;
  trunk.rotation.z = -0.07;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.10 * scale, 1.05 * scale, 8), P.timberWalnut);
  b1.position.set(0.32 * scale, 1.72 * scale, 0.12 * scale);
  b1.rotation.z = -0.58;
  b1.castShadow = true;
  g.add(b1);

  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.09 * scale, 0.95 * scale, 8), P.timberWalnut);
  b2.position.set(-0.28 * scale, 1.68 * scale, -0.18 * scale);
  b2.rotation.z = 0.52;
  b2.rotation.x = -0.25;
  b2.castShadow = true;
  g.add(b2);

  // Soft layered gouache foliage canopy (sways gently in atmosphere.js!)
  const canopy = new THREE.Group();
  canopy.position.set(0, 1.85 * scale, 0);
  const mats = style === 'maple'
    ? [P.mapleBlush, P.mapleApricot, P.mapleCream]
    : [P.leafSage, P.leafOlive, P.leafDeep];
  const clusters = [
    [0.0, 0.76, 0.0, 0.78],
    [0.68, 0.36, 0.28, 0.62],
    [-0.64, 0.42, -0.22, 0.60],
    [0.24, 0.34, -0.64, 0.56],
    [-0.25, 0.28, 0.62, 0.54],
    [0.48, 0.76, -0.32, 0.48],
    [-0.46, 0.72, 0.34, 0.46],
    [0.14, 1.04, 0.18, 0.42],
    [-0.78, 0.18, 0.25, 0.40],
    [0.78, 0.62, -0.10, 0.38],
  ];
  clusters.forEach(([cx, cy, cz, r], i) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 2), mats[i % mats.length]);
    puff.position.set(cx * scale, cy * scale, cz * scale);
    puff.scale.set(1.18, 0.76, 1.12);
    puff.rotation.set(rnd(), rnd(), rnd());
    puff.castShadow = true;
    puff.receiveShadow = true;
    canopy.add(puff);
  });
  g.add(canopy);
  g.add(makeSoftShadow(2.9 * scale, 2.9 * scale, 0, 0, 0.22, 0.025));

  parent.add(g);
  return { group: g, canopy };
}

function buildGardenBorderFlora(parent, P) {
  const shrubs = [
    [-9.4, 2.9, 0.55], [-9.2, 6.2, 0.62], [-6.6, 6.9, 0.52], [-4.8, 7.2, 0.44],
    [1.2, 6.8, 0.50], [2.4, 7.1, 0.42], [8.2, -2.5, 0.58], [9.1, -3.6, 0.52],
    [-1.4, -7.2, 0.48], [7.2, -6.9, 0.56],
  ];
  const mats = [P.leafSage, P.leafOlive, P.leafDeep];
  shrubs.forEach(([x, z, r], i) => {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), mats[i % 3]);
    s.position.set(x, r * 0.52, z);
    s.scale.set(1.25, 0.72, 1.15);
    s.castShadow = true;
    s.receiveShadow = true;
    parent.add(s);
  });
  // Smooth Zen garden stones near the maple & pond
  const rocks = [[-6.5, 4.4, 0.34], [-5.9, 5.1, 0.24], [-1.3, 4.8, 0.26], [7.8, -4.3, 0.36]];
  for (const [x, z, r] of rocks) {
    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), P.limestone);
    rk.position.set(x, r * 0.45, z);
    rk.scale.set(1.3, 0.68, 1.05);
    rk.castShadow = true;
    rk.receiveShadow = true;
    parent.add(rk);
  }
}

function buildStoneLantern(parent, P, x, y, z, nightLights) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  // Traditional Japanese Yukimi-style garden stone lantern (石灯笼)
  cyl(g, P.limestone, 0.16, 0.20, 0.10, 0, 0.05, 0, 6);
  cyl(g, P.limestone, 0.09, 0.11, 0.38, 0, 0.29, 0, 6);
  cyl(g, P.limestone, 0.18, 0.14, 0.08, 0, 0.52, 0, 6);
  addM(g, new THREE.CylinderGeometry(0.11, 0.11, 0.18, 6), P.lanternGlow, 0, 0.65, 0, 0, 0, 0, false, false);
  cyl(g, P.limestone, 0.05, 0.28, 0.16, 0, 0.82, 0, 6);
  addM(g, new THREE.SphereGeometry(0.045, 8, 6), P.limestone, 0, 0.92, 0, 0, 0, 0, false, false);
  g.add(makeSoftShadow(0.55, 0.55, 0, 0, 0.18, 0.01));

  const pt = new THREE.PointLight(0xFFBE66, 0, 4.5, 1.8);
  pt.position.set(0, 0.68, 0);
  g.add(pt);
  nightLights.push({ light: pt, base: 1.3 });
  parent.add(g);
}

function buildCourtyardFairyLights(parent, P, anchors, nightLights) {
  // Slim cedar garden post holding the center fairy-light loop
  const mid = anchors[1];
  cyl(parent, P.timberWarm, 0.05, 0.06, mid.y, mid.x, mid.y / 2, mid.z, 10);

  const wireMat = new THREE.LineBasicMaterial({ color: 0x5C5147 });
  for (let seg = 0; seg < anchors.length - 1; seg++) {
    const a = anchors[seg], b = anchors[seg + 1];
    const pts = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      p.y -= Math.sin(t * Math.PI) * 0.42; // gentle catenary sag
      pts.push(p);
      if (i > 0 && i < steps && i % 2 === 0) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), P.fairyGlow);
        bulb.position.copy(p).add(new THREE.Vector3(0, -0.05, 0));
        parent.add(bulb);
      }
    }
    parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    const midPt = pts[Math.floor(steps / 2)];
    const light = new THREE.PointLight(0xFFC972, 0, 6.8, 1.5);
    light.position.copy(midPt).add(new THREE.Vector3(0, -0.2, 0));
    parent.add(light);
    nightLights.push({ light, base: 1.55 });
  }
}
