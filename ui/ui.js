// Soft-illustrated Japanese/Nordic UI Controller for Grok Bot Courtyard Atelier.
// Handles Wing Switcher, Attention Triage, Team Roster, Bot Detail Inspector, Activity/Routines tabs,
// Atmosphere Mood cycling, Zen/Wallpaper mode, and Channel Connection modal.
import { STATUS_COLORS, mapFloorToWingKey } from '../scene/actors.js';
import { shortName, planFor } from '../data/office-plan.js';

const STATUS_LABEL = {
  working: '工作中',
  waiting_user: '等你处理',
  error: '出错',
  stuck: '卡住了',
  done: '已完成',
  idle: '小憩中',
};

const MOOD_CYCLE = ['auto', 'morning', 'day', 'golden', 'night'];
const MOOD_NAMES = { auto: '自动', morning: '晨光', day: '午后', golden: '落日', night: '夜灯' };

let cbs = {};
let activeTab = 'feed'; // 'feed' | 'routines'
let curMoodMode = 'auto';

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function initUI(callbacks = {}) {
  cbs = callbacks;

  $('btn-mood')?.addEventListener('click', cycleMood);
  $('btn-zen-mood')?.addEventListener('click', cycleMood);
  $('btn-zen')?.addEventListener('click', () => cbs.onToggleZen?.(true));
  $('btn-zen-exit')?.addEventListener('click', () => cbs.onToggleZen?.(false));

  $('cam-bar')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cam]');
    if (!btn) return;
    cbs.onCamera?.(btn.dataset.cam);
  });

  // Channel connect modal
  const modal = $('channel-modal');
  const input = $('channel-input');
  $('btn-channel')?.addEventListener('click', () => {
    input.value = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
    modal.hidden = false;
    setTimeout(() => input.focus(), 40);
  });
  modal?.addEventListener('click', (e) => {
    if (e.target.closest('[data-close="1"]')) modal.hidden = true;
  });
  $('channel-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = input.value.trim().replace(/^#/, '');
    if (!raw) return;
    modal.hidden = true;
    location.hash = '#' + encodeURIComponent(raw);
    location.reload();
  });
  $('btn-use-demo')?.addEventListener('click', () => {
    modal.hidden = true;
    if (location.hash) { location.hash = ''; location.reload(); }
  });
  $('btn-copy-wall')?.addEventListener('click', async () => {
    const u = new URL(location.href);
    u.searchParams.set('mode', 'wallpaper');
    try { await navigator.clipboard.writeText(u.href); $('btn-copy-wall').textContent = '已复制壁纸链接 ✓'; }
    catch { $('btn-copy-wall').textContent = u.href; }
    setTimeout(() => { $('btn-copy-wall').textContent = '复制壁纸模式链接 (?mode=wallpaper)'; }, 2200);
  });

  // Live clock tick
  const tickClock = () => {
    const el = $('clock-el');
    if (el) el.textContent = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  };
  tickClock();
  setInterval(tickClock, 15000);
}

function cycleMood() {
  const idx = (MOOD_CYCLE.indexOf(curMoodMode) + 1) % MOOD_CYCLE.length;
  curMoodMode = MOOD_CYCLE[idx];
  const st = cbs.onMood?.(curMoodMode);
  updateMoodLabel(st || { mode: curMoodMode, mood: curMoodMode });
}

export function updateMoodLabel({ mode, mood }) {
  curMoodMode = mode || 'auto';
  const text = mode === 'auto' ? `自动·${MOOD_NAMES[mood] || '午后'}` : (MOOD_NAMES[mode] || '午后');
  const el = $('mood-label');
  if (el) el.textContent = text;
  const zEl = $('btn-zen-mood');
  if (zEl) zEl.textContent = text;
}

