// Expressive matte-ceramic Grok Bot actors living inside the Courtyard Estate.
// Supports Grok Bot's full look protocol via blobgen.js, typing bob, waiting hops, error wobble,
// done celebration, idle courtyard wandering & chatting, and frosted rice-paper CSS2D status pills.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { generateBlob } from './blobgen.js';
import { Spring, clamp } from './spring.js';
import { shortName, planFor } from '../data/office-plan.js';

export const STATUS_COLORS = {
  working: '#6F9B7B',
  waiting_user: '#D99B4E',
  error: '#C8665A',
  stuck: '#C8665A',
  done: '#6B8CA6',
  idle: '#A69D91',
};

const STATUS_CN = {
  working: '工作中',
  waiting_user: '等你处理',
  error: '出错',
  stuck: '卡住了',
  done: '已完成',
  idle: '小憩中',
};

function hash01(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export class AtelierActor {
  constructor(bot, { parent, pickables }) {
    this.id = bot.id;
    this.bot = bot;
    this.pickables = pickables;
    this.root = new THREE.Group();
    this.root.name = `actor_${bot.id}`;
    parent.add(this.root);

    this.pivot = new THREE.Group();
    this.root.add(this.pivot);

    // Subtle soft status ring under actor feet
    this.ringMat = new THREE.MeshBasicMaterial({ color: STATUS_COLORS.idle, transparent: true, opacity: 0.42, depthWrite: false });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.41, 28).rotateX(-Math.PI / 2), this.ringMat);
    this.ring.position.y = 0.025;
    this.root.add(this.ring);

    this.scaleS = new Spring(0.01, 0.45);
    this.scaleS.to(1);
    this.yawS = new Spring(0, 0.40);
    this.baseYaw = 0;
    this.phase = hash01(bot.id) * Math.PI * 2;
    this.status = null;
    this.hovered = false;
    this.selected = false;
    this.chatting = false;
    this.spot = null;
    this.anim = null;
    this.eyes = [];
    this.blinkT = 1.6 + hash01(bot.id + 'b') * 3.5;
    this.nextHopT = 1.2 + hash01(bot.id + 'h') * 2.0;
    this.lookKey = '';
    this.pickMeshes = [];

    // Minimalist illustrated CSS2D floating pill
    this.tagEl = document.createElement('div');
    this.tagEl.className = 'at-tag';
    this.tagEl.dataset.mode = 'off';
    this.tagEl.innerHTML = '<i class="at-tag-dot"></i><span class="at-tag-text"></span>';
    this.tagText = this.tagEl.querySelector('.at-tag-text');
    this.tag = new CSS2DObject(this.tagEl);
    this.tag.position.set(0, 1.08, 0);
    this.root.add(this.tag);

    // Cute soft chat bubble when two idle bots talk in the courtyard
    this.chatEl = document.createElement('div');
    this.chatEl.className = 'at-chat';
    this.chatEl.dataset.on = '0';
    this.chatEl.innerHTML = '<span></span><span></span><span></span>';
    this.chat = new CSS2DObject(this.chatEl);
    this.chat.position.set(0.28, 0.92, 0);
    this.root.add(this.chat);

    this.buildVisual(bot);
  }

  buildVisual(bot) {
    const look = bot.look || {};
    const key = `${look.shape || ''}|${look.color || bot.color || ''}|${look.accessory || ''}`;
    if (key === this.lookKey) return;
    this.lookKey = key;

    for (const m of this.pickMeshes) this.pickables.delete(m);
    this.pickMeshes = [];
    while (this.pivot.children.length) this.pivot.remove(this.pivot.children[0]);

    const blob = generateBlob({
      shape: look.shape,
      color: look.color || bot.color,
      accessory: look.accessory,
      seed: bot.id,
    });
    blob.scale.setScalar(0.92);

    this.eyes = [];
    blob.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      // Soft matte illustrated ceramic/velvet finish matching the Japanese-Nordic garden aesthetic
      if (o.material && o.material.isMeshStandardMaterial && o.name === 'body') {
        o.material = o.material.clone();
        o.material.roughness = 0.64;
        o.material.metalness = 0.02;
      }
      if (o.name === 'eye_L' || o.name === 'eye_R') this.eyes.push(o);
      o.userData.actorId = this.id;
      this.pickMeshes.push(o);
      this.pickables.add(o);
    });
    this.pivot.add(blob);
  }

  update(bot, spot, { selectedId, wallpaper = false } = {}) {
    this.bot = bot;
    this.buildVisual(bot);
    const prevStatus = this.status;
    const status = bot.effective_status || bot.status || 'idle';
    this.status = status;
    this.selected = selectedId === this.id;
    this.wallpaper = wallpaper;

    const col = STATUS_COLORS[status] || STATUS_COLORS.idle;
    this.ringMat.color.set(col);
    this.ringMat.opacity = this.selected ? 0.85 : (status === 'waiting_user' || status === 'error' ? 0.68 : 0.36);

    if (spot && (!this.spot || this.spot.pos.distanceToSquared(spot.pos) > 1e-4)) {
      if (!this.spot) {
        this.root.position.copy(spot.pos);
        this.baseYaw = spot.yaw;
        this.yawS.snap(spot.yaw);
      } else {
        const from = this.root.position.clone();
        const dist = from.distanceTo(spot.pos);
        if (dist < 0.08) {
          this.root.position.copy(spot.pos);
          this.baseYaw = spot.yaw;
        } else {
          const dir = new THREE.Vector3().subVectors(spot.pos, from);
          this.anim = {
            kind: 'travel', t: 0, dur: Math.max(0.9, dist / 2.3),
            from, to: spot.pos.clone(), toYaw: spot.yaw,
            travelYaw: Math.atan2(dir.x, dir.z),
          };
        }
      }
      this.spot = spot;
    }

    if (prevStatus && prevStatus !== status) {
      if (status === 'done' || status === 'waiting_user') this.hop(0.36);
    }

    this.setChatting(!!spot?.chat);
    this.renderTag();
  }

  setHovered(on) {
    if (this.hovered === on) return;
    this.hovered = on;
    if (on && !this.anim) this.hop(0.20);
    this.renderTag();
  }

  setChatting(on) {
    if (this.chatting === !!on) return;
    this.chatting = !!on;
    this.chatEl.dataset.on = on ? '1' : '0';
  }

  hop(h = 0.28) {
    if (this.anim) return;
    this.anim = { kind: 'hop', t: 0, dur: 0.56, h };
  }

  renderTag() {
    const s = this.status || 'idle';
    const attn = s === 'waiting_user' || s === 'error' || s === 'stuck';
    const mode = this.selected ? 'sel' : attn ? 'attn' : this.hovered ? 'hover' : 'off';
    const finalMode = this.wallpaper && !this.hovered && !attn ? 'off' : mode;
    const col = STATUS_COLORS[s] || STATUS_COLORS.idle;
    this.tagEl.style.setProperty('--c', col);
    this.tagEl.dataset.mode = finalMode;
    this.tagEl.dataset.status = s;
    const name = shortName(this.bot.name);
    if (finalMode === 'attn') {
      const step = (this.bot.step || STATUS_CN[s] || '').trim();
      const shortStep = step.length > 18 ? step.slice(0, 18) + '…' : step;
      this.tagText.textContent = `${name} · ${shortStep || STATUS_CN[s]}`;
    } else if (finalMode !== 'off') {
      const role = planFor(this.bot.name)?.role;
      this.tagText.textContent = role ? `${name} · ${role}` : name;
    }
  }

  tick(dt, t) {
    this.scaleS.step(dt);
    let y = 0, sx = 1, sy = 1, rx = 0, rz = 0, ox = 0;

    // Soft organic breathing + status expression
    const br = Math.sin(t * 2.0 + this.phase);
    sy = 1 + 0.022 * br;
    sx = 1 - 0.014 * br;

    if (this.status === 'working' && !this.anim) {
      y = 0.016 * Math.abs(Math.sin(t * 7.5 + this.phase));
      rx = 0.06;
    } else if (this.status === 'error' || this.status === 'stuck') {
      rz = 0.08 * Math.sin(t * 2.4 + this.phase);
    } else if (this.status === 'waiting_user' && !this.anim) {
      this.nextHopT -= dt;
      if (this.nextHopT <= 0) {
        this.hop(0.28);
        this.nextHopT = 2.4 + hash01(this.id + Math.floor(t)) * 1.4;
      }
    }
    if (this.chatting && !this.anim) {
      y += 0.014 * Math.sin(t * 3.4 + this.phase);
      rz += 0.04 * Math.sin(t * 2.2 + this.phase);
    }

    // One-shot hop or stepping-stone travel
    if (this.anim) {
      const a = this.anim;
      a.t += dt;
      const k = clamp(a.t / a.dur, 0, 1);
      if (a.kind === 'hop') {
        const arc = Math.sin(k * Math.PI);
        y = a.h * arc;
        sy = 1 + 0.14 * arc;
        sx = 1 - 0.08 * arc;
      } else if (a.kind === 'travel') {
        const e = k * k * (3 - 2 * k);
        this.root.position.lerpVectors(a.from, a.to, e);
        const hops = Math.max(2, Math.round(a.dur / 0.36));
        const loc = (k * hops) % 1;
        const arc = Math.sin(loc * Math.PI);
        y = 0.34 * arc;
        sy = 1 + 0.10 * arc;
        sx = 1 - 0.06 * arc;
        this.baseYaw = k < 0.90 ? a.travelYaw : a.toYaw;
      }
      if (k >= 1) {
        if (a.kind === 'travel') { this.root.position.copy(a.to); this.baseYaw = a.toYaw; }
        this.anim = null;
      }
    }

    // Smooth shortest-angle yaw interpolation
    let dy = this.baseYaw - this.yawS.x;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.yawS.target = this.yawS.x + dy;
    this.yawS.step(dt);

    const sc = Math.max(0.001, this.scaleS.x);
    this.pivot.position.set(ox, y, 0);
    this.pivot.scale.set(sc * sx, sc * sy, sc * sx);
    this.pivot.rotation.set(rx, this.yawS.x, rz);

    // Gentle ring pulse when selected or needing attention; flush with underlying surface
    const traveling = this.anim?.kind === 'travel';
    this.ring.visible = !traveling;
    if (!traveling) {
      const ringScale = this.selected ? 1.12 + 0.06 * Math.sin(t * 3.5) : 1.0;
      this.ring.scale.setScalar(ringScale);
      const floorY = this.spot?.floorY ?? (this.root.position.y - (this.spot?.sit || this.spot?.desk ? 0.40 : 0));
      this.ring.position.y = (floorY - this.root.position.y) + 0.022;
    }

    // Periodic cute eye blink
    this.blinkT -= dt;
    const blinkScale = this.blinkT < 0.12 ? Math.max(0.1, Math.abs(this.blinkT - 0.06) / 0.06) : 1;
    if (this.blinkT <= 0) this.blinkT = 2.6 + Math.random() * 3.8;
    for (const e of this.eyes) e.scale.y = blinkScale;
  }

  dispose() {
    for (const m of this.pickMeshes) this.pickables.delete(m);
    this.root.removeFromParent();
  }
}

