// Shared procedural PBR texture & material library + botanical plant builder.
// Every texture is generated deterministically on offscreen canvases and cached so
// all three floors share GPU materials cleanly and keep VRAM / draw calls low.
import * as THREE from 'three';

const TEX_CACHE = new Map();
const MAT_CACHE = new Map();
const GEO_CACHE = new Map();

export function mulberry(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s) {
  let h = 2166136261;
  for (const ch of String(s)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function cachedTex(key, build) {
  if (!TEX_CACHE.has(key)) TEX_CACHE.set(key, build());
  return TEX_CACHE.get(key);
}

export function cachedGeo(key, build) {
  if (!GEO_CACHE.has(key)) GEO_CACHE.set(key, build());
  return GEO_CACHE.get(key);
}

export function cachedMat(key, build) {
  if (!MAT_CACHE.has(key)) MAT_CACHE.set(key, build());
  return MAT_CACHE.get(key);
}

function makeCanvasTex(w, h, draw, { srgb = true, repeat = null, anisotropy = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h, c);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

// Fast 2D smooth value noise for organic plaster, wood, marble, and weave
function makeNoise2D(seed, size = 64) {
  const rnd = mulberry(seed);
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rnd();
  const sample = (x, y) => {
    const xi = ((Math.floor(x) % size) + size) % size;
    const yi = ((Math.floor(y) % size) + size) % size;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const x1 = (xi + 1) % size;
    const y1 = (yi + 1) % size;
    const a = grid[yi * size + xi];
    const b = grid[yi * size + x1];
    const c = grid[y1 * size + xi];
    const d = grid[y1 * size + x1];
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
  return (x, y) =>
    sample(x, y) * 0.55 +
    sample(x * 2.03 + 11.7, y * 2.03 + 5.3) * 0.30 +
    sample(x * 4.07 + 23.1, y * 4.07 + 19.4) * 0.15;
}

// ---------------- Wood PBR sets ----------------

function woodTextureSet(variant, baseHex, darkRgba, lightRgba, seed) {
  return cachedTex(`wood_${variant}`, () => {
    const S = 512;
    const n2 = makeNoise2D(seed, 64);
    const rnd = mulberry(seed + 13);

    const color = makeCanvasTex(S, S, (g) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 110; i++) {
        const y = rnd() * S;
        const h = 2 + rnd() * 14;
        g.fillStyle = rnd() < 0.55 ? darkRgba : lightRgba;
        g.beginPath();
        g.ellipse(S * 0.5, y, S * (0.65 + rnd() * 0.45), h, (rnd() - 0.5) * 0.04, 0, Math.PI * 2);
        g.fill();
      }
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const warp = n2(x * 0.015, y * 0.05) * 9;
          const ring = Math.sin((y * 0.19 + warp) * 1.15);
          const pore = (rnd() - 0.5) * 7 + Math.sin(x * 0.35 + y * 0.08) * 1.8;
          const delta = ring * 7.5 + pore;
          d[i] = Math.max(0, Math.min(255, d[i] + delta));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + delta * 0.88));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + delta * 0.72));
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: true, repeat: [1.5, 1.5], anisotropy: 8 });

    const bump = makeCanvasTex(S, S, (g) => {
      const img = g.createImageData(S, S);
      const d = img.data;
      const rndB = mulberry(seed + 91);
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const warp = n2(x * 0.015, y * 0.05) * 9;
          const ring = Math.sin((y * 0.19 + warp) * 1.15) * 28;
          const pore = (rndB() - 0.5) * 22;
          const v = Math.max(0, Math.min(255, 128 + ring + pore));
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [1.5, 1.5], anisotropy: 4 });

    return { map: color, bumpMap: bump };
  });
}

// ---------------- Fabric, Leather, Stone, Tile PBR sets ----------------

function fabricTextureSet(variant, baseHex, seed, repeat = [4, 4]) {
  return cachedTex(`fab_${variant}`, () => {
    const S = 256;
    const rnd = mulberry(seed);
    const n2 = makeNoise2D(seed + 5, 32);
    const map = makeCanvasTex(S, S, (g) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, S, S);
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const warp = ((x & 2) ? 5 : -4) * ((y & 1) ? 1 : 0.4);
          const weft = ((y & 2) ? -4 : 5) * ((x & 1) ? 1 : 0.4);
          const slub = (n2(x * 0.08, y * 0.08) - 0.5) * 16;
          const v = warp + weft + slub + (rnd() - 0.5) * 9;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.98));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.94));
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: true, repeat, anisotropy: 4 });

    const bump = makeCanvasTex(S, S, (g) => {
      const img = g.createImageData(S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const weave = (((x >> 1) + (y >> 1)) & 1) ? 162 : 96;
          const fine = ((x & 1) ? 14 : -14) + ((y & 1) ? -10 : 10);
          const v = Math.max(0, Math.min(255, weave + fine));
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat, anisotropy: 4 });

    return { map, bumpMap: bump };
  });
}

function leatherTextureSet(variant, baseHex, seed) {
  return cachedTex(`leather_${variant}`, () => {
    const S = 256;
    const n2 = makeNoise2D(seed, 48);
    const rnd = mulberry(seed + 7);
    const map = makeCanvasTex(S, S, (g) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, S, S);
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const pebble = (n2(x * 0.22, y * 0.22) - 0.5) * 18;
          const patina = (n2(x * 0.03, y * 0.03) - 0.5) * 16;
          const v = pebble + patina + (rnd() - 0.5) * 5;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.85));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.7));
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: true, repeat: [2, 2], anisotropy: 4 });

    const bump = makeCanvasTex(S, S, (g) => {
      const img = g.createImageData(S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const v = Math.max(0, Math.min(255, 128 + (n2(x * 0.26, y * 0.26) - 0.5) * 110));
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [2, 2], anisotropy: 4 });

    return { map, bumpMap: bump };
  });
}

