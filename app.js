// Application Orchestrator for Grok Bot Courtyard & Glass Conservatory Atelier.
// 100% protocol compatible with #<topic> live relay/ntfy feeds (feed.js), /api/state local polling,
// ?mode=wallpaper (&cycle=<sec>, &mood=morning|day|golden|night), and rich local Chinese 9-bot demo simulation.
import { initScene, renderScene, focusWing, focusBot, zoom, rotateStep, resetView, setMood, getMoodState } from './scene/scene.js';
import { initUI, renderUI, updateMoodLabel } from './ui/ui.js';
import { initSound, sfx } from './audio/sound.js';

const params = new URLSearchParams(location.search);
const WALLPAPER = params.get('mode') === 'wallpaper';
const view = {
  activeWing: 'all',
  activeFloorId: null,
  selectedBot: null,
  zen: false,
  wallpaper: WALLPAPER,
};

let state = null;
let demoTimer = null;
let lastStatuses = null;

initScene(document.getElementById('scene'), {
  onSelectBot: (id) => selectBot(id),
  onHoverBot: (id) => sfx.hover(id),
});

initUI({
  onSelectBot: (id) => selectBot(id),
  onSelectWing: (wingKey, floorId) => selectWing(wingKey, floorId),
  onMood: (mode) => setMood(mode),
  onToggleZen: (on) => {
    view.zen = !!on;
    if (view.zen) {
      view.selectedBot = null;
      view.activeWing = 'all';
      view.activeFloorId = null;
    }
    render();
    focusWing(view.activeWing);
  },
  onCamera: (cmd) => {
    if (cmd === 'in') { zoom('in'); sfx.zoom('in'); }
    else if (cmd === 'out') { zoom('out'); sfx.zoom('out'); }
    else if (cmd === 'rotL') rotateStep(-0.26);
    else if (cmd === 'rotR') rotateStep(0.26);
    else if (cmd === 'reset') {
      view.activeWing = 'all';
      view.activeFloorId = null;
      view.selectedBot = null;
      resetView();
      render();
    }
  },
});

if (!WALLPAPER) {
  initSound({ slot: document.getElementById('sound-slot') });
}

// Optional URL mood override (?mood=morning|day|golden|night)
const initMood = params.get('mood');
if (initMood) updateMoodLabel(setMood(initMood));
else updateMoodLabel(getMoodState());

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (view.selectedBot) selectBot(null);
    else if (view.zen) { view.zen = false; render(); focusWing(view.activeWing); }
  }
});

// Optional wallpaper wing cycling (?mode=wallpaper&cycle=18)
const cycleSec = WALLPAPER ? Number(params.get('cycle')) : 0;
if (cycleSec >= 6) {
  const order = ['all', 'media', 'library', 'ops'];
  let ptr = 0;
  setInterval(() => {
    if (document.hidden) return;
    ptr = (ptr + 1) % order.length;
    selectWing(order[ptr], null);
  }, cycleSec * 1000);
}

function selectWing(wingKey, floorId) {
  view.activeWing = wingKey || 'all';
  view.activeFloorId = floorId || null;
  view.selectedBot = null;
  focusWing(view.activeWing);
  sfx.floor(['all', 'media', 'library', 'ops'].indexOf(view.activeWing));
  render();
}

function selectBot(id) {
  const next = id && state?.bots?.[id] ? id : null;
  if (next !== view.selectedBot) sfx.select(!!next);
  view.selectedBot = next;
  render();
  if (next) requestAnimationFrame(() => focusBot(next));
}

function render() {
  if (!state) return;
  if (view.selectedBot && !state.bots?.[view.selectedBot]) view.selectedBot = null;
  renderScene(state, view);
  renderUI(state, view);
  if (!WALLPAPER) checkStatusChimes();
}

function checkStatusChimes() {
  const now = {};
  for (const [id, b] of Object.entries(state.bots || {})) now[id] = b.effective_status || b.status;
  if (lastStatuses) {
    for (const [id, s] of Object.entries(now)) {
      if (lastStatuses[id] && lastStatuses[id] !== s && ['waiting_user', 'error', 'done'].includes(s)) {
        sfx.status(s);
        break;
      }
    }
  }
  lastStatuses = now;
}

// =========================================================================
// Live Channel (#<topic>), Local Server (/api/state), or Rich Chinese Demo
// =========================================================================

const { feedFromLink } = await import('./lib/feedbase.js');
if (feedFromLink(location)) {
  const { feedFromHash, connectFeed } = await import('./feed.js');
  connectFeed(feedFromHash(location.hash, location.search), (data) => {
    state = data;
    render();
  });
  addEventListener('hashchange', () => location.reload());
} else {
  pollServerOrDemo();
}