// =========================================================================
// Courtyard Idle Wander & Desk Assignment
// =========================================================================

const idleMemory = new Map();

export function mapFloorToWingKey(floor, index = 0) {
  const n = String(floor?.name || floor?.id || '').toLowerCase();
  if (n.includes('发文') || n.includes('content') || n.includes('media')) return 'media';
  if (n.includes('调研') || n.includes('research') || n.includes('publish') || n.includes('library')) return 'library';
  if (n.includes('运营') || n.includes('ops') || n.includes('coord') || n.includes('finance')) return 'ops';
  return ['media', 'library', 'ops'][index % 3];
}

export function assignAllSpots(state, estate, nowSec) {
  const spots = new Map();
  const activeScreens = new Set();
  const floors = [...(state.floors || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const floorWing = new Map();
  floors.forEach((f, i) => floorWing.set(f.id, mapFloorToWingKey(f, i)));

  const wingOccupied = { media: new Set(), library: new Set(), ops: new Set() };
  const idleBots = [];

  function claimDesk(wKey, bot) {
    const all = estate.wings[wKey]?.desks || estate.wings.media.desks;
    const desks = [...all.filter((d) => !d.optional), ...all.filter((d) => d.optional)];
    const occ = wingOccupied[wKey];
    const seat = planFor(bot.name)?.seat;
    let idx = -1;
    if (Number.isInteger(seat) && seat >= 1 && seat <= desks.length && !occ.has(seat - 1)) {
      idx = seat - 1;
    } else {
      idx = desks.findIndex((_, i) => !occ.has(i));
      if (idx < 0) idx = occ.size;
    }
    occ.add(idx);
    const desk = desks[idx % desks.length];
    const rowOff = Math.floor(idx / desks.length);
    return {
      pos: new THREE.Vector3(desk.x + rowOff * 0.6, desk.y + 0.41, desk.z),
      floorY: desk.y,
      yaw: desk.yaw,
      desk: true,
      wingKey: wKey,
      screenKey: desk.key,
    };
  }

  for (const bot of Object.values(state.bots || {})) {
    const status = bot.effective_status || bot.status || 'idle';
    const wKey = floorWing.get(bot.floor) || 'media';
    const deskSpot = claimDesk(wKey, bot);

    if (status === 'idle') {
      idleBots.push({ bot, fallback: deskSpot });
    } else {
      spots.set(bot.id, deskSpot);
      if (status === 'working') activeScreens.add(deskSpot.screenKey);
    }
  }

  // Assign idle bots to scenic garden benches, koi pond deck & conservatory pour-over bar
  const liveIdle = new Set(idleBots.map((x) => x.bot.id));
  for (const id of [...idleMemory.keys()]) if (!liveIdle.has(id)) idleMemory.delete(id);

  const lounges = estate.lounges;
  const taken = new Set();

  idleBots.forEach(({ bot }, idx) => {
    let mem = idleMemory.get(bot.id);
    if (!mem || nowSec >= mem.until) {
      let pickIdx = Math.floor(hash01(bot.id + ':' + Math.floor(nowSec / 6)) * lounges.length);
      for (let tries = 0; tries < lounges.length; tries++) {
        const cand = (pickIdx + tries) % lounges.length;
        if (!taken.has(cand)) { pickIdx = cand; break; }
      }
      taken.add(pickIdx);
      const l = lounges[pickIdx];
      mem = {
        idx: pickIdx,
        until: nowSec + 9 + hash01(bot.id + 'd' + Math.floor(nowSec)) * 9,
        spot: { pos: l.pos.clone(), floorY: l.floorY ?? 0.045, yaw: l.yaw, sit: l.sit, lounge: true, chat: false },
      };
      idleMemory.set(bot.id, mem);
    } else {
      taken.add(mem.idx);
    }
    spots.set(bot.id, mem.spot);
  });

  // If two idle bots sit right next to each other (e.g. courtyard tea cushions or bar stools), let them chat!
  for (let i = 0; i < idleBots.length; i++) {
    const a = spots.get(idleBots[i].bot.id);
    if (!a) continue;
    a.chat = false;
    for (let j = 0; j < idleBots.length; j++) {
      if (i === j) continue;
      const b = spots.get(idleBots[j].bot.id);
      if (b && a.pos.distanceTo(b.pos) < 1.85) a.chat = true;
    }
  }

  return { spots, activeScreens, floorWing };
}
