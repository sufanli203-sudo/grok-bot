// Seating plan for the Chinese office: Ora is the office director and assigns
// each bot a role, a floor, and a private desk. Station numbers are 1-8:
// 1-4 face the window, 5-8 are the inner row, with an aisle between.
export const FLOOR_ORDER = ['发文', '调研', '运营'];
export const FLOOR_LAYOUT = { '发文': 'media', '调研': 'library', '运营': 'ops' };

export const STATIONS = [
  { n: 1, x: -6.05, z: -3.45, yaw: Math.PI },
  { n: 2, x: -3.55, z: -3.45, yaw: Math.PI },
  { n: 3, x: -1.05, z: -3.45, yaw: Math.PI },
  { n: 4, x:  1.45, z: -3.45, yaw: Math.PI },
  { n: 5, x: -6.05, z:  1.85, yaw: Math.PI },
  { n: 6, x: -3.55, z:  1.85, yaw: Math.PI },
  { n: 7, x: -1.05, z:  1.85, yaw: Math.PI },
  { n: 8, x:  1.45, z:  1.85, yaw: Math.PI },
];

// desk = legacy 1-8 id used by lib/state.js to reserve a unique floor desk number.
// seat = 1-based index into the current wing desk array in scene/estate.js
//   发文/media: Nico 1, Vera 2, Zane 3, Amber 4
//   调研/library: Ivy 1, Quinn 2
//   运营/ops: Ora 1 (director), Leo 2, Reed 3
export const PEOPLE = {
  'Nico-NBT发文':    { floor: '发文', desk: 1, seat: 1, role: 'NBT发文主管', short: 'Nico' },
  'Vera-GV发文':     { floor: '发文', desk: 3, seat: 2, role: 'GV发文专员', short: 'Vera' },
  'Zane-Zenith发文': { floor: '发文', desk: 5, seat: 3, role: 'Zenith发文专员', short: 'Zane' },
  'Amber-个人社媒':    { floor: '发文', desk: 7, seat: 4, role: '个人社媒专员', short: 'Amber' },
  'Ivy-市场调研':    { floor: '调研', desk: 2, seat: 1, role: '调研主管', short: 'Ivy' },
  'Quinn-背调':      { floor: '调研', desk: 6, seat: 2, role: '背调专员', short: 'Quinn' },
  'Ora-市场统筹':    { floor: '运营', desk: 2, seat: 1, role: '办公室总监', short: 'Ora', director: true },
  'Leo-个人助理':    { floor: '运营', desk: 5, seat: 2, role: '总监助理', short: 'Leo' },
  'Reed-日报':       { floor: '运营', desk: 7, seat: 3, role: '日报专员', short: 'Reed' },
};

export function planFor(name) {
  return PEOPLE[name] || null;
}

export function layoutForFloor(floor) {
  const name = floor?.name || floor?.id || floor || '';
  return FLOOR_LAYOUT[name] || null;
}

export function floorOrderIndex(floor) {
  const name = floor?.name || floor?.id || floor || '';
  return FLOOR_ORDER.indexOf(name);
}

export function shortName(name) {
  const p = planFor(name);
  if (p?.short) return p.short;
  const s = String(name || '');
  const i = s.search(/[-—–]/);
  return i > 0 ? s.slice(0, i) : s;
}