async function pollServerOrDemo() {
  try {
    const since = state && !state.demoLocal ? `?since=${state.version}` : '';
    const res = await fetch(`api/state${since}`, { cache: 'no-store', credentials: 'same-origin' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
    if (!data.unchanged) { state = data; render(); }
    setTimeout(pollServerOrDemo, 1500);
  } catch {
    if (!state) await startLocalDemo();
  }
}

const DEMO_STEPS = {
  media: {
    working: [
      '正在润色英文社媒图文与技术亮点段落',
      '正在微调水粉插画配图色调与留白节奏',
      '汇总本周三账号互动率并生成对比图表',
      '正在起草下周行业趋势长文提纲',
    ],
    waiting_user: [
      '两版柔和插画封面已就绪，等你选定一版',
      '本周推文排期草稿已完成，待你确认发布',
    ],
    done: [
      '已完成英文推文图文交付并归档',
      '早间社媒灵感卡片已整理完毕',
    ],
    idle: [
      '已完成发文草稿，在庭院锦鲤池边小憩',
      '在木屋廊下品茶，等待下一条选题',
    ],
  },
  library: {
    working: [
      '交叉核对欧洲糖果厂商公开配料与产能信息',
      '整理东南亚功能软糖新品配料趋势表',
      '深挖目标进口商采购习惯与合规认证要求',
    ],
    waiting_user: [
      '新增 5 家重点目标客户名单，待你确认优先级',
      '欧洲客户背调简报初稿就绪，请审阅方向',
    ],
    done: [
      '已完成 3 家目标进口商背景调查简报',
      '竞品官网与展商目录抓取已归档',
    ],
    idle: [
      '在胡桃木书房阅读角小憩片刻',
      '等待下一批重点客户背调名单',
    ],
  },
  ops: {
    working: [
      '统筹审阅发文与调研进度，排定下周节奏',
      '收集全队上午已完成节点与核心运营指标',
      '整理今日客户线索跟进清单与例行提醒',
    ],
    waiting_user: [
      '下周全队重点排期草案已备好，等你拍板',
      '今日运营日报已汇总完毕，请确认分发',
    ],
    done: [
      '午间全队进度汇总已生成并同步',
      '已整理好今日例行任务与提醒节点',
    ],
    idle: [
      '在玻璃花房手冲茶台煮茶小憩',
      '等待下一项新任务指派',
    ],
  },
};

function wingKeyForBot(bot) {
  const f = String(bot.floor || '');
  if (f.includes('调研')) return 'library';
  if (f.includes('运营')) return 'ops';
  return 'media';
}

async function startLocalDemo() {
  const res = await fetch('./data/demo-state.json', { cache: 'no-store' });
  state = await res.json();
  state.demoLocal = true;
  render();
  // Calm, natural demo status simulation every 5.5s
  demoTimer = setInterval(stepDemo, 5500);
}

function stepDemo() {
  const list = Object.values(state.bots || {});
  if (!list.length) return;
  const bot = list[Math.floor(Math.random() * list.length)];
  const cur = bot.effective_status || bot.status;
  const r = Math.random();
  let next = cur;
  if (cur === 'working') next = r < 0.55 ? 'working' : r < 0.78 ? 'done' : r < 0.91 ? 'idle' : 'waiting_user';
  else if (cur === 'done') next = r < 0.68 ? 'idle' : 'working';
  else if (cur === 'waiting_user') next = r < 0.45 ? 'working' : 'waiting_user';
  else next = r < 0.46 ? 'working' : 'idle';

  const wingSteps = DEMO_STEPS[wingKeyForBot(bot)] || DEMO_STEPS.media;
  const pool = wingSteps[next] || wingSteps.working;
  const candidates = pool.filter((s) => s !== bot.step);
  const step = (candidates.length ? candidates : pool)[Math.floor(Math.random() * (candidates.length || pool.length))];
  if (next === cur && step === bot.step) return;

  const now = new Date().toISOString();
  bot.status = next;
  bot.effective_status = next;
  bot.step = step;
  bot.last_event = now;
  const today = (bot.today ||= { working_min: 30, events: 1, tasks_done: 0 });
  today.events++;
  if (next === 'done') today.tasks_done++;
  (bot.history ||= []).unshift({ t: now, status: next, step });
  bot.history.length = Math.min(bot.history.length, 12);
  (state.feed ||= []).unshift({ t: now, bot: bot.id, name: bot.name, status: next, step });
  state.feed.length = Math.min(state.feed.length, 30);
  state.now = now;
  state.version = (state.version || 1) + 1;
  render();
}
