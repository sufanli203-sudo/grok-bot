// Architectural shell & per-floor interior finishes for the 3-floor office.
// Replaces the sterile white box feel with structural pilasters, window sill apron, ceiling valance soffit,
// warm indirect cove wash, sheer linen drapes, exterior sun-louvers, cutaway slab fascia,
// museum display bezels, and distinct per-floor PBR flooring and wall architecture.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getMaterials, getFloorMaterial, getWallMaterial } from './materials.js';

function addMesh(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, flags = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  if (flags.floorSurface) m.userData.floorSurface = true;
  if (flags.noShadow) m.userData.noShadow = true;
  if (flags.keep) m.userData.keep = true;
  parent.add(m);
  return m;
}

function addBox(parent, mat, w, h, d, x, y, z, flags = {}) {
  return addMesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, 0, 0, flags);
}

/**
 * Installs shared architectural envelope onto floor_open and attaches per-floor
 * PBR floors, walls, and architectural accent trim inside style_media / style_library / style_sofa.
 */
export function installArchitecture(open) {
  if (!open || open.userData.architectureInstalled) return;
  open.userData.architectureInstalled = true;

  const M = getMaterials();
  const shell = new THREE.Group();
  shell.name = 'arch_shell';

  // ---- 1. Cutaway slab architectural edge fascia (replaces raw white Styrofoam edge) ----
  // Front cutaway edge (z = +6.18) and Right cutaway edge (x = +8.18)
  addBox(shell, M.charcoal, 16.44, 0.34, 0.05, 0, -0.19, 6.21, { noShadow: true });
  addBox(shell, M.charcoal, 0.05, 0.34, 12.44, 8.21, -0.19, 0, { noShadow: true });
  addBox(shell, M.charcoal, 16.44, 0.34, 0.05, 0, -0.19, -6.21, { noShadow: true });
  addBox(shell, M.charcoal, 0.05, 0.34, 12.44, -8.21, -0.19, 0, { noShadow: true });
  // Slim warm bronze/oak floor edge reveal nosing at slab top
  addBox(shell, M.bronze, 16.46, 0.032, 0.06, 0, -0.008, 6.21, { noShadow: true });
  addBox(shell, M.bronze, 0.06, 0.032, 12.46, 8.21, -0.008, 0, { noShadow: true });

  // ---- 2. Back Curtain Wall Architecture (z = -6.0) ----
  // Honed travertine window sill & low architectural baseboard apron
  addBox(shell, M.travertine, 16.0, 0.11, 0.24, 0, 0.055, -5.89);
  addBox(shell, M.bronze, 16.0, 0.018, 0.26, 0, 0.115, -5.89);

  // Structural dark steel I-beam pilasters along the glass facade (cast strong architectural shadows)
  for (const x of [-7.94, -4.0, 0.0, 4.0, 7.94]) {
    addBox(shell, M.obsidian, 0.14, 2.70, 0.18, x, 1.35, -5.92);
    // Subtle brushed brass reveal trim on the interior face of each structural column
    addBox(shell, M.brass, 0.018, 2.54, 0.02, x, 1.35, -5.825);
  }
  // Intermediate slim aluminum mullions
  for (const x of [-6.0, -2.0, 2.0, 6.0]) {
    addBox(shell, M.charcoal, 0.055, 2.66, 0.09, x, 1.33, -5.96);
  }
  // Mid-height architectural transom bar across upper window bay (casts horizontal light stripe)
  addBox(shell, M.charcoal, 16.0, 0.05, 0.09, 0, 2.18, -5.95);

  // Recessed ceiling valance soffit along the back window wall + warm indirect cove strip
  addBox(shell, M.plasterWarm, 16.2, 0.16, 0.40, 0, 2.62, -5.82);
  addBox(shell, M.obsidian, 16.2, 0.024, 0.04, 0, 2.545, -5.63);
  addBox(shell, M.coveGlow, 15.6, 0.016, 0.04, 0, 2.535, -5.70, { noShadow: true });

  // Exterior architectural brise-soleil louvers & balcony rail edge just outside z = -6.0
  addBox(shell, M.bronze, 16.3, 0.03, 0.28, 0, 2.64, -6.24);
  addBox(shell, M.charcoal, 16.3, 0.022, 0.18, 0, 2.44, -6.22);
  addBox(shell, M.charcoal, 16.3, 0.04, 0.32, 0, 0.02, -6.26);

  // Tactile sheer Belgian linen architectural drapes gathered beside the structural columns
  const drapeGeo = buildPleatedDrapeGeometry(0.42, 2.48, 0.10, 7);
  for (const dx of [-7.58, -4.34, -3.66, -0.34, 0.34, 3.66, 4.34, 7.62]) {
    addMesh(shell, drapeGeo, M.drapeSheer, dx, 1.30, -5.73, 0, 0, 0, { noShadow: true });
  }

  // ---- 3. Left Wall Architectural Framing (x = -8.0) ----
  // Left wall top cap & ceiling valance soffit + indirect warm cove wash
  addBox(shell, M.plasterWarm, 0.36, 0.16, 12.2, -7.84, 2.62, 0);
  addBox(shell, M.obsidian, 0.03, 0.024, 12.2, -7.67, 2.545, 0);
  addBox(shell, M.coveGlow, 0.04, 0.016, 11.4, -7.74, 2.535, 0, { noShadow: true });
  // Continuous baseboard skirting along left wall
  addBox(shell, M.walnut, 0.035, 0.11, 12.0, -7.972, 0.055, 0);
  addBox(shell, M.brass, 0.038, 0.012, 12.0, -7.970, 0.112, 0);

  // Measure real display and wall positions from floor_open (works identically for office.glb and placeholder)
  open.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(open.matrixWorld).invert();
  const localBox = (node) => {
    if (!node) return null;
    const b = new THREE.Box3();
    node.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const tmpB = o.geometry.boundingBox.clone();
      tmpB.applyMatrix4(new THREE.Matrix4().multiplyMatrices(invRoot, o.matrixWorld));
      b.union(tmpB);
    });
    return b.isEmpty() ? null : b;
  };
  const wsBox = localBox(open.getObjectByName('wall_screen'));
  const tbBox = localBox(open.getObjectByName('task_board'));
  const wlBox = localBox(open.getObjectByName('baked_wall_left'));
  const displayMinX = Math.min(wsBox ? wsBox.min.x : -7.96, tbBox ? tbBox.min.x : -7.96);
  const wallBaseX = wlBox ? wlBox.max.x : -7.995;
  const pbrWallX = Math.min(displayMinX - 0.005, wallBaseX + 0.005);

  // Architectural recessed frames & brass gallery picture-lights around wall_screen & task_board
  if (wsBox) {
    const s = wsBox.getSize(new THREE.Vector3()), c = wsBox.getCenter(new THREE.Vector3());
    buildWallDisplayBezel(shell, M, c.z, c.y, Math.max(1.2, s.z), Math.max(0.8, s.y), true, pbrWallX + 0.008);
  } else {
    buildWallDisplayBezel(shell, M, -4.3, 1.50, 2.64, 1.50, true, pbrWallX + 0.008);
  }
  if (tbBox) {
    const s = tbBox.getSize(new THREE.Vector3()), c = tbBox.getCenter(new THREE.Vector3());
    buildWallDisplayBezel(shell, M, c.z, c.y, Math.max(1.2, s.z), Math.max(0.8, s.y), false, pbrWallX + 0.008);
  } else {
    buildWallDisplayBezel(shell, M, 0.10, 1.45, 3.04, 1.54, false, pbrWallX + 0.008);
  }

  // Partial cutaway ceiling header beams along back/left edge only (adds architectural gravity without blocking view)
  for (const bx of [-4.0, 0.0, 4.0]) {
    addBox(shell, M.walnut, 0.14, 0.15, 1.75, bx, 2.62, -5.02);
  }
  for (const bz of [-2.2, 1.9]) {
    addBox(shell, M.walnut, 1.35, 0.14, 0.13, -7.25, 2.62, bz);
  }

  // Slim matte-black studio ceiling lighting track above the left/back work aisle
  addBox(shell, M.obsidian, 9.4, 0.026, 0.038, -2.5, 2.54, -4.25);
  for (const lx of [-6.0, -3.55, -1.05, 1.45]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.10, 12), M.obsidian);
    can.position.set(lx, 2.47, -4.22);
    can.rotation.x = 0.35;
    shell.add(can);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.012, 12), M.brass);
    ring.position.set(lx, 2.43, -4.20);
    ring.rotation.x = 0.35;
    shell.add(ring);
  }

  open.add(shell);

  // ---- 4. Per-Floor Distinct Architectural Surfaces (floor + left wall + signature trim) ----
  attachFloorArchitecture(open, 'style_media', 'media', pbrWallX);
  attachFloorArchitecture(open, 'style_library', 'library', pbrWallX);
  attachFloorArchitecture(open, 'style_sofa', 'sofa', pbrWallX);
  attachFloorArchitecture(open, 'style_meeting', 'media', pbrWallX);
}

