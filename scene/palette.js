// Curated Japanese-Nordic soft-illustrated PBR material & procedural canvas texture library.
// Low-saturation warm matte gouache/watercolor tones, seamless world-scaled plaster/wood/gravel/slate,
// soft contact shadows, and stylized organic botanical plant builders.
import * as THREE from 'three';

const TEX = new Map();
const MAT = new Map();
const GEO = new Map();

export function mulberry(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cachedTex(key, fn) {
  if (!TEX.has(key)) TEX.set(key, fn());
  return TEX.get(key);
}

function cachedMat(key, fn) {
  if (!MAT.has(key)) MAT.set(key, fn());
  return MAT.get(key);
}

export function cachedGeo(key, fn) {
  if (!GEO.has(key)) GEO.set(key, fn());
  return GEO.get(key);
}

function makeCanvasTex(w, h, draw, { srgb = true, repeat = [1, 1], anisotropy = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h);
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

// Seamless periodic 2D fbm on [0..1) x [0..1)
function periodicNoise(seed, baseP = 8) {
  const layer = (s, p) => {
    const rnd = mulberry(s);
    const grid = new Float32Array(p * p);
    for (let i = 0; i < grid.length; i++) grid[i] = rnd();
    return (u, v) => {
      const x = (((u % 1) + 1) % 1) * p;
      const y = (((v % 1) + 1) % 1) * p;
      const x0 = Math.floor(x) % p, y0 = Math.floor(y) % p;
      const x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
      const xf = x - Math.floor(x), yf = y - Math.floor(y);
      const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
      const a = grid[y0 * p + x0], b = grid[y0 * p + x1];
      const c = grid[y1 * p + x0], d = grid[y1 * p + x1];
      return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
    };
  };
  const l1 = layer(seed + 5, baseP);
  const l2 = layer(seed + 19, baseP * 2);
  const l3 = layer(seed + 47, baseP * 4);
  return (u, v) => l1(u, v) * 0.54 + l2(u, v) * 0.30 + l3(u, v) * 0.16;
}

/** Scales BoxGeometry face UVs in world meters so RepeatWrapping textures stay consistent everywhere. */
export function worldUvBox(w, h, d, tile = 2.4) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const fw = dims[f][0], fh = dims[f][1];
    const su = Math.max(0.05, fw / tile);
    const sv = Math.max(0.05, fh / tile);
    const vert = fh > fw * 1.7;
    const base = f * 4;
    for (let k = 0; k < 4; k++) {
      const u0 = uv.getX(base + k) * su;
      const v0 = uv.getY(base + k) * sv;
      if (vert) uv.setXY(base + k, v0, u0);
      else uv.setXY(base + k, u0, v0);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// ---------------- Soft Illustrated Procedural Texture Sets ----------------

function gouachePlasterTex(key, rgb, accentRgba, seed) {
  return cachedTex(`gp_${key}`, () => {
    const S = 512;
    const n1 = periodicNoise(seed, 6);
    const n2 = periodicNoise(seed + 83, 18);
    const rnd = mulberry(seed + 17);
    const map = makeCanvasTex(S, S, (g) => {
      g.fillStyle = `rgb(${rgb.join(',')})`;
      g.fillRect(0, 0, S, S);
      // Soft matte watercolor/gouache trowel washes
      for (let i = 0; i < 80; i++) {
        const cx = rnd() * S, cy = rnd() * S;
        const rx = 38 + rnd() * 96, ry = 18 + rnd() * 44;
        const rot = (rnd() - 0.5) * 0.7;
        g.fillStyle = rnd() < 0.52 ? 'rgba(255,252,245,0.09)' : accentRgba;
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
          if (cx + ox + rx < 0 || cx + ox - rx > S || cy + oy + ry < 0 || cy + oy - ry > S) continue;
          g.beginPath();
          g.ellipse(cx + ox, cy + oy, rx, ry, rot, 0, Math.PI * 2);
          g.fill();
        }
      }
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const v = (n1(x / S, y / S) - 0.5) * 16 + (n2(x / S, y / S) - 0.5) * 8 + (rnd() - 0.5) * 4;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.95));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.86));
        }
      }
      g.putImageData(img, 0, 0);
    });
    const bump = makeCanvasTex(S, S, (g) => {
      const img = g.createImageData(S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const v = Math.max(0, Math.min(255, 128 + (n1(x / S, y / S) - 0.5) * 44 + (n2(x / S, y / S) - 0.5) * 26));
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, anisotropy: 4 });
    return { map, bumpMap: bump };
  });
}

