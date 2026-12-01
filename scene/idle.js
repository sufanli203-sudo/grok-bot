// Idle bots leave their desks, wander the tea pantry and lounge, and chat
// with a nearby colleague. Spots are stable until a dwell timer ends, so
// actor.travelTo only runs when the destination actually changes.
import * as THREE from 'three';
import { REDUCED } from './spring.js';

const ai = new Map();
const CHAT_GAP = 0.85;
const CHAT_RANGE = 2.4;

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

function teaWaypoints(assets) {
  const pts = [];
  const seats = (assets.spots?.lounges || []).filter(Boolean);
  for (const s of seats) pts.push({ pos: s.pos.clone(), yaw: s.yaw, lounge: true, sit: true });
  const extras = [
    [5.15, -4.35, 0.6],
    [6.25, -4.15, -0.4],
    [5.55, -3.15, 0.2],
    [6.35, -2.05, 0.1],
    [5.45, -0.85, -0.2],
    [6.55, 0.25, 0.5],
    [4.55, 1.55, 0.8],
    [6.85, 1.75, -1.2],
    [5.55, 2.85, 3.2],
    [4.25, 0.55, 1.0],
  ];
  for (const [x, z, yaw] of extras) {
    pts.push({ pos: new THREE.Vector3(x, 0.42, z), yaw, lounge: true, sit: false });
  }
  return pts;
}

function cloneSpot(s, extra = {}) {
  return { pos: s.pos.clone(), yaw: s.yaw, lounge: true, ...extra };
}

function away(spot, occupied, min = 0.7) {
  if (!spot) return false;
  for (const p of occupied) {
    if (p && spot.pos.distanceTo(p) < min) return false;
  }
  return true;
}

function pick(points, occupied, preferSit, seed) {
  const pool = points.filter((p) => (preferSit ? p.sit : !p.sit) && away(p, occupied));
  const fallback = points.filter((p) => away(p, occupied, 0.45));
  const list = pool.length ? pool : fallback;
  if (!list.length) return points[Math.floor(seed * points.length)] || points[0];
  return list[Math.floor(seed * list.length) % list.length];
}

function faceEachOther(mid, dir) {
  const n = dir.clone();
  if (n.lengthSq() < 1e-6) n.set(1, 0, 0);
  n.y = 0; n.normalize();
  const a = mid.clone().addScaledVector(n, -CHAT_GAP / 2);
  const b = mid.clone().addScaledVector(n, CHAT_GAP / 2);
  a.y = b.y = 0.42;
  const yawA = Math.atan2(n.x, n.z);
  const yawB = Math.atan2(-n.x, -n.z);
  return [
    { pos: a, yaw: yawA, lounge: true, chat: true },
    { pos: b, yaw: yawB, lounge: true, chat: true },
  ];
}

/** Clear AI when a bot leaves the floor or the office is rebuilt. */
export function resetIdle() { ai.clear(); }

/**
 * Returns a Map(botId -> spot) for idle bots on this floor.
 * Working / waiting / error / stuck bots are omitted (the caller seats them at their desk).
 */
export function assignIdle(bots, assets, now, actors) {
  const map = new Map();
  const idle = (bots || []).filter((b) => (b.effective_status || b.status) === 'idle');
  const live = new Set(idle.map((b) => b.id));
  for (const id of [...ai.keys()]) if (!live.has(id)) ai.delete(id);
  if (!idle.length) return map;

  if (REDUCED) {
    const seats = (assets.spots?.lounges || []).filter(Boolean);
    idle.forEach((b, i) => { if (seats[i]) map.set(b.id, cloneSpot(seats[i], { sit: true })); });
    return map;
  }

  const points = teaWaypoints(assets);
  const occupied = [];
  for (const st of ai.values()) if (st.spot) occupied.push(st.spot.pos);

  // End chats if a partner left.
  for (const b of idle) {
    const st = ai.get(b.id);
    if (st?.mode === 'chat' && st.partner && !live.has(st.partner)) {
      st.mode = 'wander'; st.partner = null; st.until = now; st.spot = null;
    }
  }

  // Try to start a new chat between two free wanderers.
  const free = idle.filter((b) => {
    const st = ai.get(b.id);
    return !st || (st.mode !== 'chat' && now >= (st.until || 0) && st.mode !== 'travel');
  });
  for (let i = 0; i < free.length - 1; i++) {
    const a = free[i], sa = ai.get(a.id);
    if (sa?.mode === 'chat') continue;
    if (sa && now - (sa.lastChat || 0) < 9) continue;
    let partner = null, best = CHAT_RANGE;
    for (let j = i + 1; j < free.length; j++) {
      const b = free[j], sb = ai.get(b.id);
      if (sb?.mode === 'chat') continue;
      if (sb && now - (sb.lastChat || 0) < 9) continue;
      if (sa?.lastPartner === b.id || sb?.lastPartner === a.id) continue;
      const pa = (sa?.spot?.pos) || actors?.get(a.id)?.root.position;
      const pb = (sb?.spot?.pos) || actors?.get(b.id)?.root.position;
      if (!pa || !pb) continue;
      const d = pa.distanceTo(pb);
      if (d < best) { best = d; partner = b; }
    }
    if (!partner) continue;
    const pa = (sa?.spot?.pos) || actors.get(a.id).root.position;
    const pb = (ai.get(partner.id)?.spot?.pos) || actors.get(partner.id).root.position;
    const mid = pa.clone().add(pb).multiplyScalar(0.5);
    mid.x = Math.min(7.2, Math.max(3.4, mid.x));
    mid.z = Math.min(3.2, Math.max(-4.8, mid.z));
    const [spotA, spotB] = faceEachOther(mid, pb.clone().sub(pa));
    const dur = 8 + hash(a.id + partner.id + Math.floor(now)) * 8;
    ai.set(a.id, { mode: 'chat', partner: partner.id, lastPartner: partner.id, lastChat: now, until: now + dur, spot: spotA });
    ai.set(partner.id, { mode: 'chat', partner: a.id, lastPartner: a.id, lastChat: now, until: now + dur, spot: spotB });
  }

  for (const b of idle) {
    let st = ai.get(b.id);
    const actor = actors?.get(b.id);
    const travelling = actor?.anim?.kind === 'travel';
    if (!st) {
      const spot = pick(points, occupied, false, hash(b.id + 's'));
      st = { mode: 'wander', until: now + 2.5 + hash(b.id) * 4, spot: cloneSpot(spot), lastChat: 0, lastPartner: null };
      ai.set(b.id, st);
      occupied.push(st.spot.pos);
    } else if (!travelling && now >= st.until) {
      const ix = occupied.findIndex((p) => p === st.spot?.pos);
      if (ix >= 0) occupied.splice(ix, 1);
      const sit = hash(b.id + String(Math.floor(now))) < 0.28;
      const nxt = pick(points, occupied, sit, hash(b.id + ':' + Math.floor(now * 3)));
      const dwell = (sit ? 7 : 3) + hash(b.id + 'd' + Math.floor(now)) * (sit ? 6 : 5);
      st.mode = sit ? 'sit' : 'wander';
      st.partner = null;
      st.spot = cloneSpot(nxt);
      st.until = now + dwell;
      occupied.push(st.spot.pos);
    }
    if (st.spot) map.set(b.id, st.spot);
  }
  return map;
}
