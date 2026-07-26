/* ============================================================
   today.js · 今天首页（图2风格：现在正在做 + 统计卡 + 今日重点）
   ============================================================ */

const Today = (() => {
  function data() { return Store.get(); }

  function render() {
    const view = document.getElementById('view-today');
    const body = view.querySelector('.today-body');
    body.innerHTML = '';

    const today = UI.D.iso(new Date());
    const d = data();
    const now = new Date();
    const hour = now.getHours();
    const greet = hour < 6 ? '夜深了' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : hour < 22 ? '晚上好' : '夜深了';

    // 今日事件
    const todayEvents = d.events.filter(e => UI.D.iso(e.start) === today).sort((a, b) => new Date(a.start) - new Date(b.start));
    // 正在进行的事件
    const doing = todayEvents.find(e => {
      const s = new Date(e.start), en = new Date(e.end);
      return now >= s && now <= en;
    });
    // 进行中的甘特任务
    const doingTask = d.ganttTasks.find(t => t.status === 'progress');
    // 今日待办
    const dueTodos = d.todos.filter(t => t.hasDue && t.dueDate <= today && !t.done);
    // 临近截止
    const threshold = d.settings.dlThreshold || 3;
    const nearDl = d.ganttTasks.filter(t => {
      if (t.status === 'done') return false;
      const dd = UI.D.diffDays(now, UI.D.dt(t.deadline));
      return dd >= 0 && dd <= threshold;
    });
    // 每日任务
    const daily = (d.dailyTasks[today] || []);
    const dailyDone = daily.filter(t => t.done).length;
    const dailyRate = daily.length ? Math.round(dailyDone / daily.length * 100) : 0;
    // 资产
    const net = d.accounts.filter(a => a.include).reduce((s, a) => s + a.balance, 0);
    // 存钱计划
    const savings = d.savingsPlans.filter(p => !p.archived && p.saved < p.target);

    // 顶部 Hero
    const wd = ['日','一','二','三','四','五','六'][now.getDay()];
    body.appendChild(UI.el('div', { class: 'today-hero' }, [
      UI.el('div', { class: 'th-date', text: `${now.getMonth()+1}月${now.getDate()}日 · 星期${wd}` }),
      UI.el('div', { class: 'th-greet', text: `${greet}，ZZ` }),
      UI.el('div', { class: 'th-sub', text: daily.length ? `今日任务完成 ${dailyDone}/${daily.length} · ${dueTodos.length} 项待办待处理` : '今天还没有安排任务，加一个吧' }),
    ]));

    // 统计卡
    body.appendChild(UI.el('div', { class: 'today-stats' }, [
      statCard('今日事件', todayEvents.length, 'rgba(0,122,255,0.12)', 'var(--accent)', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M3 10h18M8 2v4M16 2v4"/></svg>'),
      statCard('待办待处理', dueTodos.length, 'rgba(255,59,48,0.12)', 'var(--danger)', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>'),
      statCard('任务完成率', dailyRate + '%', 'rgba(52,199,89,0.14)', 'var(--success)', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>'),
      statCard('净资产', '¥' + (Math.abs(net) / 10000).toFixed(1) + 'w', 'rgba(255,159,67,0.16)', 'var(--warning)', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>'),
    ]));

    // 现在正在做
    const nowEl = UI.el('div', { class: 'today-now' }, [
      UI.el('div', { class: 'tn-pulse' }),
      UI.el('div', { style: 'flex:1' }, doing || doingTask ? [
        UI.el('div', { class: 'tn-label', text: '现在正在做' }),
        UI.el('div', { class: 'tn-title', text: doing ? doing.title : doingTask.title }),
      ] : [
        UI.el('div', { class: 'tn-label', text: '现在正在做' }),
        UI.el('div', { class: 'tn-empty', text: '当前没有进行中的事项' }),
      ]),
    ]);
    body.appendChild(nowEl);

    // 今日重点
    const focus = [];
    if (doing) focus.push({ ic: dotIcon(UI.COLORS[doing.color]), title: doing.title, meta: (doing.allDay ? '全天' : UI.D.fmtTime(doing.start) + ' · ' + UI.D.fmtTime(doing.end)), action: () => App.switchView('calendar') });
    todayEvents.filter(e => e !== doing).slice(0, 4).forEach(e => focus.push({ ic: dotIcon(UI.COLORS[e.color]), title: e.title, meta: e.allDay ? '全天' : UI.D.fmtTime(e.start), action: () => App.switchView('calendar') }));
    dueTodos.slice(0, 3).forEach(t => focus.push({ ic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>', bg: 'rgba(255,59,48,0.12)', color: 'var(--danger)', title: t.title, meta: '待办 · ' + UI.D.fmtDate(t.dueDate), action: () => App.switchView('calendar') }));
    nearDl.slice(0, 3).forEach(t => focus.push({ ic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>', bg: 'rgba(255,149,0,0.14)', color: 'var(--warning)', title: t.title, meta: '截止 ' + UI.D.fmtDate(t.deadline), action: () => App.switchView('gantt') }));

    body.appendChild(section('今日重点', focus.length + ' 项', focus, () => App.switchView('calendar')));

    // 每日任务进度
    if (daily.length) {
      const dailyItems = daily.map(t => ({
        ic: t.done ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>',
        bg: t.done ? 'rgba(52,199,89,0.14)' : 'var(--surface-3)',
        color: t.done ? 'var(--success)' : 'var(--text-3)',
        title: t.name + (t.note ? ' · ' + t.note : ''),
        meta: t.est ? `预估 ${t.est} 分钟` : '',
        action: () => App.switchView('dash'),
      }));
      body.appendChild(section('每日任务', `${dailyDone}/${daily.length} 已完成`, dailyItems, () => App.switchView('dash')));
    }

    // 存钱计划进度
    if (savings.length) {
      const sp = savings.slice(0, 4).map(p => {
        const pct = Math.round(p.saved / p.target * 100);
        return { ic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>', bg: 'rgba(0,122,255,0.12)', color: 'var(--accent)', title: p.name, meta: `¥${p.saved} / ¥${p.target} · ${pct}%`, action: () => App.switchView('finance') };
      });
      body.appendChild(section('存钱计划', `${savings.length} 个进行中`, sp, () => App.switchView('finance')));
    }
  }

  function statCard(label, num, bg, color, icon) {
    return UI.el('div', { class: 'today-stat' }, [
      UI.el('div', { class: 'ts-ic', style: { background: bg, color }, html: icon }),
      UI.el('div', { class: 'ts-num', text: String(num) }),
      UI.el('div', { class: 'ts-label', text: label }),
    ]);
  }

  function dotIcon(color) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="6" fill="${color}"/></svg>`;
  }

  function section(title, sub, items, onMore) {
    return UI.el('div', { class: 'today-section' }, [
      UI.el('div', { class: 'ts-head' }, [
        UI.el('h3', { text: title }),
        UI.el('div', { class: 'ts-more', onclick: onMore, text: `${sub} ›` }),
      ]),
      UI.el('div', { class: 'today-focus-list' }, items.map(it => UI.el('div', { class: 'today-focus-item', onclick: it.action }, [
        UI.el('div', { class: 'tf-ic', style: { background: it.bg || 'var(--surface-3)', color: it.color || 'var(--text-3)' }, html: it.ic }),
        UI.el('div', { class: 'tf-info' }, [
          UI.el('div', { class: 'tf-title', text: it.title }),
          it.meta ? UI.el('div', { class: 'tf-meta', text: it.meta }) : null,
        ]),
      ]))),
    ]);
  }

  return { render };
})();