function woodPlankTex(key, palette, seamRgba, seed, plankRows = 10) {
  return cachedTex(`wp_${key}`, () => {
    const S = 512;
    const rnd = mulberry(seed);
    const n = periodicNoise(seed + 31, 10);
    const map = makeCanvasTex(S, S, (g) => {
      const rh = S / plankRows;
      for (let r = 0; r < plankRows; r++) {
        const y = r * rh;
        const cols = 3;
        const cw = S / cols;
        const off = (r % 2) * (cw * 0.45) + (rnd() - 0.5) * 28;
        for (let c = -1; c <= cols + 1; c++) {
          const x = c * cw + off;
          g.fillStyle = palette[Math.floor(rnd() * palette.length)];
          g.fillRect(x, y, cw + 1, rh + 1);
          // Soft painted wood grain lines
          g.strokeStyle = 'rgba(92,68,46,0.08)';
          g.lineWidth = 1.2;
          for (let k = 0; k < 4; k++) {
            const gy = y + (k + 0.5) * (rh / 4);
            g.beginPath();
            g.moveTo(x, gy);
            g.bezierCurveTo(x + cw * 0.33, gy + (rnd() - 0.5) * 4, x + cw * 0.66, gy + (rnd() - 0.5) * 4, x + cw, gy);
            g.stroke();
          }
          g.strokeStyle = seamRgba;
          g.lineWidth = 1.2;
          g.strokeRect(x + 0.5, y + 0.5, cw - 1, rh - 1);
        }
      }
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const v = (n(x / S, y / S) - 0.5) * 10 + (rnd() - 0.5) * 4;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.92));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.82));
        }
      }
      g.putImageData(img, 0, 0);
    });
    const bump = makeCanvasTex(S, S, (g) => {
      g.fillStyle = 'rgb(142,142,142)';
      g.fillRect(0, 0, S, S);
      const rh = S / plankRows;
      g.strokeStyle = 'rgb(74,74,74)';
      g.lineWidth = 2;
      for (let r = 0; r <= plankRows; r++) {
        g.beginPath(); g.moveTo(0, r * rh); g.lineTo(S, r * rh); g.stroke();
      }
    }, { srgb: false, anisotropy: 4 });
    return { map, bumpMap: bump };
  });
}

function shingleRoofTex(key, baseRgb, darkRgba, seed) {
  return cachedTex(`sr_${key}`, () => {
    const S = 512;
    const rnd = mulberry(seed);
    const n = periodicNoise(seed + 13, 8);
    const map = makeCanvasTex(S, S, (g) => {
      g.fillStyle = `rgb(${baseRgb.join(',')})`;
      g.fillRect(0, 0, S, S);
      const rows = 14, rh = S / rows, cols = 8, cw = S / cols;
      for (let r = 0; r < rows; r++) {
        const y = r * rh, stag = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + stag;
          const v = Math.round((rnd() - 0.5) * 14);
          g.fillStyle = `rgb(${baseRgb[0] + v},${baseRgb[1] + v},${baseRgb[2] + Math.round(v * 0.9)})`;
          g.fillRect(x + 1, y + 1, cw - 2, rh - 2);
          g.fillStyle = darkRgba;
          g.fillRect(x, y + rh - 3, cw, 3);
          g.fillRect(x, y, 1.5, rh);
        }
      }
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const v = (n(x / S, y / S) - 0.5) * 14;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.92));
        }
      }
      g.putImageData(img, 0, 0);
    });
    const bump = makeCanvasTex(S, S, (g) => {
      g.fillStyle = 'rgb(140,140,140)';
      g.fillRect(0, 0, S, S);
      const rows = 14, rh = S / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const grd = g.createLinearGradient(0, y, 0, y + rh);
        grd.addColorStop(0, 'rgb(115,115,115)');
        grd.addColorStop(0.85, 'rgb(165,165,165)');
        grd.addColorStop(1, 'rgb(62,62,62)');
        g.fillStyle = grd;
        g.fillRect(0, y, S, rh);
      }
    }, { srgb: false, anisotropy: 4 });
    return { map, bumpMap: bump };
  });
}