function stoneTextureSet(variant, baseHex, veinHex, seed, repeat = [2, 2]) {
  return cachedTex(`stone_${variant}`, () => {
    const S = 512;
    const n2 = makeNoise2D(seed, 64);
    const rnd = mulberry(seed + 19);
    const map = makeCanvasTex(S, S, (g) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, S, S);
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const cloud = (n2(x * 0.018, y * 0.028) - 0.5) * 18;
          const streak = Math.sin(y * 0.06 + n2(x * 0.02, y * 0.02) * 8) * 6;
          const grain = (rnd() - 0.5) * 5;
          const v = cloud + streak + grain;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.96));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.90));
        }
      }
      g.putImageData(img, 0, 0);
      // delicate travertine mineral veins
      g.strokeStyle = veinHex;
      g.globalAlpha = 0.22;
      for (let k = 0; k < 10; k++) {
        g.lineWidth = 0.8 + rnd() * 2.2;
        g.beginPath();
        let vx = 0;
        let vy = rnd() * S;
        g.moveTo(vx, vy);
        while (vx < S) {
          vx += 24 + rnd() * 26;
          vy += (rnd() - 0.5) * 14;
          g.lineTo(vx, vy);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    }, { srgb: true, repeat, anisotropy: 8 });

    const bump = makeCanvasTex(S, S, (g) => {
      const img = g.createImageData(S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const v = Math.max(0, Math.min(255, 128 + (n2(x * 0.05, y * 0.09) - 0.5) * 55));
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat, anisotropy: 4 });

    return { map, bumpMap: bump };
  });
}

function zelligeTextureSet() {
  return cachedTex('zellige_pantry', () => {
    const S = 512;
    const cols = 8;
    const rows = 8;
    const tw = S / cols;
    const th = S / rows;
    const rnd = mulberry(404);
    const palette = ['#EDE6DA', '#E7DFD2', '#F0EAE0', '#E3DACB', '#ECE4D6', '#DFD6C7'];

    const map = makeCanvasTex(S, S, (g) => {
      g.fillStyle = '#C9C0B3';
      g.fillRect(0, 0, S, S);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * tw + 2;
          const y = r * th + 2;
          const w = tw - 4;
          const h = th - 4;
          g.fillStyle = palette[Math.floor(rnd() * palette.length)];
          g.fillRect(x, y, w, h);
          const grad = g.createLinearGradient(x, y, x + w, y + h);
          grad.addColorStop(0, `rgba(255,255,255,${0.08 + rnd() * 0.1})`);
          grad.addColorStop(1, `rgba(110,95,78,${0.05 + rnd() * 0.07})`);
          g.fillStyle = grad;
          g.fillRect(x, y, w, h);
        }
      }
    }, { srgb: true, repeat: [2, 1], anisotropy: 8 });

    const bump = makeCanvasTex(S, S, (g) => {
      g.fillStyle = '#505050';
      g.fillRect(0, 0, S, S);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * tw + 2;
          const y = r * th + 2;
          const shade = Math.round(165 + rnd() * 45);
          g.fillStyle = `rgb(${shade},${shade},${shade})`;
          g.fillRect(x, y, tw - 4, th - 4);
        }
      }
    }, { srgb: false, repeat: [2, 1], anisotropy: 4 });

    return { map, bumpMap: bump };
  });
}

// ---------------- Shared Architectural & Furniture Material Palette ----------------