export function renderUI(state, view) {
  if (!state) return;
  const bots = Object.values(state.bots || {});
  const floors = [...(state.floors || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const floorWing = new Map();
  floors.forEach((f, i) => floorWing.set(f.id, mapFloorToWingKey(f, i)));

  // 1. Live / Demo badge
  const live = $('live-badge');
  if (live) {
    const isDemo = !!state.demoLocal;
    live.dataset.mode = isDemo ? 'demo' : 'live';
    live.querySelector('span').textContent = isDemo ? '演示' : '实时';
  }

  // 2. Wing navigation pills
  const nav = $('wing-nav');
  if (nav) {
    const wingDefs = [
      { key: 'all', label: '全景庭院', bots: bots },
      ...floors.map((f, i) => ({
        key: mapFloorToWingKey(f, i),
        floorId: f.id,
        label: f.name || f.id,
        bots: bots.filter((b) => b.floor === f.id),
      })),
    ];
    nav.innerHTML = wingDefs.map((w) => {
      const dots = w.key === 'all' ? '' : w.bots.slice(0, 5).map((b) => {
        const c = STATUS_COLORS[b.effective_status || b.status] || STATUS_COLORS.idle;
        return `<i style="--c:${c}"></i>`;
      }).join('');
      const active = (view.activeFloorId ? w.floorId === view.activeFloorId : w.key === (view.activeWing || 'all'));
      return `<button type="button" class="at-wing-btn" data-wing="${esc(w.key)}" data-floor="${esc(w.floorId || '')}" data-active="${active ? '1' : '0'}">${esc(w.label)}${dots ? `<span class="at-wing-dots">${dots}</span>` : ''}</button>`;
    }).join('');
    nav.querySelectorAll('button').forEach((btn) => {
      btn.onclick = () => cbs.onSelectWing?.(btn.dataset.wing, btn.dataset.floor || null);
    });
  }

  // 3. Summary counts & weekly quota
  const counts = { working: 0, attn: 0, idle: 0, done: 0 };
  for (const b of bots) {
    const s = b.effective_status || b.status || 'idle';
    if (s === 'working') counts.working++;
    else if (s === 'waiting_user' || s === 'error' || s === 'stuck') counts.attn++;
    else if (s === 'done') counts.done++;
    else counts.idle++;
  }
  const sumEl = $('summary-el');
  if (sumEl) {
    sumEl.innerHTML = `
      <span class="at-stat"><i style="--c:${STATUS_COLORS.working}"></i>工作 <b>${counts.working}</b></span>
      <span class="at-stat"><i style="--c:${STATUS_COLORS.waiting_user}"></i>待处理 <b>${counts.attn}</b></span>
      <span class="at-stat"><i style="--c:${STATUS_COLORS.idle}"></i>小憩 <b>${counts.idle}</b></span>`;
  }
  const pct = Math.round(state.usage?.total_used_pct ?? 0);
  const qEl = $('quota-el');
  if (qEl) {
    qEl.hidden = state.usage == null;
    if (state.usage != null) {
      $('quota-fill').style.width = `${Math.min(100, Math.max(0, pct))}%`;
      $('quota-pct').textContent = `${pct}%`;
    }
  }

  // 4. Zen / Wallpaper bar
  const zen = !!(view.zen || view.wallpaper);
  document.documentElement.classList.toggle('is-zen', !!view.zen);
  document.documentElement.classList.toggle('is-wallpaper', !!view.wallpaper);
  const zenBar = $('zen-bar');
  if (zenBar) {
    zenBar.hidden = !zen;
    const clock = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    $('zen-summary').textContent = `Grok Bot 庭院 · ${counts.working} 工作中 · ${counts.attn} 等你处理 · ${counts.idle} 小憩 · ${clock}`;
  }

  // 5. Left Column: Attention Triage
  const attnBots = bots.filter((b) => ['waiting_user', 'error', 'stuck'].includes(b.effective_status || b.status));
  const triage = $('triage-card');
  if (triage) {
    triage.hidden = attnBots.length === 0;
    if (attnBots.length) {
      triage.innerHTML = `
        <div class="at-card-head"><span>等你处理</span><span class="at-card-count">${attnBots.length}</span></div>
        <div class="at-triage-list">${attnBots.map((b) => {
          const s = b.effective_status || b.status;
          const col = STATUS_COLORS[s] || STATUS_COLORS.waiting_user;
          return `<div class="at-triage-item" data-bot="${esc(b.id)}" style="--c:${col}">
            <div class="at-triage-top">
              <span class="at-triage-name"><i class="at-tag-dot" style="background:${col}"></i>${esc(shortName(b.name))}</span>
              <span style="font-size:11px;color:${col};font-weight:600">${STATUS_LABEL[s] || s}</span>
            </div>
            <div class="at-triage-step">${esc(b.step || b.task || '需要你的确认')}</div>
            ${b.chat_url ? `<a class="at-chat-link" href="${esc(b.chat_url)}" data-chat="1">打开对话 ↗</a>` : ''}
          </div>`;
        }).join('')}</div>`;
      triage.querySelectorAll('.at-triage-item').forEach((item) => {
        item.onclick = (e) => {
          if (e.target.closest('[data-chat="1"]')) return;
          cbs.onSelectBot?.(item.dataset.bot);
        };
      });
    }
  }

  // 6. Left Column: Roster List (filtered by active wing or all)
  const roster = $('roster-card');
  if (roster) {
    const visibleBots = view.activeFloorId
      ? bots.filter((b) => b.floor === view.activeFloorId)
      : (view.activeWing && view.activeWing !== 'all'
        ? bots.filter((b) => floorWing.get(b.floor) === view.activeWing)
        : bots);
    const wingTitle = view.activeFloorId
      ? (floors.find((f) => f.id === view.activeFloorId)?.name || '成员')
      : '全部成员';
    roster.innerHTML = `
      <div class="at-card-head"><span>${esc(wingTitle)}</span><span class="at-card-count">${visibleBots.length}</span></div>
      <div class="at-roster-list">${visibleBots.map((b) => {
        const s = b.effective_status || b.status || 'idle';
        const stCol = STATUS_COLORS[s] || STATUS_COLORS.idle;
        const avCol = b.look?.color || b.color || '#8EA089';
        const sn = shortName(b.name);
        const role = planFor(b.name)?.role || b.floor || '';
        return `<button type="button" class="at-bot-row" data-bot="${esc(b.id)}" data-selected="${view.selectedBot === b.id ? '1' : '0'}">
          <span class="at-avatar-dot" style="--col:${esc(avCol)};--st:${stCol}">${esc(sn.slice(0, 1).toUpperCase())}</span>
          <span class="at-bot-info">
            <span class="at-bot-line1"><span class="at-bot-name">${esc(sn)}</span><span class="at-bot-role">${esc(role)}</span></span>
            <span class="at-bot-step">${esc(b.step || STATUS_LABEL[s] || '')}</span>
          </span>
        </button>`;
      }).join('')}</div>`;
    roster.querySelectorAll('.at-bot-row').forEach((btn) => {
      btn.onclick = () => cbs.onSelectBot?.(btn.dataset.bot);
    });
  }

  // 7. Right Column: Selected Bot Detail Inspector
  const detail = $('detail-card');
  const selBot = view.selectedBot ? state.bots?.[view.selectedBot] : null;
  if (detail) {
    detail.hidden = !selBot;
    if (selBot) {
      const s = selBot.effective_status || selBot.status || 'idle';
      const stCol = STATUS_COLORS[s] || STATUS_COLORS.idle;
      const avCol = selBot.look?.color || selBot.color || '#8EA089';
      const sn = shortName(selBot.name);
      const role = planFor(selBot.name)?.role || selBot.floor || '';
      const today = selBot.today || {};
      const mins = Math.round(today.working_min || 0);
      const hrs = mins >= 60 ? `${(mins / 60).toFixed(1)}h` : `${mins}m`;
      const share = selBot.usage_share != null ? `${Number(selBot.usage_share).toFixed(1)}%` : '—';
      const hist = (selBot.history || []).slice(0, 5);

      detail.innerHTML = `
        <div class="at-detail-head">
          <span class="at-avatar-dot" style="--col:${esc(avCol)};--st:${stCol}">${esc(sn.slice(0, 1).toUpperCase())}</span>
          <div class="at-detail-title">
            <h4>${esc(selBot.name)}</h4>
            <p>${esc(role)}${selBot.floor ? ` · ${esc(selBot.floor)}` : ''}</p>
          </div>
          <button type="button" class="at-close" id="btn-close-detail" aria-label="关闭">×</button>
        </div>
        <span class="at-status-chip" style="--c:${stCol}"><i class="at-tag-dot" style="background:${stCol}"></i>${STATUS_LABEL[s] || s}</span>
        ${selBot.task ? `<div class="at-detail-task">${esc(selBot.task)}</div>` : ''}
        <div class="at-detail-step">${esc(selBot.step || '正在庭院里休息，随时待命。')}</div>
        <div class="at-metrics">
          <div class="at-metric"><b>${hrs}</b><span>今日工作</span></div>
          <div class="at-metric"><b>${today.tasks_done ?? 0}</b><span>已完成</span></div>
          <div class="at-metric"><b>${share}</b><span>本周额度</span></div>
        </div>
        ${selBot.chat_url ? `<a class="at-primary-btn" style="text-align:center;text-decoration:none" href="${esc(selBot.chat_url)}">打开 Grok Bot 对话 ↗</a>` : ''}
        ${hist.length ? `<div class="at-hist">${hist.map((h) => `<div class="at-hist-row"><span class="at-hist-t">${fmtTime(h.t)}</span><span>${esc(h.step || STATUS_LABEL[h.status] || '')}</span></div>`).join('')}</div>` : ''}`;
      $('btn-close-detail').onclick = () => cbs.onSelectBot?.(null);
    }
  }

  // 8. Right Column: Live Activity & Routines Drawer
  const stream = $('stream-card');
  if (stream) {
    const feed = (state.feed || []).slice(0, 18);
    const routines = (state.routines || []).slice(0, 14);
    const bodyHtml = activeTab === 'feed'
      ? (feed.length ? feed.map((f) => {
          const col = STATUS_COLORS[f.status] || STATUS_COLORS.idle;
          return `<div class="at-feed-item">
            <div class="at-feed-top">
              <span class="at-feed-who"><i style="--c:${col}"></i>${esc(shortName(f.name || f.bot))}</span>
              <span class="at-feed-time">${fmtTime(f.t)}</span>
            </div>
            <div class="at-feed-txt">${esc(f.step || STATUS_LABEL[f.status] || '')}</div>
          </div>`;
        }).join('') : '<div class="at-empty">暂无近期动态</div>')
      : (routines.length ? routines.map((r) => `<div class="at-feed-item">
          <div class="at-feed-top">
            <span class="at-feed-who"><i style="--c:${STATUS_COLORS.working}"></i>${esc(r.routine)}</span>
            <span class="at-feed-time">${esc(r.schedule || fmtTime(r.next_run))}</span>
          </div>
          <div class="at-feed-txt">${esc(shortName(r.name || r.bot))}</div>
        </div>`).join('') : '<div class="at-empty">暂无例行日程</div>');

    stream.innerHTML = `
      <div class="at-tabs">
        <button type="button" class="at-tab" data-tab="feed" data-active="${activeTab === 'feed' ? '1' : '0'}">实时动态</button>
        <button type="button" class="at-tab" data-tab="routines" data-active="${activeTab === 'routines' ? '1' : '0'}">例行日程</button>
      </div>
      <div class="at-stream-body">${bodyHtml}</div>`;
    stream.querySelectorAll('.at-tab').forEach((btn) => {
      btn.onclick = () => { activeTab = btn.dataset.tab; renderUI(state, view); };
    });
  }
}