function rakedGravelTex() {
  return cachedTex('raked_gravel', () => {
    const S = 512;
    const rnd = mulberry(401);
    const n = periodicNoise(409, 12);
    const map = makeCanvasTex(S, S, (g) => {
      g.fillStyle = '#EAE2D2';
      g.fillRect(0, 0, S, S);
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        const rake = Math.sin((y / S) * Math.PI * 2 * 22) * 5.5;
        for (let x = 0; x < S; x++, i += 4) {
          const pebble = (rnd() - 0.5) * 14 + (n(x / S, y / S) - 0.5) * 10;
          const v = rake + pebble;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.96));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.88));
        }
      }
      g.putImageData(img, 0, 0);
    });
    const bump = makeCanvasTex(S, S, (g) => {
      const img = g.createImageData(S, S);
      const d = img.data;
      const brnd = mulberry(419);
      for (let y = 0, i = 0; y < S; y++) {
        const rake = Math.sin((y / S) * Math.PI * 2 * 22) * 34;
        for (let x = 0; x < S; x++, i += 4) {
          const v = Math.max(0, Math.min(255, 128 + rake + (brnd() - 0.5) * 26));
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, anisotropy: 4 });
    return { map, bumpMap: bump };
  });
}

function flagstoneTex() {
  return cachedTex('flagstone', () => {
    const S = 512;
    const rnd = mulberry(512);
    const n = periodicNoise(521, 10);
    const map = makeCanvasTex(S, S, (g) => {
      g.fillStyle = '#CEC2B0';
      g.fillRect(0, 0, S, S);
      const rows = 5, cols = 5, rw = S / cols, rh = S / rows;
      const tones = ['#E6DDD0', '#DFD5C6', '#EADFD0', '#D9CEBD', '#E3D8C8'];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          g.fillStyle = tones[Math.floor(rnd() * tones.length)];
          g.fillRect(c * rw + 2, r * rh + 2, rw - 4, rh - 4);
        }
      }
      const img = g.getImageData(0, 0, S, S);
      const d = img.data;
      for (let y = 0, i = 0; y < S; y++) {
        for (let x = 0; x < S; x++, i += 4) {
          const v = (n(x / S, y / S) - 0.5) * 14 + (rnd() - 0.5) * 5;
          d[i] = Math.max(0, Math.min(255, d[i] + v));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.95));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.88));
        }
      }
      g.putImageData(img, 0, 0);
    });
    return { map };
  });
}

function pondWaterTex() {
  return cachedTex('pond_water', () => makeCanvasTex(512, 512, (g, S) => {
    const grd = g.createRadialGradient(S * 0.5, S * 0.5, S * 0.08, S * 0.5, S * 0.5, S * 0.55);
    grd.addColorStop(0, '#7FA9A3');
    grd.addColorStop(0.65, '#91B6B0');
    grd.addColorStop(1, '#A6C5BF');
    g.fillStyle = grd;
    g.fillRect(0, 0, S, S);
    const rnd = mulberry(613);
    g.strokeStyle = 'rgba(255,253,245,0.22)';
    for (let i = 0; i < 24; i++) {
      g.lineWidth = 1.5 + rnd() * 2;
      g.beginPath();
      g.arc(rnd() * S, rnd() * S, 18 + rnd() * 48, 0, Math.PI * 1.4);
      g.stroke();
    }
  }));
}