export function getMaterials() {
  return cachedMat('__palette__', () => {
    const oakTex = woodTextureSet('oak', '#BC946B', 'rgba(84,52,26,0.09)', 'rgba(246,222,188,0.08)', 42);
    const walnutTex = woodTextureSet('walnut', '#63432E', 'rgba(28,15,8,0.16)', 'rgba(155,112,76,0.09)', 84);
    const smokedTex = woodTextureSet('smoked', '#8A6B50', 'rgba(42,28,16,0.13)', 'rgba(204,174,142,0.08)', 126);
    const ashTex = woodTextureSet('ash', '#D6C2A3', 'rgba(130,104,74,0.08)', 'rgba(255,246,230,0.09)', 168);
    const boucleTex = fabricTextureSet('boucle', '#DFD9CE', 210, [4, 4]);
    const linenTex = fabricTextureSet('linen', '#EAE4D8', 252, [5, 5]);
    const woolDarkTex = fabricTextureSet('wool_dark', '#3D3B38', 294, [4, 4]);
    const sageFabTex = fabricTextureSet('sage_fab', '#85917E', 336, [4, 4]);
    const clayFabTex = fabricTextureSet('clay_fab', '#B4836B', 378, [4, 4]);
    const leatherTex = leatherTextureSet('cognac', '#8C5432', 420);
    const leatherDarkTex = leatherTextureSet('espresso', '#3B2C24', 462);
    const travertineTex = stoneTextureSet('travertine', '#E4DDD0', '#B9AC98', 504, [2, 2]);
    const darkStoneTex = stoneTextureSet('dark_stone', '#3C3A38', '#5E5B56', 546, [2, 2]);
    const zelligeTex = zelligeTextureSet();

    const std = (name, props) => new THREE.MeshStandardMaterial({ name, ...props });

    return {
      oak: std('pbr_oak', { color: 0xffffff, map: oakTex.map, bumpMap: oakTex.bumpMap, bumpScale: 0.008, roughness: 0.48, metalness: 0.02 }),
      walnut: std('pbr_walnut', { color: 0xffffff, map: walnutTex.map, bumpMap: walnutTex.bumpMap, bumpScale: 0.01, roughness: 0.42, metalness: 0.03 }),
      smokedOak: std('pbr_smoked_oak', { color: 0xffffff, map: smokedTex.map, bumpMap: smokedTex.bumpMap, bumpScale: 0.009, roughness: 0.46, metalness: 0.02 }),
      ash: std('pbr_ash', { color: 0xffffff, map: ashTex.map, bumpMap: ashTex.bumpMap, bumpScale: 0.007, roughness: 0.52, metalness: 0.02 }),

      charcoal: std('pbr_charcoal', { color: 0x262524, roughness: 0.42, metalness: 0.62 }),
      obsidian: std('pbr_obsidian', { color: 0x1A1918, roughness: 0.36, metalness: 0.7 }),
      brass: std('pbr_brass', { color: 0xC6A266, roughness: 0.28, metalness: 0.86 }),
      bronze: std('pbr_bronze', { color: 0x5B4B3B, roughness: 0.36, metalness: 0.78 }),
      steel: std('pbr_steel', { color: 0xB8BDC2, roughness: 0.26, metalness: 0.85 }),
      aluminum: std('pbr_aluminum', { color: 0xC8CBCF, roughness: 0.28, metalness: 0.82 }),

      plasterWarm: std('pbr_plaster_warm', { color: 0xEBE4D9, roughness: 0.86, metalness: 0.0 }),
      creamCabinet: std('pbr_cream_cab', { color: 0xE6E0D5, roughness: 0.58, metalness: 0.02 }),
      oliveCabinet: std('pbr_olive_cab', { color: 0x4A5346, roughness: 0.54, metalness: 0.04 }),
      travertine: std('pbr_travertine', { color: 0xffffff, map: travertineTex.map, bumpMap: travertineTex.bumpMap, bumpScale: 0.008, roughness: 0.38, metalness: 0.04 }),
      darkStone: std('pbr_dark_stone', { color: 0xffffff, map: darkStoneTex.map, bumpMap: darkStoneTex.bumpMap, bumpScale: 0.008, roughness: 0.36, metalness: 0.08 }),
      zellige: std('pbr_zellige', { color: 0xffffff, map: zelligeTex.map, bumpMap: zelligeTex.bumpMap, bumpScale: 0.014, roughness: 0.26, metalness: 0.06 }),

      boucle: std('pbr_boucle', { color: 0xffffff, map: boucleTex.map, bumpMap: boucleTex.bumpMap, bumpScale: 0.014, roughness: 0.92, metalness: 0.0 }),
      linen: std('pbr_linen', { color: 0xffffff, map: linenTex.map, bumpMap: linenTex.bumpMap, bumpScale: 0.01, roughness: 0.88, metalness: 0.0 }),
      woolDark: std('pbr_wool_dark', { color: 0xffffff, map: woolDarkTex.map, bumpMap: woolDarkTex.bumpMap, bumpScale: 0.012, roughness: 0.9, metalness: 0.0 }),
      sageFab: std('pbr_sage_fab', { color: 0xffffff, map: sageFabTex.map, bumpMap: sageFabTex.bumpMap, bumpScale: 0.012, roughness: 0.9, metalness: 0.0 }),
      clayFab: std('pbr_clay_fab', { color: 0xffffff, map: clayFabTex.map, bumpMap: clayFabTex.bumpMap, bumpScale: 0.012, roughness: 0.9, metalness: 0.0 }),
      leather: std('pbr_leather', { color: 0xffffff, map: leatherTex.map, bumpMap: leatherTex.bumpMap, bumpScale: 0.01, roughness: 0.42, metalness: 0.04 }),
      leatherDark: std('pbr_leather_dark', { color: 0xffffff, map: leatherDarkTex.map, bumpMap: leatherDarkTex.bumpMap, bumpScale: 0.01, roughness: 0.44, metalness: 0.04 }),

      drapeSheer: new THREE.MeshStandardMaterial({
        name: 'pbr_drape_sheer', color: 0xF3EDE2, map: linenTex.map, roughness: 0.92, metalness: 0.0,
        transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false,
      }),

      ceramicCream: std('pbr_ceramic_cream', { color: 0xEFEAE0, roughness: 0.34, metalness: 0.04 }),
      ceramicClay: std('pbr_ceramic_clay', { color: 0xB87B5B, roughness: 0.56, metalness: 0.02 }),
      ceramicSage: std('pbr_ceramic_sage', { color: 0x7A8B7A, roughness: 0.38, metalness: 0.04 }),
      ceramicDark: std('pbr_ceramic_dark', { color: 0x353331, roughness: 0.40, metalness: 0.06 }),
      soil: std('pbr_soil', { color: 0x33271E, roughness: 0.96, metalness: 0.0 }),

      leafDeep: std('pbr_leaf_deep', { color: 0x334B31, roughness: 0.56, metalness: 0.02, side: THREE.DoubleSide }),
      leafMid: std('pbr_leaf_mid', { color: 0x45603E, roughness: 0.52, metalness: 0.02, side: THREE.DoubleSide }),
      leafOlive: std('pbr_leaf_olive', { color: 0x5D6F4B, roughness: 0.58, metalness: 0.02, side: THREE.DoubleSide }),
      stemWood: std('pbr_stem_wood', { color: 0x5B4736, roughness: 0.85, metalness: 0.0 }),

      paperWarm: std('pbr_paper_warm', { color: 0xF2ECE0, roughness: 0.88, metalness: 0.0 }),
      paperCream: std('pbr_paper_cream', { color: 0xE5DCCB, roughness: 0.88, metalness: 0.0 }),
      paperSlate: std('pbr_paper_slate', { color: 0xD2CCC1, roughness: 0.88, metalness: 0.0 }),

      glassClear: new THREE.MeshPhysicalMaterial({
        name: 'pbr_glass_clear', color: 0xDCE6EC, roughness: 0.08, metalness: 0.05,
        transmission: 0.0, transparent: true, opacity: 0.34, clearcoat: 1.0, clearcoatRoughness: 0.06,
      }),
      lampShadeWarm: std('pbr_lamp_shade_warm', {
        color: 0xF4EBD9, emissive: 0xFFB866, emissiveIntensity: 0.35, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide,
      }),
      lampBulbWarm: std('night_lamp', {
        color: 0xFFF2D6, emissive: 0xFFC57A, emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.0,
      }),
      coveGlow: std('pbr_cove_glow', {
        color: 0xFFE6BE, emissive: 0xFFCC88, emissiveIntensity: 0.85, roughness: 0.5, metalness: 0.0,
      }),
    };
  });
}