function buildWallDisplayBezel(parent, M, zc, yc, w, h, isScreen, x = -7.978) {
  const frameMat = isScreen ? M.obsidian : M.walnut;
  const t = 0.042;
  const d = 0.036;
  // Top, bottom, left, right frame bars around the display
  addBox(parent, frameMat, d, t, w + t * 2, x, yc + h / 2 + t / 2, zc);
  addBox(parent, frameMat, d, t, w + t * 2, x, yc - h / 2 - t / 2, zc);
  addBox(parent, frameMat, d, h, t, x, yc, zc - w / 2 - t / 2);
  addBox(parent, frameMat, d, h, t, x, yc, zc + w / 2 + t / 2);

  // Brass museum picture light mounted above the board/screen
  const ly = yc + h / 2 + 0.15;
  const barLen = Math.min(1.1, w * 0.42);
  for (const dz of [-barLen * 0.36, barLen * 0.36]) {
    addBox(parent, M.brass, 0.18, 0.014, 0.014, -7.89, ly, zc + dz);
  }
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, barLen, 12), M.brass);
  hood.rotation.x = Math.PI / 2;
  hood.position.set(-7.80, ly - 0.006, zc);
  parent.add(hood);
  addBox(parent, M.coveGlow, 0.014, 0.008, barLen - 0.06, -7.80, ly - 0.022, zc, { noShadow: true });
}