function wovenRugTex(name, baseHex, borderHex, accentHex, pattern = 'stripe') {
  return cachedTex(`rug_${name}`, () => makeCanvasTex(512, 512, (g, S) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, S, S);
    const pad = 28;
    g.strokeStyle = borderHex;
    g.lineWidth = 8;
    g.strokeRect(pad, pad, S - pad * 2, S - pad * 2);
    if (pattern === 'kilim') {
      g.strokeStyle = accentHex;
      g.lineWidth = 4;
      g.strokeRect(pad + 16, pad + 16, S - (pad + 16) * 2, S - (pad + 16) * 2);
      g.globalAlpha = 0.25;
      const step = 68;
      for (let y = pad + 44; y < S - pad - 44; y += step) {
        for (let x = pad + 44; x < S - pad - 44; x += step) {
          g.beginPath();
          g.moveTo(x, y - 22); g.lineTo(x + 22, y); g.lineTo(x, y + 22); g.lineTo(x - 22, y);
          g.closePath();
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    } else {
      g.fillStyle = accentHex;
      g.globalAlpha = 0.24;
      g.fillRect(pad + 10, pad + 10, 34, S - (pad + 10) * 2);
      g.fillRect(S - pad - 44, pad + 10, 34, S - (pad + 10) * 2);
      g.globalAlpha = 1;
    }
    const rnd = mulberry(name.length * 97 + 11);
    const img = g.getImageData(0, 0, S, S);
    const d = img.data;
    for (let y = 0, i = 0; y < S; y++) {
      const rib = (y & 2) ? 4 : -4;
      for (let x = 0; x < S; x++, i += 4) {
        const v = rib + (rnd() - 0.5) * 9;
        d[i] = Math.max(0, Math.min(255, d[i] + v));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.95));
      }
    }
    g.putImageData(img, 0, 0);
  }, { repeat: [1, 1] }));
}