// ---------------- Full-Room Architectural Floor Materials (per floor!) ----------------

function applyRoomEdgeAO(g, W, H, strength = 1) {
  // Left wall (x = -8 => canvas left x = 0)
  const leftAO = g.createLinearGradient(0, 0, W * 0.10, 0);
  leftAO.addColorStop(0, `rgba(24,18,12,${0.34 * strength})`);
  leftAO.addColorStop(0.35, `rgba(28,22,16,${0.12 * strength})`);
  leftAO.addColorStop(1, 'rgba(28,22,16,0)');
  g.fillStyle = leftAO;
  g.fillRect(0, 0, W * 0.10, H);

  // Back window wall (z = -6 => canvas top y = 0)
  const backAO = g.createLinearGradient(0, 0, 0, H * 0.09);
  backAO.addColorStop(0, `rgba(24,18,12,${0.26 * strength})`);
  backAO.addColorStop(0.4, `rgba(28,22,16,${0.08 * strength})`);
  backAO.addColorStop(1, 'rgba(28,22,16,0)');
  g.fillStyle = backAO;
  g.fillRect(0, 0, W, H * 0.09);

  // Subtle depth vignette near front-right cutaway edge so floor slab feels sculptural
  const frontEdge = g.createLinearGradient(0, H * 0.92, 0, H);
  frontEdge.addColorStop(0, 'rgba(24,18,12,0)');
  frontEdge.addColorStop(1, `rgba(24,18,12,${0.10 * strength})`);
  g.fillStyle = frontEdge;
  g.fillRect(0, H * 0.92, W, H * 0.08);
}

function drawWoodPlanks(g, x0, x1, W, H, { palette, seamColor, plankH, plankW, seed, roughCtx = null, roughBase = 135 }) {
  const rnd = mulberry(seed);
  const n2 = makeNoise2D(seed + 31, 64);
  g.save();
  g.beginPath();
  g.rect(x0, 0, x1 - x0, H);
  g.clip();

  if (roughCtx) {
    roughCtx.save();
    roughCtx.beginPath();
    roughCtx.rect(x0, 0, x1 - x0, H);
    roughCtx.clip();
  }

  const rows = Math.ceil(H / plankH);
  for (let r = 0; r < rows; r++) {
    const y = r * plankH;
    let x = x0 - rnd() * plankW * 0.75;
    while (x < x1) {
      const len = plankW * (0.72 + rnd() * 0.56);
      const tone = palette[Math.floor(rnd() * palette.length)];
      g.fillStyle = tone;
      g.fillRect(x, y, len, plankH);

      // Subtle directional grain bands along the plank
      const streaks = 4 + Math.floor(rnd() * 5);
      for (let s = 0; s < streaks; s++) {
        const sy = y + rnd() * plankH;
        const sh = 1 + rnd() * 2.5;
        g.fillStyle = rnd() < 0.55 ? 'rgba(38,24,12,0.065)' : 'rgba(255,236,208,0.045)';
        g.fillRect(x + 1, sy, len - 2, sh);
      }

      // Subtle end-to-end tonal variation
      const grad = g.createLinearGradient(x, y, x + len, y + plankH);
      const v = (n2(x * 0.01, y * 0.02) - 0.5) * 0.08;
      grad.addColorStop(0, v > 0 ? `rgba(255,244,226,${v})` : `rgba(30,20,10,${-v})`);
      grad.addColorStop(1, v > 0 ? `rgba(30,20,10,${v * 0.6})` : `rgba(255,244,226,${-v * 0.5})`);
      g.fillStyle = grad;
      g.fillRect(x, y, len, plankH);

      // Plank bevel seam
      g.strokeStyle = seamColor;
      g.lineWidth = 1;
      g.strokeRect(x + 0.5, y + 0.5, len - 1, plankH - 1);

      if (roughCtx) {
        const rv = Math.max(82, Math.min(200, Math.round(roughBase + (rnd() - 0.5) * 34)));
        roughCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        roughCtx.fillRect(x, y, len, plankH);
        roughCtx.strokeStyle = 'rgb(220,220,220)';
        roughCtx.lineWidth = 1;
        roughCtx.strokeRect(x + 0.5, y + 0.5, len - 1, plankH - 1);
      }
      x += len;
    }
  }

  g.restore();
  if (roughCtx) roughCtx.restore();
}