function buildPleatedDrapeGeometry(width, height, depth, folds) {
  const segX = folds * 6;
  const segY = 6;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x / width) + 0.5;
    const v = 0.5 - (y / height); // 0 at top, 1 at bottom
    const wave = Math.sin(u * Math.PI * 2 * folds);
    // Slightly fuller ripples near the bottom hem
    const zOff = wave * depth * (0.45 + 0.55 * v);
    const taper = 1 - 0.06 * Math.sin(v * Math.PI);
    pos.setX(i, x * taper);
    pos.setZ(i, zOff);
  }
  geo.computeVertexNormals();
  return geo;
}

function attachFloorArchitecture(open, groupName, kind, pbrWallX = -7.988) {
  const g = open.getObjectByName(groupName);
  if (!g) return;
  const M = getMaterials();
  const wrap = new THREE.Group();
  wrap.name = `arch_surface_${kind}`;

  // Full-room PBR architectural floor (cleanly supersedes flat baked_floor + legacy patches)
  const floorMat = getFloorMaterial(kind === 'sofa' ? 'ops' : kind);
  const floorGeo = new THREE.PlaneGeometry(16.0, 12.0).rotateX(-Math.PI / 2);
  const floorMesh = addMesh(wrap, floorGeo, floorMat, 0, 0.004, 0, 0, 0, 0, { floorSurface: true, keep: true });
  floorMesh.name = `pbr_floor_${kind}`;

  // Per-floor PBR left wall finish (sits just in front of baked_wall_left, strictly behind wall_screen / task_board)
  const wallMat = getWallMaterial(kind === 'sofa' ? 'ops' : kind);
  const wallGeo = new THREE.PlaneGeometry(12.0, 2.7).rotateY(Math.PI / 2);
  const wallMesh = addMesh(wrap, wallGeo, wallMat, pbrWallX, 1.35, 0, 0, 0, 0, { keep: true });
  wallMesh.name = `pbr_wall_${kind}`;

  if (kind === 'media') {
    // 1F 发文: Warm European oak vertical acoustic slat feature wall on front-left + subtle studio sconces
    const slatW = 2.65, slatH = 2.24, zc = 3.55;
    addBox(wrap, M.woolDark, 0.018, slatH, slatW, -7.972, 1.28, zc);
    const n = 22;
    const step = slatW / n;
    for (let i = 0; i < n; i++) {
      const sz = zc - slatW / 2 + step * (i + 0.5);
      addBox(wrap, M.oak, 0.032, slatH - 0.04, step * 0.56, -7.956, 1.28, sz);
    }
    // Warm architectural wall sconce between screen and task board
    buildWallSconce(wrap, M, -7.96, 1.88, -2.22);
    buildWallSconce(wrap, M, -7.96, 1.88, 1.98);
    // Warm linen acoustic ceiling baffles over the back media window bay
    for (let i = 0; i < 4; i++) {
      addBox(wrap, M.linen, 3.2, 0.14, 0.04, -2.0, 2.56, -5.28 + i * 0.28);
    }
  } else if (kind === 'library') {
    // 2F 调研: Deep walnut pilasters + brass chair rail + warm brass library sconces
    addBox(wrap, M.walnut, 0.045, 0.055, 12.0, -7.965, 1.05, 0);
    addBox(wrap, M.brass, 0.05, 0.012, 12.0, -7.962, 1.08, 0);
    for (const pz of [-5.82, -2.22, 1.95, 5.65]) {
      addBox(wrap, M.walnut, 0.075, 2.52, 0.14, -7.95, 1.32, pz);
    }
    buildWallSconce(wrap, M, -7.96, 1.92, -2.22, true);
    buildWallSconce(wrap, M, -7.96, 1.92, 1.95, true);
    buildWallSconce(wrap, M, -7.96, 1.92, 3.85, true);
    // Warm timber cornice beam along left wall top
    addBox(wrap, M.walnut, 0.18, 0.10, 12.0, -7.90, 2.54, 0);
  } else {
    // 3F 运营: Fluted natural oak wall accent + brushed brass inlay + zellige pantry backsplash band
    const slatW = 2.60, slatH = 2.20, zc = 3.55;
    addBox(wrap, M.oak, 0.016, slatH, slatW, -7.972, 1.26, zc);
    for (let i = 0; i < 24; i++) {
      const sz = zc - slatW / 2 + (slatW / 24) * (i + 0.5);
      const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, slatH - 0.04, 8), M.ash);
      flute.position.set(-7.956, 1.26, sz);
      wrap.add(flute);
    }
    // Horizontal brushed brass gallery trim on left wall
    addBox(wrap, M.brass, 0.02, 0.014, 12.0, -7.974, 0.62, 0);
    buildWallSconce(wrap, M, -7.96, 1.88, -2.22);
    buildWallSconce(wrap, M, -7.96, 1.88, 1.98);

    // Artisan glazed zellige ceramic tile backsplash strip behind the 3F tea pantry counter (leaves upper window open!)
    const tilePanel = new THREE.Mesh(new RoundedBoxGeometry(3.85, 0.56, 0.04, 2, 0.01), M.zellige);
    tilePanel.position.set(5.95, 1.32, -5.80);
    wrap.add(tilePanel);
    // Floating walnut + brass display shelf over the zellige tile backsplash
    addBox(wrap, M.walnut, 3.65, 0.034, 0.22, 5.95, 1.56, -5.70);
    addBox(wrap, M.brass, 3.65, 0.012, 0.016, 5.95, 1.585, -5.60);
    // Warm under-shelf pantry LED bar
    addBox(wrap, M.coveGlow, 3.40, 0.01, 0.025, 5.95, 1.538, -5.72, { noShadow: true });
  }

  g.add(wrap);
}

function buildWallSconce(parent, M, x, y, z, brassBody = false) {
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.022, 14), brassBody ? M.brass : M.obsidian);
  back.rotation.z = Math.PI / 2;
  back.position.set(x + 0.01, y, z);
  parent.add(back);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8), M.brass);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(x + 0.055, y, z);
  parent.add(arm);

  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 10), M.lampBulbWarm);
  globe.position.set(x + 0.115, y + 0.02, z);
  globe.userData.noShadow = true;
  parent.add(globe);
}