export function getPalette() {
  return cachedMat('__atelier_palette__', () => {
    const plasterCream = gouachePlasterTex('cream', [244, 237, 226], 'rgba(202,182,154,0.09)', 101);
    const plasterSage = gouachePlasterTex('sage', [231, 235, 224], 'rgba(154,170,145,0.10)', 107);
    const hinoki = woodPlankTex('hinoki', ['#E5CBA8', '#DFC29D', '#E9D1B1', '#D9BC96'], 'rgba(130,98,68,0.22)', 201, 10);
    const walnut = woodPlankTex('walnut', ['#9C785B', '#926E52', '#A58163', '#8A674C'], 'rgba(54,36,22,0.26)', 209, 10);
    const deckWood = woodPlankTex('deck', ['#D0B18B', '#C7A780', '#D7B994', '#C1A17B'], 'rgba(96,72,48,0.28)', 217, 14);
    const cedarRoof = shingleRoofTex('cedar', [132, 104, 86], 'rgba(66,48,36,0.34)', 301);
    const slateRoof = shingleRoofTex('slate', [89, 98, 106], 'rgba(42,48,54,0.34)', 311);
    const gravel = rakedGravelTex();
    const moss = gouachePlasterTex('moss', [177, 192, 155], 'rgba(128,148,108,0.14)', 431);
    const stone = gouachePlasterTex('stone', [223, 215, 198], 'rgba(162,150,130,0.12)', 451);
    const flagstone = flagstoneTex();

    const m = (name, props) => new THREE.MeshStandardMaterial({ name, ...props });

    return {
      // Architectural surfaces (soft matte illustrated response)
      plasterCream: m('at_plaster_cream', { color: 0xffffff, map: plasterCream.map, bumpMap: plasterCream.bumpMap, bumpScale: 0.012, roughness: 0.92, metalness: 0 }),
      plasterSage: m('at_plaster_sage', { color: 0xffffff, map: plasterSage.map, bumpMap: plasterSage.bumpMap, bumpScale: 0.012, roughness: 0.92, metalness: 0 }),
      hinokiFloor: m('at_hinoki_floor', { color: 0xffffff, map: hinoki.map, bumpMap: hinoki.bumpMap, bumpScale: 0.006, roughness: 0.72, metalness: 0.02 }),
      walnutFloor: m('at_walnut_floor', { color: 0xffffff, map: walnut.map, bumpMap: walnut.bumpMap, bumpScale: 0.006, roughness: 0.68, metalness: 0.02 }),
      deckWood: m('at_deck_wood', { color: 0xffffff, map: deckWood.map, bumpMap: deckWood.bumpMap, bumpScale: 0.007, roughness: 0.78, metalness: 0.01 }),
      flagstone: m('at_flagstone', { color: 0xffffff, map: flagstone.map, roughness: 0.80, metalness: 0.01 }),
      rakedGravel: m('at_gravel', { color: 0xffffff, map: gravel.map, bumpMap: gravel.bumpMap, bumpScale: 0.012, roughness: 0.95, metalness: 0 }),
      mossTurf: m('at_moss', { color: 0xffffff, map: moss.map, bumpMap: moss.bumpMap, bumpScale: 0.010, roughness: 0.96, metalness: 0 }),
      limestone: m('at_limestone', { color: 0xffffff, map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.010, roughness: 0.88, metalness: 0 }),
      cedarRoof: m('at_cedar_roof', { color: 0xffffff, map: cedarRoof.map, bumpMap: cedarRoof.bumpMap, bumpScale: 0.012, roughness: 0.82, metalness: 0.04 }),
      slateRoof: m('at_slate_roof', { color: 0xffffff, map: slateRoof.map, bumpMap: slateRoof.bumpMap, bumpScale: 0.012, roughness: 0.76, metalness: 0.10 }),

      // Timber, joinery & accents
      timberLight: m('at_timber_light', { color: 0xD9BC96, roughness: 0.74, metalness: 0.02 }),
      timberWarm: m('at_timber_warm', { color: 0xB8916A, roughness: 0.72, metalness: 0.02 }),
      timberWalnut: m('at_timber_walnut', { color: 0x7A5A42, roughness: 0.68, metalness: 0.02 }),
      timberDark: m('at_timber_dark', { color: 0x4E4137, roughness: 0.66, metalness: 0.04 }),
      sageTrim: m('at_sage_trim', { color: 0x8EA089, roughness: 0.76, metalness: 0.02 }),
      charcoalSoft: m('at_charcoal', { color: 0x46423D, roughness: 0.56, metalness: 0.25 }),
      brass: m('at_brass', { color: 0xCEA96C, roughness: 0.36, metalness: 0.72 }),
      aluminum: m('at_aluminum', { color: 0xD8D6D1, roughness: 0.38, metalness: 0.58 }),

      // Glass & Water
      glassConservatory: new THREE.MeshStandardMaterial({
        name: 'at_glass', color: 0xD9E9EE, roughness: 0.14, metalness: 0.08,
        transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false,
      }),
      shojiPaper: m('at_shoji', { color: 0xF8F3E8, emissive: 0xFFD99E, emissiveIntensity: 0.04, roughness: 0.90, metalness: 0 }),
      pondWater: new THREE.MeshStandardMaterial({
        name: 'at_pond', color: 0xffffff, map: pondWaterTex(), roughness: 0.18, metalness: 0.12,
        transparent: true, opacity: 0.88,
      }),

      // Botanicals (soft Japanese/Nordic low-saturation pastel greens & blush maple)
      leafSage: m('at_leaf_sage', { color: 0x869E7F, roughness: 0.86, metalness: 0 }),
      leafOlive: m('at_leaf_olive', { color: 0x9CAE8A, roughness: 0.86, metalness: 0 }),
      leafDeep: m('at_leaf_deep', { color: 0x698067, roughness: 0.86, metalness: 0 }),
      mapleBlush: m('at_maple_blush', { color: 0xDC9C87, roughness: 0.84, metalness: 0 }),
      mapleApricot: m('at_maple_apricot', { color: 0xE6B48F, roughness: 0.84, metalness: 0 }),
      mapleCream: m('at_maple_cream', { color: 0xECC8A8, roughness: 0.86, metalness: 0 }),
      lilyPad: m('at_lily_pad', { color: 0x7A9A78, roughness: 0.76, metalness: 0 }),
      lotusPink: m('at_lotus', { color: 0xF0C2BA, roughness: 0.72, metalness: 0 }),
      koiOrange: m('at_koi', { color: 0xDF8356, roughness: 0.45, metalness: 0.05 }),

      // Ceramics, Fabrics & Paper
      ceramicCream: m('at_cer_cream', { color: 0xF2ECE0, roughness: 0.48, metalness: 0.02 }),
      ceramicClay: m('at_cer_clay', { color: 0xC98D72, roughness: 0.68, metalness: 0.02 }),
      ceramicSage: m('at_cer_sage', { color: 0x8FA38E, roughness: 0.52, metalness: 0.02 }),
      linenCream: m('at_linen', { color: 0xEFE8DC, roughness: 0.92, metalness: 0 }),
      fabricOat: m('at_fab_oat', { color: 0xDFD5C5, roughness: 0.94, metalness: 0 }),
      fabricSage: m('at_fab_sage', { color: 0x94A690, roughness: 0.92, metalness: 0 }),
      fabricClay: m('at_fab_clay', { color: 0xC6907A, roughness: 0.92, metalness: 0 }),
      leatherWarm: m('at_leather', { color: 0xA87654, roughness: 0.62, metalness: 0.02 }),
      bankerGreen: m('at_banker', { color: 0x56826A, emissive: 0x56826A, emissiveIntensity: 0.22, roughness: 0.35 }),
      paperNote: m('at_paper', { color: 0xF7F1E4, roughness: 0.90, metalness: 0 }),

      // Rugs
      rugOatmeal: m('at_rug_oat', { color: 0xffffff, map: wovenRugTex('oat', '#DFD3C1', '#BFA88E', '#C48D72', 'stripe'), roughness: 0.95 }),
      rugKilim: m('at_rug_kilim', { color: 0xffffff, map: wovenRugTex('kilim', '#C5B89E', '#836C55', '#6E826C', 'kilim'), roughness: 0.95 }),
      rugGarden: m('at_rug_garden', { color: 0xffffff, map: wovenRugTex('garden', '#E3DACB', '#C2B49F', '#9AA98F', 'stripe'), roughness: 0.95 }),

      // Warm night emissives (dynamically driven by atmosphere.js)
      lampWarm: m('at_lamp_warm', { color: 0xFFF4DC, emissive: 0xFFC978, emissiveIntensity: 0.45, roughness: 0.35 }),
      fairyGlow: m('at_fairy_glow', { color: 0xFFF5DC, emissive: 0xFFCB77, emissiveIntensity: 0.35, roughness: 0.25 }),
      lanternGlow: m('at_lantern_glow', { color: 0xFFF0D0, emissive: 0xFFB85C, emissiveIntensity: 0.30, roughness: 0.45 }),
    };
  });
}

