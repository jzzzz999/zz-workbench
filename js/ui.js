/* ============================================================
   ui.js · UI 工具层
   Toast / Modal / Drawer / Icons / 日期工具 / 全局搜索
   ============================================================ */

const UI = (() => {
  // ---------- 日期工具 ----------
  const D = {
    iso(d) { const x = new Date(d); return x.toISOString().slice(0, 10); },
    dt(d) { return new Date(d); },
    addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; },
    addMonths(d, n) { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; },
    addYears(d, n) { const x = new Date(d); x.setFullYear(x.getFullYear() + n); return x; },
    startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; },
    endOfDay(d) { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; },
    startOfWeek(d) { const x = this.startOfDay(d); const day = x.getDay() || 7; x.setDate(x.getDate() - day + 1); return x; }, // 周一为首
    startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); },
    endOfMonth(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); },
    startOfYear(d) { return new Date(d.getFullYear(), 0, 1); },
    sameDay(a, b) { return this.iso(a) === this.iso(b); },
    diffDays(a, b) { return Math.round((this.startOfDay(b) - this.startOfDay(a)) / 86400000); },
    weekdayShort(d) { return ['日', '一', '二', '三', '四', '五', '六'][new Date(d).getDay()]; },
    weekdayShortEn(d) { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d).getDay()]; },
    monthLabel(d) { const x = new Date(d); return `${x.getFullYear()}年${x.getMonth() + 1}月`; },
    fmtTime(d) { const x = new Date(d); return `${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; },
    fmtDate(d) { const x = new Date(d); return `${x.getMonth()+1}月${x.getDate()}日`; },
    fmtDateFull(d) { const x = new Date(d); return `${x.getFullYear()}年${x.getMonth()+1}月${x.getDate()}日`; },
  };

  // ---------- Toast ----------
  function toast(msg, dur = 2200) {
    const wrap = document.getElementById('toast-wrap');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, dur);
  }

  // ---------- Modal ----------
  function modal({ title, body, foot, size }) {
    const mask = document.getElementById('modalMask');
    const m = document.getElementById('modal');
    m.innerHTML = `
      <div class="modal-head"><h3>${title || ''}</h3>
        <button class="btn-icon" data-close><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="modal-body"></div>
      <div class="modal-foot"></div>`;
    if (size === 'lg') m.style.width = '640px';
    else m.style.width = '';
    m.querySelector('.modal-body').appendChild(body);
    if (foot) m.querySelector('.modal-foot').appendChild(foot);
    m.querySelector('[data-close]').onclick = closeModal;
    mask.classList.add('open');
    return { close: closeModal, el: m };
  }
  function closeModal() { document.getElementById('modalMask').classList.remove('open'); }
  document.getElementById('modalMask').addEventListener('click', (e) => { if (e.target.id === 'modalMask') closeModal(); });

  // ---------- Drawer ----------
  function openDrawer({ title, body, foot }) {
    const dw = document.getElementById('drawer');
    document.getElementById('drawerTitle').textContent = title || '详情';
    const b = document.getElementById('drawerBody');
    const f = document.getElementById('drawerFoot');
    b.innerHTML = ''; f.innerHTML = '';
    if (body) b.appendChild(body);
    if (foot) f.appendChild(foot);
    dw.classList.add('open');
  }
  function closeDrawer() { document.getElementById('drawer').classList.remove('open'); }

  // ---------- 图标 ----------
  const ICON_W = 16;
  const icons = {
    calendar: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M3 10h18M8 2v4M16 2v4"/></svg>',
    todo: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    fire: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
    review: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    comment: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  };

  // 颜色映射
  const COLORS = {
    red: '#ff6b6b', orange: '#ff9f43', yellow: '#feca57', green: '#1dd1a1',
    teal: '#54d3c0', blue: '#54a0ff', indigo: '#5f7bff', purple: '#a55eea',
    pink: '#ff7fb6', gray: '#8a8f9c',
  };

  function el(tag, props = {}, children = []) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'dataset') Object.assign(e.dataset, v);
      else if (k === 'style') { for (const [sk, sv] of Object.entries(v)) e.style[sk] = sv; }
      else if (v !== null && v !== undefined) e.setAttribute(k, v);
    }
    for (const c of [].concat(children)) {
      if (c == null) continue;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return e;
  }

  return { D, toast, modal, closeModal, openDrawer, closeDrawer, icons, COLORS, el };
})();
