/* ============================================================
   app.js · 主入口
   路由 / 主题 / 新建 / 全局搜索 / 今日概览 / 截止提醒
   ============================================================ */

const App = (() => {
  let currentView = 'calendar';

  function init() {
    Store.init();
    applyTheme(Store.get().settings.theme);
    bindNav();
    bindRail();
    bindTheme();
    bindNew();
    bindSearch();
    bindDrawerClose();
    bindKeyboard();

    Calendar.init();
    Gantt.init();
    Dash.init();
    Books.init();
    Finance.init();

    switchView('today');
    updateDueBadge();
  }

  // ---------- 路由 ----------
  function switchView(view) {
    currentView = view;
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    document.querySelectorAll('.topbar .nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === view));
    document.querySelectorAll('.rail .rail-btn[data-jump]').forEach(r => r.classList.toggle('active', r.dataset.jump === view));
    if (view === 'today') Today.render();
    if (view === 'calendar') Calendar.render();
    if (view === 'gantt') Gantt.render();
    if (view === 'dash') Dash.render();
    if (view === 'books') Books.render();
    if (view === 'finance') Finance.render();
    closeDrawer();
  }
  function bindNav() {
    document.getElementById('mainNav').addEventListener('click', (e) => {
      const n = e.target.closest('.nav-item'); if (n) switchView(n.dataset.view);
    });
    document.querySelectorAll('.rail .rail-btn[data-jump]').forEach(r => {
      r.onclick = () => switchView(r.dataset.jump);
    });
  }
  function bindRail() {
    document.getElementById('todayOverview').onclick = openTodayOverview;
  }

  // ---------- 主题 ----------
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    Store.get().settings.theme = t; Store.save();
    const icon = document.getElementById('iconSun');
    icon.innerHTML = t === 'dark'
      ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="currentColor" stroke="none"/>'
      : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>';
  }
  function bindTheme() {
    document.getElementById('themeToggle').onclick = () => {
      const next = Store.get().settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    };
  }

  // ---------- 新建按钮 ----------
  function bindNew() {
    document.getElementById('newBtn').onclick = () => {
      if (currentView === 'today') { switchView('calendar'); setTimeout(() => Calendar.openNewDialog(), 100); }
      else if (currentView === 'calendar') Calendar.openNewDialog();
      else if (currentView === 'gantt') Gantt.openTaskEditor();
      else if (currentView === 'dash') {
        // 让用户选：每日任务 / 热点 / 复盘 / 灵感
        const body = UI.el('div', { class: 'flex col gap-2' });
        const opts = [
          ['每日任务', () => { const d = UI.D.iso(new Date()); UI.closeModal(); /* Dash 内部方法不可直接调，刷新后用按钮 */ switchView('dash'); }],
          ['抖音热点', () => { UI.closeModal(); switchView('dash'); }],
          ['内容复盘', () => { UI.closeModal(); switchView('dash'); setTimeout(() => Dash.openReviewEditor(), 100); }],
          ['灵感素材', () => { UI.closeModal(); switchView('dash'); setTimeout(() => Dash.openInspireEditor(), 100); }],
        ];
        for (const [t, fn] of opts) {
          body.appendChild(UI.el('button', { class: 'btn', style: 'justify-content:flex-start', onclick: fn, text: t }));
        }
        UI.modal({ title: '新建', body });
      }
      else if (currentView === 'books') {
        switchView('books'); setTimeout(() => document.getElementById('newBookBtn').click(), 100);
      }
      else if (currentView === 'finance') {
        const body = UI.el('div', { class: 'flex col gap-2' });
        const opts = [
          ['记一笔账单', () => { UI.closeModal(); switchView('finance'); setTimeout(() => Finance.openTxEditor(), 100); }],
          ['账户转账', () => { UI.closeModal(); switchView('finance'); setTimeout(() => Finance.openTxEditor(null, 'transfer'), 100); }],
          ['新建账户', () => { UI.closeModal(); switchView('finance'); setTimeout(() => Finance.openAccountEditor(), 100); }],
          ['新建存钱计划', () => { UI.closeModal(); switchView('finance'); setTimeout(() => Finance.openPlanEditor(), 100); }],
        ];
        for (const [t, fn] of opts) {
          body.appendChild(UI.el('button', { class: 'btn', style: 'justify-content:flex-start', onclick: fn, text: t }));
        }
        UI.modal({ title: '新建', body });
      }
    };
  }

  // ---------- 抽屉关闭 ----------
  function bindDrawerClose() {
    document.getElementById('drawerClose').onclick = closeDrawer;
  }
  function closeDrawer() { UI.closeDrawer(); }

  // ---------- 全局搜索 ----------
  function bindSearch() {
    const input = document.getElementById('globalSearch');
    const pop = document.getElementById('searchPop');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { pop.classList.add('hidden'); return; }
      const results = searchAll(q);
      if (!results.length) { pop.classList.add('hidden'); return; }
      pop.classList.remove('hidden');
      pop.innerHTML = '';
      const groups = {};
      for (const r of results) { (groups[r.group] = groups[r.group] || []).push(r); }
      for (const [g, items] of Object.entries(groups)) {
        pop.appendChild(UI.el('div', { class: 'group-label', text: g }));
        for (const r of items.slice(0, 6)) {
          const row = UI.el('div', { class: 'result', onclick: () => { pop.classList.add('hidden'); input.value = ''; r.action(); } }, [
            UI.el('div', { class: 'ic', html: r.icon }),
            UI.el('div', { class: 'txt' }, [UI.el('div', { class: 't', text: r.title }), UI.el('div', { class: 's', text: r.sub })]),
          ]);
          pop.appendChild(row);
        }
      }
    });
    input.addEventListener('blur', () => setTimeout(() => pop.classList.add('hidden'), 200));
    input.addEventListener('focus', () => { if (input.value.trim()) input.dispatchEvent(new Event('input')); });
  }

  function searchAll(q) {
    const d = Store.get(); const out = [];
    for (const e of d.events) if (e.title.toLowerCase().includes(q) || (e.note || '').toLowerCase().includes(q))
      out.push({ group: '日历事件', icon: UI.icons.calendar, title: e.title, sub: UI.D.fmtDate(e.start), action: () => { switchView('calendar'); setTimeout(() => Calendar.openEventEditor ? openEventFromSearch(e.id) : null, 100); } });
    for (const t of d.todos) if (t.title.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q))
      out.push({ group: '提醒事项', icon: UI.icons.todo, title: t.title, sub: t.hasDue ? UI.D.fmtDate(t.dueDate) : '无截止', action: () => { switchView('calendar'); setTimeout(() => Calendar.openTodoDetail(t.id), 100); } });
    for (const p of d.projects) if (p.name.toLowerCase().includes(q))
      out.push({ group: '项目', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h10M3 12h16M3 18h7"/></svg>', title: p.name, sub: p.level === 1 ? '一级分类' : '二级板块', action: () => { switchView('gantt'); } });
    for (const t of d.ganttTasks) if (t.title.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q))
      out.push({ group: '项目任务', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h10M3 12h16M3 18h7"/></svg>', title: t.title, sub: `${UI.D.fmtDate(t.start)} ~ ${UI.D.fmtDate(t.end)}`, action: () => { switchView('gantt'); setTimeout(() => Gantt.openTaskEditor(t.id), 100); } });
    for (const r of d.reviews) if (r.title.toLowerCase().includes(q) || (r.pros || '').toLowerCase().includes(q) || (r.cons || '').toLowerCase().includes(q) || (r.plan || '').toLowerCase().includes(q))
      out.push({ group: '内容复盘', icon: UI.icons.review, title: r.title, sub: UI.D.fmtDate(r.date), action: () => { switchView('dash'); setTimeout(() => Dash.openReviewEditor(r.id), 100); } });
    for (const i of d.inspirations) if (i.body.toLowerCase().includes(q) || (i.tags || []).some(t => t.toLowerCase().includes(q)))
      out.push({ group: '灵感素材', icon: UI.icons.bulb, title: i.body.slice(0, 30), sub: i.type + ' · ' + (i.tags || []).join(','), action: () => { switchView('dash'); setTimeout(() => Dash.openInspireEditor(i.id), 100); } });
    for (const b of d.books) if (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || (b.summary || '').toLowerCase().includes(q) || (b.viewpoint || '').toLowerCase().includes(q) || (b.insight || '').toLowerCase().includes(q))
      out.push({ group: '读书笔记', icon: UI.icons.book, title: b.title, sub: b.author, action: () => { switchView('books'); setTimeout(() => Books.openBookDetail(b.id), 100); } });
    const finIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/></svg>';
    for (const a of d.accounts) if (a.name.toLowerCase().includes(q))
      out.push({ group: '资产账户', icon: finIcon, title: a.name, sub: `¥${a.balance.toFixed(2)}`, action: () => { switchView('finance'); } });
    for (const t of d.transactions) if ((t.note || '').toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q))
      out.push({ group: '账单记录', icon: finIcon, title: `${t.type === 'income' ? '+' : '-'}¥${t.amount} ${t.category}`, sub: (t.note || '') + ' · ' + UI.D.fmtDate(t.date), action: () => { switchView('finance'); } });
    for (const p of d.savingsPlans) if (p.name.toLowerCase().includes(q) || (p.note || '').toLowerCase().includes(q))
      out.push({ group: '存钱计划', icon: finIcon, title: p.name, sub: `¥${p.saved}/${p.target}`, action: () => { switchView('finance'); setTimeout(() => { Finance.state.tab = 'savings'; Finance.render(); }, 100); } });
    return out;
  }

  // ---------- 今日概览 ----------
  function openTodayOverview() {
    const today = UI.D.iso(new Date());
    const d = Store.get();
    const todayEvents = d.events.filter(e => UI.D.iso(e.start) === today);
    const dueTodos = d.todos.filter(t => t.hasDue && t.dueDate <= today && !t.done);
    const nearDlTasks = d.ganttTasks.filter(t => {
      if (t.status === 'done') return false;
      const dd = UI.D.diffDays(new Date(), UI.D.dt(t.deadline));
      return dd >= 0 && dd <= (d.settings.dlThreshold || 3);
    });
    const dailyTasks = (d.dailyTasks[today] || []);
    const dailyDone = dailyTasks.filter(t => t.done).length;
    const inclAccts = d.accounts.filter(a => a.include);
    const netAssets = inclAccts.reduce((s, a) => s + a.balance, 0);
    const todayPlans = d.savingsPlans.filter(p => !p.archived && p.saved < p.target);

    const body = UI.el('div', { class: 'flex col gap-4' }, [
      UI.el('div', { class: 'list-group' }, [
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'muted', style: 'width:100px', text: '今日事件' }), UI.el('div', { class: 'value', style: 'color:var(--text);font-weight:600', text: String(todayEvents.length) })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'muted', style: 'width:100px', text: '待办逾期/今日' }), UI.el('div', { class: 'value', style: 'color:var(--danger);font-weight:600', text: String(dueTodos.length) })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'muted', style: 'width:100px', text: '临近截止任务' }), UI.el('div', { class: 'value', style: 'color:var(--warning);font-weight:600', text: String(nearDlTasks.length) })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'muted', style: 'width:100px', text: '每日任务' }), UI.el('div', { class: 'value', style: 'color:var(--text);font-weight:600', text: `${dailyDone}/${dailyTasks.length}` })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'muted', style: 'width:100px', text: '净资产' }), UI.el('div', { class: 'value', style: 'color:var(--success);font-weight:600', text: '¥' + netAssets.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })]),
      ]),
      todayEvents.length ? section('今日事件', todayEvents.map(e => UI.el('div', { class: 'list-row', onclick: () => { closeDrawer(); Calendar.openEventEditor ? null : null; } }, [UI.el('span', { class: 'dot', style: { background: UI.COLORS[e.color] } }), UI.el('div', { class: 'label', text: e.title }), UI.el('div', { class: 'value', text: e.allDay ? '全天' : UI.D.fmtTime(e.start) })]))) : null,
      dueTodos.length ? section('待处理待办', dueTodos.map(t => UI.el('div', { class: 'list-row', onclick: () => { closeDrawer(); switchView('calendar'); setTimeout(() => Calendar.openTodoDetail(t.id), 100); } }, [UI.el('div', { class: 'check' }), UI.el('div', { class: 'label', text: t.title }), UI.el('div', { class: 'value', style: 'color:var(--danger)', text: UI.D.fmtDate(t.dueDate) })]))) : null,
      nearDlTasks.length ? section('临近截止', nearDlTasks.map(t => UI.el('div', { class: 'list-row', onclick: () => { closeDrawer(); switchView('gantt'); setTimeout(() => Gantt.openTaskEditor(t.id), 100); } }, [UI.el('span', { class: 'pill warning', text: UI.D.fmtDate(t.deadline) }), UI.el('div', { class: 'label', text: t.title })]))) : null,
      todayPlans.length ? section('存钱计划进度', todayPlans.slice(0, 5).map(p => UI.el('div', { class: 'list-row', onclick: () => { closeDrawer(); switchView('finance'); setTimeout(() => { Finance.state.tab = 'savings'; Finance.render(); }, 100); } }, [UI.el('div', { class: 'label', text: p.name }), UI.el('div', { class: 'value', text: `${Math.round(p.saved / p.target * 100)}%` })]))) : null,
    ]);
    UI.openDrawer({ title: '今日概览', body });
  }

  function section(title, rows) {
    return UI.el('div', { class: 'flex col gap-2' }, [UI.el('div', { class: 'muted', style: 'font-size:11px;font-weight:600', text: title }), UI.el('div', { class: 'list-group' }, rows)]);
  }

  // ---------- 截止提醒徽标 ----------
  function updateDueBadge() {
    const today = UI.D.iso(new Date());
    const cnt = Store.get().todos.filter(t => t.hasDue && t.dueDate <= today && !t.done).length;
    const badge = document.getElementById('dueBadge');
    badge.textContent = cnt;
    badge.classList.toggle('hidden', cnt === 0);
  }

  // ---------- 键盘快捷 ----------
  function bindKeyboard() {
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); document.getElementById('globalSearch').focus(); }
      if (e.key === 'Escape') { UI.closeModal(); closeDrawer(); document.getElementById('searchPop').classList.add('hidden'); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') { e.preventDefault(); document.getElementById('newBtn').click(); }
    });
  }

  // 从 IndexedDB 异步恢复后刷新当前视图
  function refresh() {
    try {
      const v = currentView;
      if (v === 'today') Today.render();
      else if (v === 'calendar') Calendar.render();
      else if (v === 'gantt') Gantt.render();
      else if (v === 'dash') Dash.render();
      else if (v === 'books') Books.render();
      else if (v === 'finance') Finance.render();
      updateDueBadge();
    } catch (e) { /* 首次渲染前可能未就绪，忽略 */ }
  }

  return { init, switchView, updateDueBadge, refresh };
})();

document.addEventListener('DOMContentLoaded', App.init);