function drawTravertineTiles(g, x0, x1, W, H, { seed, roughCtx = null }) {
  const rnd = mulberry(seed);
  const n2 = makeNoise2D(seed + 17, 64);
  const tileW = 72; // ~1.12m
  const tileH = 72;
  const tones = ['#DFD7C8', '#DAD1C1', '#E3DBD0', '#D5CCB9', '#E0D9CB', '#D8D0C2'];

  g.save();
  g.beginPath();
  g.rect(x0, 0, x1 - x0, H);
  g.clip();
  if (roughCtx) {
    roughCtx.save();
    roughCtx.beginPath();
    roughCtx.rect(x0, 0, x1 - x0, H);
    roughCtx.clip();
  }

  const rows = Math.ceil(H / tileH);
  for (let r = 0; r < rows; r++) {
    const y = r * tileH;
    const offset = (r % 2) * (tileW * 0.5);
    for (let x = x0 - offset; x < x1; x += tileW) {
      g.fillStyle = tones[Math.floor(rnd() * tones.length)];
      g.fillRect(x, y, tileW, tileH);

      // Soft stone veins & aggregate flecks
      for (let v = 0; v < 4; v++) {
        g.strokeStyle = rnd() < 0.5 ? 'rgba(130,116,96,0.12)' : 'rgba(255,250,242,0.14)';
        g.lineWidth = 0.8 + rnd() * 1.8;
        g.beginPath();
        const sy = y + rnd() * tileH;
        g.moveTo(x, sy);
        g.bezierCurveTo(x + tileW * 0.33, sy + (rnd() - 0.5) * 14, x + tileW * 0.66, sy + (rnd() - 0.5) * 14, x + tileW, sy + (rnd() - 0.5) * 10);
        g.stroke();
      }
      for (let sp = 0; sp < 14; sp++) {
        const sx = x + rnd() * tileW;
        const sy = y + rnd() * tileH;
        const sr = 0.8 + rnd() * 1.8;
        g.fillStyle = rnd() < 0.6 ? 'rgba(115,104,88,0.14)' : 'rgba(252,248,240,0.18)';
        g.fillRect(sx, sy, sr, sr);
      }

      // Subtle cloud shading
      const cl = (n2(x * 0.02, y * 0.02) - 0.5) * 0.07;
      g.fillStyle = cl > 0 ? `rgba(255,250,242,${cl})` : `rgba(60,52,40,${-cl})`;
      g.fillRect(x, y, tileW, tileH);

      // Honed stone grout line
      g.strokeStyle = 'rgba(104,94,80,0.28)';
      g.lineWidth = 1.1;
      g.strokeRect(x + 0.5, y + 0.5, tileW - 1, tileH - 1);

      if (roughCtx) {
        const rv = Math.round(92 + (rnd() - 0.5) * 26);
        roughCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        roughCtx.fillRect(x, y, tileW, tileH);
        roughCtx.strokeStyle = 'rgb(210,210,210)';
        roughCtx.lineWidth = 1.2;
        roughCtx.strokeRect(x + 0.5, y + 0.5, tileW - 1, tileH - 1);
      }
    }
  }

  g.restore();
  if (roughCtx) roughCtx.restore();
}

export function getFloorMaterial(kind) {
  return cachedMat(`arch_floor_${kind}`, () => {
    const W = 1024;
    const H = 768;
    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = W;
    roughCanvas.height = H;
    const rg = roughCanvas.getContext('2d');

    const map = makeCanvasTex(W, H, (g) => {
      if (kind === 'media') {
        // 1F 发文: Warm smoked European oak wide-plank studio parquet
        drawWoodPlanks(g, 0, W, W, H, {
          palette: ['#B38F6B', '#A98461', '#BC9873', '#9F7C5A', '#B89470', '#A58260'],
          seamColor: 'rgba(54,36,20,0.24)',
          plankH: 20,
          plankW: 138,
          seed: 101,
          roughCtx: rg,
          roughBase: 132,
        });
        applyRoomEdgeAO(g, W, H, 1.0);
      } else if (kind === 'library') {
        // 2F 调研: Deep warm roasted walnut wide-plank study floor
        drawWoodPlanks(g, 0, W, W, H, {
          palette: ['#6F5039', '#654732', '#78573F', '#5E422E', '#72533B', '#6A4C36'],
          seamColor: 'rgba(26,16,9,0.34)',
          plankH: 22,
          plankW: 148,
          seed: 202,
          roughCtx: rg,
          roughBase: 122,
        });
        applyRoomEdgeAO(g, W, H, 1.15);
      } else {
        // 3F 运营: Split natural white-oak work zone (x <= 2.55) + honed travertine lounge/pantry (x > 2.55)
        const splitX = Math.round(((2.55 + 8.0) / 16.0) * W);
        drawWoodPlanks(g, 0, splitX, W, H, {
          palette: ['#C9AC89', '#C0A27E', '#D1B695', '#B99B78', '#C6A986', '#CEB391'],
          seamColor: 'rgba(72,54,34,0.20)',
          plankH: 20,
          plankW: 132,
          seed: 303,
          roughCtx: rg,
          roughBase: 142,
        });
        drawTravertineTiles(g, splitX, W, W, H, { seed: 309, roughCtx: rg });
        // Recessed brushed brass inlay transition strip
        g.fillStyle = '#B89356';
        g.fillRect(splitX - 2, 0, 4, H);
        rg.fillStyle = 'rgb(70,70,70)';
        rg.fillRect(splitX - 2, 0, 4, H);
        applyRoomEdgeAO(g, W, H, 0.95);
      }
    }, { srgb: true, anisotropy: 8 });

    const roughTex = new THREE.CanvasTexture(roughCanvas);
    roughTex.anisotropy = 4;
    roughTex.needsUpdate = true;

    return new THREE.MeshStandardMaterial({
      name: `arch_floor_${kind}`,
      map,
      roughnessMap: roughTex,
      roughness: 0.96,
      metalness: 0.03,
      bumpMap: roughTex,
      bumpScale: 0.004,
    });
  });
}

// ---------------- Per-Floor Left Wall Materials (12m x 2.7m) ----------------