// Soft radial ground contact shadow
function contactShadowTex() {
  return cachedTex('at_contact_ao', () => makeCanvasTex(128, 128, (g, S) => {
    const grd = g.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S * 0.5);
    grd.addColorStop(0, 'rgba(72,56,42,1)');
    grd.addColorStop(0.5, 'rgba(72,56,42,0.42)');
    grd.addColorStop(1, 'rgba(72,56,42,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, S, S);
  }, { repeat: null, anisotropy: 2 }));
}

export function makeSoftShadow(w, d, x, z, opacity = 0.20, y = 0.008) {
  const mat = cachedMat(`ao_${opacity.toFixed(2)}`, () => new THREE.MeshBasicMaterial({
    map: contactShadowTex(),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  }));
  const mesh = new THREE.Mesh(cachedGeo('ao_plane', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mat);
  mesh.scale.set(w, 1, d);
  mesh.position.set(x, y, z);
  mesh.renderOrder = -1;
  mesh.userData.noShadow = true;
  return mesh;
}

// Illustrated matte pastel book colors
const BOOK_HEX = [0xE6DDD0, 0xD2C4AE, 0xA8B5A0, 0xC99882, 0x8E9FA8, 0xB89F82, 0x9C8F9D, 0x7E8F7B];
export function bookMat(i) {
  const k = Math.abs(i) % BOOK_HEX.length;
  return cachedMat(`at_book_${k}`, () => new THREE.MeshStandardMaterial({ color: BOOK_HEX[k], roughness: 0.84, metalness: 0 }));
}

/** Builds a soft Japanese/Nordic illustrated potted plant (organic rounded foliage puffs — cozy, zero jagged cones). */
export function buildPottedPlant(parent, { x = 0, y = 0, z = 0, scale = 1, kind = 'olive', pot = 'ceramicClay', seed = 1 } = {}) {
  const P = getPalette();
  const rnd = mulberry(seed * 97 + 13);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const potMat = P[pot] || P.ceramicClay;

  const isMini = kind === 'mini';
  const potH = (isMini ? 0.10 : kind === 'tall' ? 0.38 : 0.25) * scale;
  const potR = (isMini ? 0.065 : kind === 'tall' ? 0.19 : 0.14) * scale;

  const potM = new THREE.Mesh(new THREE.CylinderGeometry(potR, potR * 0.78, potH, 16), potMat);
  potM.position.y = potH / 2;
  potM.castShadow = !isMini;
  potM.receiveShadow = true;
  g.add(potM);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(potR * 0.96, potR * 0.08, 8, 18), potMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = potH - potR * 0.04;
  g.add(rim);

  const foliageMats = kind === 'maple'
    ? [P.mapleBlush, P.mapleApricot, P.mapleCream]
    : [P.leafSage, P.leafOlive, P.leafDeep];

  if (isMini) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + rnd();
      const r = 0.032 * scale;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), foliageMats[i % 3]);
      b.position.set(Math.cos(a) * potR * 0.38, potH + r * 0.85, Math.sin(a) * potR * 0.38);
      b.scale.set(1.1, 0.85, 1.1);
      g.add(b);
    }
  } else {
    const trunkH = (kind === 'tall' ? 0.88 : 0.42) * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * scale, 0.036 * scale, trunkH, 8), P.timberWalnut);
    trunk.position.y = potH + trunkH * 0.45;
    trunk.rotation.z = (rnd() - 0.5) * 0.14;
    trunk.castShadow = true;
    g.add(trunk);

    const puffs = kind === 'tall' ? 7 : 5;
    for (let i = 0; i < puffs; i++) {
      const a = (i / puffs) * Math.PI * 2 + rnd() * 0.6;
      const rad = (0.14 + rnd() * 0.10) * scale * (kind === 'tall' ? 1.25 : 0.95);
      const dist = (i === 0 ? 0 : (0.14 + rnd() * 0.14) * scale);
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 2), foliageMats[i % foliageMats.length]);
      puff.position.set(Math.cos(a) * dist, potH + trunkH + (i === 0 ? rad * 0.55 : (rnd() - 0.2) * 0.24 * scale), Math.sin(a) * dist);
      puff.scale.set(1.15, 0.82, 1.12);
      puff.castShadow = true;
      puff.receiveShadow = true;
      g.add(puff);
    }
    g.add(makeSoftShadow(potR * 3.0, potR * 3.0, 0, 0, 0.18, 0.008));
  }

  parent.add(g);
  return g;
}