export function getWallMaterial(kind) {
  return cachedMat(`arch_wall_${kind}`, () => {
    const W = 1024;
    const H = 256;
    const n2 = makeNoise2D(kind === 'media' ? 601 : kind === 'library' ? 602 : 603, 64);

    const map = makeCanvasTex(W, H, (g) => {
      const base = kind === 'media' ? [232, 224, 212] : kind === 'library' ? [234, 226, 211] : [236, 228, 216];
      g.fillStyle = `rgb(${base.join(',')})`;
      g.fillRect(0, 0, W, H);

      // Venetian limewash plaster mottling
      const img = g.getImageData(0, 0, W, H);
      const d = img.data;
      const rnd = mulberry(hashStr(kind) + 55);
      for (let y = 0, i = 0; y < H; y++) {
        for (let x = 0; x < W; x++, i += 4) {
          const cloud = (n2(x * 0.015, y * 0.032) - 0.5) * 16;
          const trowel = Math.sin(x * 0.04 + n2(x * 0.02, y * 0.04) * 4) * 3.5;
          const fine = (rnd() - 0.5) * 4;
          const v = cloud + trowel + fine;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.96));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.90));
        }
      }
      g.putImageData(img, 0, 0);

      // 2F Library: rich dark olive-walnut wainscoting dado along the lower 39% of the wall
      if (kind === 'library') {
        const dadoTop = Math.round(H * 0.61);
        g.fillStyle = '#434B3F';
        g.fillRect(0, dadoTop, W, H - dadoTop);
        // Subtle recessed wainscoting frames
        const bays = 12;
        const bw = W / bays;
        for (let b = 0; b < bays; b++) {
          const bx = b * bw + 10;
          const by = dadoTop + 14;
          const pw = bw - 20;
          const ph = H - dadoTop - 28;
          g.strokeStyle = 'rgba(20,24,18,0.45)';
          g.lineWidth = 2;
          g.strokeRect(bx, by, pw, ph);
          g.strokeStyle = 'rgba(255,248,232,0.12)';
          g.lineWidth = 1;
          g.strokeRect(bx + 2, by + 2, pw - 4, ph - 4);
        }
        // Chair rail cap & shadow
        g.fillStyle = '#5B412D';
        g.fillRect(0, dadoTop - 5, W, 6);
        g.fillStyle = 'rgba(22,16,10,0.22)';
        g.fillRect(0, dadoTop + 1, W, 5);
      }

      // Architectural ceiling cornice AO + floor baseboard AO + back-corner AO
      const topAO = g.createLinearGradient(0, 0, 0, 34);
      topAO.addColorStop(0, 'rgba(34,26,18,0.22)');
      topAO.addColorStop(1, 'rgba(34,26,18,0)');
      g.fillStyle = topAO;
      g.fillRect(0, 0, W, 34);

      const botAO = g.createLinearGradient(0, H - 32, 0, H);
      botAO.addColorStop(0, 'rgba(28,22,16,0)');
      botAO.addColorStop(1, 'rgba(28,22,16,0.28)');
      g.fillStyle = botAO;
      g.fillRect(0, H - 32, W, 32);

      const cornerAO = g.createLinearGradient(W - 96, 0, W, 0);
      cornerAO.addColorStop(0, 'rgba(28,22,16,0)');
      cornerAO.addColorStop(1, 'rgba(28,22,16,0.22)');
      g.fillStyle = cornerAO;
      g.fillRect(W - 96, 0, 96, H);
    }, { srgb: true, anisotropy: 8 });

    const bump = makeCanvasTex(W, H, (g) => {
      const img = g.createImageData(W, H);
      const d = img.data;
      for (let y = 0, i = 0; y < H; y++) {
        for (let x = 0; x < W; x++, i += 4) {
          const v = Math.max(0, Math.min(255, 128 + (n2(x * 0.04, y * 0.06) - 0.5) * 48));
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, anisotropy: 4 });

    return new THREE.MeshStandardMaterial({
      name: `arch_wall_${kind}`,
      map,
      bumpMap: bump,
      bumpScale: 0.005,
      roughness: kind === 'library' ? 0.78 : 0.85,
      metalness: 0.01,
    });
  });
}

// ---------------- Woven Rug PBR Builder ----------------

export function makeWovenRug(spec) {
  // spec: { name, x0, z0, x1, z1, base, accent, border, pattern: 'boucle'|'kilim'|'jute' }
  const w = spec.x1 - spec.x0;
  const d = spec.z1 - spec.z0;
  const cx = (spec.x0 + spec.x1) / 2;
  const cz = (spec.z0 + spec.z1) / 2;

  const mat = cachedMat(`pbr_rug_${spec.name}`, () => {
    const ppm = 88;
    const W = Math.min(1024, Math.max(128, Math.round(w * ppm)));
    const H = Math.min(1024, Math.max(128, Math.round(d * ppm)));
    const rnd = mulberry(hashStr(spec.name) + 19);

    const map = makeCanvasTex(W, H, (g) => {
      g.fillStyle = spec.base;
      g.fillRect(0, 0, W, H);

      // Pattern layer
      const pad = Math.round(Math.min(W, H) * 0.08);
      if (spec.pattern === 'kilim') {
        // Warm geometric heritage study carpet (subtle, muted, woven)
        g.strokeStyle = spec.border || '#6E4C3A';
        g.lineWidth = Math.max(3, Math.round(Math.min(W, H) * 0.025));
        g.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

        g.strokeStyle = spec.accent || '#B58E63';
        g.lineWidth = Math.max(2, Math.round(Math.min(W, H) * 0.01));
        g.strokeRect(pad * 1.45, pad * 1.45, W - pad * 2.9, H - pad * 2.9);

        // Subtle woven diamond trellis in center field
        const step = Math.max(26, Math.round(Math.min(W, H) * 0.14));
        g.strokeStyle = spec.accent || '#A98A63';
        g.globalAlpha = 0.24;
        g.lineWidth = 2;
        for (let y = pad * 2; y < H - pad * 2; y += step) {
          for (let x = pad * 2; x < W - pad * 2; x += step) {
            const mx = x + step * 0.5;
            const my = y + step * 0.5;
            const rx = step * 0.36;
            const ry = step * 0.32;
            g.beginPath();
            g.moveTo(mx, my - ry);
            g.lineTo(mx + rx, my);
            g.lineTo(mx, my + ry);
            g.lineTo(mx - rx, my);
            g.closePath();
            g.stroke();
            g.fillStyle = spec.border || '#6E4C3A';
            g.fillRect(mx - 3, my - 3, 6, 6);
          }
        }
        g.globalAlpha = 1;
      } else if (spec.pattern === 'boucle') {
        // Architectural ribbed bouclé rug with tonal end bands
        g.fillStyle = spec.accent || 'rgba(0,0,0,0.06)';
        g.globalAlpha = 0.22;
        const band = Math.round(W * 0.075);
        g.fillRect(pad * 0.6, pad * 0.5, band, H - pad);
        g.fillRect(W - pad * 0.6 - band, pad * 0.5, band, H - pad);
        g.globalAlpha = 1;
        g.strokeStyle = spec.border || 'rgba(60,48,36,0.16)';
        g.lineWidth = 2;
        g.strokeRect(pad * 0.6, pad * 0.5, W - pad * 1.2, H - pad);
      } else {
        // Natural braided jute / woven wool border
        g.strokeStyle = spec.border || 'rgba(85,68,48,0.20)';
        g.lineWidth = Math.max(3, Math.round(Math.min(W, H) * 0.03));
        g.strokeRect(pad * 0.7, pad * 0.7, W - pad * 1.4, H - pad * 1.4);
      }

      // Woven fiber grain + subtle pile variation
      const img = g.getImageData(0, 0, W, H);
      const data = img.data;
      for (let y = 0, i = 0; y < H; y++) {
        const rib = (y & 1) ? 5 : -4;
        for (let x = 0; x < W; x++, i += 4) {
          const weft = ((x % 3 === 0) ? 4 : -2);
          const v = rib + weft + (rnd() - 0.5) * 11;
          data[i] = Math.max(0, Math.min(255, data[i] + v));
          data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + v));
          data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + v * 0.96));
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: true, anisotropy: 8 });

    const bump = makeCanvasTex(256, 256, (g) => {
      const img = g.createImageData(256, 256);
      const d = img.data;
      for (let y = 0, i = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++, i += 4) {
          const v = 128 + ((y & 1) ? 28 : -28) + ((x % 3 === 0) ? 16 : -10);
          d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v));
          d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [Math.max(2, Math.round(w * 2)), Math.max(2, Math.round(d * 2))], anisotropy: 4 });

    return new THREE.MeshStandardMaterial({
      name: `pbr_rug_${spec.name}`,
      map,
      bumpMap: bump,
      bumpScale: 0.016,
      roughness: 0.95,
      metalness: 0.0,
    });
  });

  const group = new THREE.Group();
  group.name = `rug_${spec.name}`;
  const geo = new THREE.BoxGeometry(w, 0.016, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, 0.012, cz);
  mesh.userData.floorSurface = true;
  mesh.userData.keep = true;
  group.add(mesh);

  // Subtle floor contact shadow hugging the rug edge
  const sh = makeContactShadow(w + 0.14, d + 0.14, cx, cz, 0.18, 0.0052);
  sh.userData.keep = true;
  group.add(sh);

  return group;
}

// ---------------- Soft Ground Contact Shadow Decals ----------------

function contactTexture() {
  return cachedTex('pbr_contact_ao', () => makeCanvasTex(128, 128, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, s * 0.06, s / 2, s / 2, s * 0.5);
    grd.addColorStop(0, 'rgba(22,16,10,1)');
    grd.addColorStop(0.45, 'rgba(22,16,10,0.48)');
    grd.addColorStop(0.78, 'rgba(22,16,10,0.12)');
    grd.addColorStop(1, 'rgba(22,16,10,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }, { srgb: true, anisotropy: 2 }));
}

export function makeContactShadow(w, d, x, z, opacity = 0.24, y = 0.0075) {
  const key = `contact_mat_${opacity.toFixed(2)}`;
  const mat = cachedMat(key, () => new THREE.MeshBasicMaterial({
    name: key,
    color: 0xffffff,
    map: contactTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  }));
  const mesh = new THREE.Mesh(cachedGeo(`plane_1x1`, () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mat);
  mesh.scale.set(w, 1, d);
  mesh.position.set(x, y, z);
  mesh.renderOrder = -1;
  mesh.userData.noShadow = true;
  mesh.userData.keep = true;
  return mesh;
}

// ---------------- Sculpted Botanical Plant Builder (NO ugly cones!) ----------------

function getLeafGeometry() {
  return cachedGeo('botanical_leaf_blade', () => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.055, 0.04, 0.075, 0.14, 0.032, 0.23);
    shape.bezierCurveTo(0.015, 0.265, 0.004, 0.28, 0, 0.29);
    shape.bezierCurveTo(-0.004, 0.28, -0.015, 0.265, -0.032, 0.23);
    shape.bezierCurveTo(-0.075, 0.14, -0.055, 0.04, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      // Natural arch droop along length + subtle central midrib V-cupping
      const arch = -Math.pow(ly / 0.29, 2.0) * 0.068;
      const cup = Math.abs(lx) * 0.24;
      pos.setZ(i, arch + cup);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

function getSwordLeafGeometry() {
  return cachedGeo('botanical_sword_leaf', () => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.022, 0);
    shape.bezierCurveTo(-0.028, 0.12, -0.022, 0.26, 0, 0.36);
    shape.bezierCurveTo(0.022, 0.26, 0.028, 0.12, 0.022, 0);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape, 5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ly = pos.getY(i);
      const lx = pos.getX(i);
      pos.setZ(i, Math.sin(ly * 9) * 0.012 + Math.abs(lx) * 0.25);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Builds an architectural potted plant with sculpted leaves, organic branching stems,
 * dark soil, and a stoneware/terracotta planter.
 * kind: 'ficus' | 'calathea' | 'snake' | 'olive' | 'desk'
 */
export function buildBotanicalPlant(parent, { x, y = 0, z, scale = 1, seed = 1, kind = 'calathea', potStyle = null, shadow = true }) {
  const M = getMaterials();
  const rnd = mulberry(seed * 73 + 11);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const potMats = [M.ceramicCream, M.ceramicClay, M.ceramicSage, M.ceramicDark];
  const leafMats = [M.leafDeep, M.leafMid, M.leafOlive];
  const potMat = potStyle ? (M[potStyle] || potMats[seed % potMats.length]) : potMats[seed % potMats.length];

  const isDesk = kind === 'desk';
  const isTall = kind === 'ficus' || kind === 'olive';
  const potH = (isDesk ? 0.09 : isTall ? 0.36 : 0.22) * scale;
  const potR = (isDesk ? 0.052 : isTall ? 0.175 : 0.125) * scale;

  // Tapered ceramic pot with subtle rim collar
  const potGeo = new THREE.CylinderGeometry(potR, potR * 0.80, potH, 16);
  const potMesh = new THREE.Mesh(potGeo, potMat);
  potMesh.position.y = potH / 2;
  g.add(potMesh);

  const rimGeo = new THREE.TorusGeometry(potR * 0.96, potR * 0.075, 8, 18);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, potMat);
  rim.position.y = potH - potR * 0.04;
  g.add(rim);

  // Dark potting soil disc
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(potR * 0.9, potR * 0.9, 0.012, 14), M.soil);
  soil.position.y = potH - 0.012;
  g.add(soil);

  const bladeGeo = getLeafGeometry();
  const swordGeo = getSwordLeafGeometry();

  if (kind === 'snake') {
    const count = 8 + Math.floor(rnd() * 4);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rnd() * 0.5;
      const r = potR * (0.15 + rnd() * 0.45);
      const leaf = new THREE.Mesh(swordGeo, leafMats[i % leafMats.length]);
      const ls = scale * (0.85 + rnd() * 0.65);
      leaf.scale.set(ls, ls * (1.0 + rnd() * 0.35), ls);
      leaf.position.set(Math.cos(a) * r, potH - 0.01, Math.sin(a) * r);
      leaf.rotation.set((rnd() - 0.5) * 0.24, a + (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.2);
      g.add(leaf);
    }
  } else if (isTall) {
    // Architectural branched Ficus / Olive tree
    const trunkH = (kind === 'olive' ? 0.92 : 0.78) * scale;
    const branches = kind === 'olive' ? 3 : 2;
    for (let b = 0; b < branches; b++) {
      const ba = (b / branches) * Math.PI * 2 + rnd() * 0.7;
      const lean = 0.09 + rnd() * 0.08;
      const bh = trunkH * (0.72 + rnd() * 0.36);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.010 * scale, 0.019 * scale, bh, 7), M.stemWood);
      stem.position.set(Math.cos(ba) * lean * bh * 0.35, potH + bh * 0.46, Math.sin(ba) * lean * bh * 0.35);
      stem.rotation.set(Math.sin(ba) * lean, 0, -Math.cos(ba) * lean);
      g.add(stem);

      const tipX = Math.cos(ba) * lean * bh * 0.75;
      const tipY = potH + bh * 0.88;
      const tipZ = Math.sin(ba) * lean * bh * 0.75;
      const leafCount = kind === 'olive' ? 14 : 11;
      for (let i = 0; i < leafCount; i++) {
        const la = (i / leafCount) * Math.PI * 2 + rnd() * 0.6;
        const elev = (rnd() - 0.35) * 0.32 * scale;
        const dist = (0.04 + rnd() * 0.14) * scale;
        const leaf = new THREE.Mesh(bladeGeo, leafMats[(i + b) % leafMats.length]);
        const ls = scale * (kind === 'olive' ? (0.48 + rnd() * 0.28) : (0.72 + rnd() * 0.42));
        leaf.scale.set(ls, ls, ls);
        leaf.position.set(tipX + Math.cos(la) * dist, tipY + elev, tipZ + Math.sin(la) * dist);
        leaf.rotation.set(0.32 + rnd() * 0.65, la, (rnd() - 0.5) * 0.35);
        g.add(leaf);
      }
    }
  } else {
    // Lush Calathea / Desk botanical rosette
    const count = isDesk ? 7 : 11;
    for (let i = 0; i < count; i++) {
      const tier = i < Math.ceil(count * 0.45) ? 0 : 1;
      const a = (i / count) * Math.PI * 2 + rnd() * 0.55;
      const stemH = (isDesk ? 0.055 : 0.15) * scale * (tier ? 1.35 : 0.9);
      const r = potR * (tier ? 0.22 : 0.42);
      const sx = Math.cos(a) * r;
      const sz = Math.sin(a) * r;

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004 * scale, 0.006 * scale, stemH, 5), M.leafDeep);
      stem.position.set(sx * 1.15, potH + stemH * 0.42, sz * 1.15);
      stem.rotation.set(Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32);
      g.add(stem);

      const leaf = new THREE.Mesh(bladeGeo, leafMats[i % leafMats.length]);
      const ls = scale * (isDesk ? (0.34 + rnd() * 0.18) : (0.68 + rnd() * 0.38));
      leaf.scale.set(ls, ls, ls);
      leaf.position.set(sx * 1.55, potH + stemH * 0.78, sz * 1.55);
      leaf.rotation.set((tier ? 0.35 : 0.68) + rnd() * 0.28, a + Math.PI / 2, (rnd() - 0.5) * 0.25);
      g.add(leaf);
    }
  }

  parent.add(g);
  if (shadow && y < 0.05) {
    parent.add(makeContactShadow(potR * 3.1, potR * 3.1, x, z, 0.22));
  }
  return g;
}
