/* ============================================================
   calendar.js · 模块1：日历 + 待办一体化
   ============================================================ */

const Calendar = (() => {
  const state = {
    mode: 'month',        // day | week | month | year
    current: new Date(),  // 当前焦点日期
    zoom: 2,              // 0=dot 1=bar 2=full（月视图）
  };

  const WEEKDAYS_CN = ['一', '二', '三', '四', '五', '六', '日'];

  function data() { return Store.get(); }

  // 取某日所有事件（含重复展开）
  function eventsOn(date) {
    const iso = UI.D.iso(date);
    const out = [];
    for (const e of data().events) {
      const ed = new Date(e.start);
      if (e.allDay) {
        if (UI.D.iso(e.start) === iso) out.push({ ...e, _kind: 'event' });
      } else if (e.repeat === 'none') {
        if (UI.D.iso(e.start) === iso) out.push({ ...e, _kind: 'event' });
      } else if (e.repeat === 'daily') {
        out.push({ ...e, _kind: 'event' });
      } else if (e.repeat === 'weekly') {
        if (new Date(e.start).getDay() === new Date(date).getDay()) out.push({ ...e, _kind: 'event' });
      }
    }
    // 待办（带截止日期）
    if (data().settings.showTodoOnCal) {
      for (const t of data().todos) {
        if (t.hasDue && t.dueDate === iso) out.push({ ...t, _kind: 'todo' });
      }
    }
    return out.sort((a, b) => {
      if (a.allDay && !b.allDay) return -1;
      if (!a.allDay && b.allDay) return 1;
      return new Date(a.start || a.dueDate) - new Date(b.start || b.dueDate);
    });
  }

  // ---------- 月视图 ----------
  function renderMonth() {
    const wrap = document.getElementById('calWrap');
    const settings = data().settings;
    state.zoom = settings.calZoom ?? 2;
    const start = UI.D.startOfMonth(state.current);
    const end = UI.D.endOfMonth(state.current);
    const gridStart = UI.D.startOfWeek(start);
    const todayIso = UI.D.iso(new Date());

    // 生成 42 格（6 周）
    const cells = [];
    let d = new Date(gridStart);
    for (let i = 0; i < 42; i++) {
      cells.push(new Date(d));
      d = UI.D.addDays(d, 1);
    }

    const zoomClass = state.zoom === 0 ? 'zoom-dot' : state.zoom === 1 ? 'zoom-bar' : 'zoom-full';

    let html = `<div class="month-grid">
      <div class="weekdays">${['一','二','三','四','五','六','日'].map((w, i) => `<div class="wd${i >= 5 ? ' weekend' : ''}">周${w}</div>`).join('')}</div>
      <div class="month-cells">`;
    for (const c of cells) {
      const iso = UI.D.iso(c);
      const other = c.getMonth() !== state.current.getMonth();
      const isToday = iso === todayIso;
      const evs = eventsOn(c);
      let evHtml = '';
      if (state.zoom === 0) {
        evHtml = evs.slice(0, 6).map(e => e._kind === 'todo'
          ? `<span class="dot-ev" style="border:1.5px dashed ${UI.COLORS[e.color]};background:transparent;width:6px;height:6px;border-radius:50%"></span>`
          : `<span class="dot-ev" style="background:${UI.COLORS[e.color]}"></span>`).join('');
      } else {
        const max = state.zoom === 1 ? 3 : 3;
        evHtml = evs.slice(0, max).map(e => {
          if (e._kind === 'todo') {
            return `<div class="ev-bar todo ${e.done ? 'done' : ''}" data-id="${e.id}" data-kind="todo">
              ${state.zoom === 2 ? `<span class="chk"></span>` : ''}<span class="t">${e.title}</span></div>`;
          }
          const time = state.zoom === 2 && !e.allDay ? `<span class="time">${UI.D.fmtTime(e.start)}</span>` : '';
          return `<div class="ev-bar" style="background:${UI.COLORS[e.color]}" data-id="${e.id}" data-kind="event">${time}<span class="t">${e.title}</span></div>`;
        }).join('');
        if (evs.length > max) evHtml += `<div class="more">+${evs.length - max}</div>`;
      }
      html += `<div class="mcell ${other ? 'other-month' : ''} ${isToday ? 'today' : ''} ${zoomClass}" data-date="${iso}">
        <div class="date-num">${c.getDate()}</div>
        <div class="events">${evHtml}</div>
      </div>`;
    }
    html += `</div></div>`;
    wrap.innerHTML = html;

    // 绑定点击
    wrap.querySelectorAll('.mcell').forEach(cell => {
      cell.addEventListener('click', (e) => {
        const bar = e.target.closest('.ev-bar');
        if (bar) {
          e.stopPropagation();
          if (bar.dataset.kind === 'todo') toggleTodo(bar.dataset.id);
          else openEventDetail(bar.dataset.id);
        } else {
          // 点击空白格 → 切到日视图或新建
          if (state.zoom >= 1) {
            state.current = new Date(cell.dataset.date);
            state.mode = 'day';
            render();
          }
        }
      });
      // 拖拽放置（待办/事件拖到其他日期）
      cell.addEventListener('dragover', (e) => { e.preventDefault(); cell.classList.add('drag-over'); });
      cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));
      cell.addEventListener('drop', (e) => {
        e.preventDefault();
        cell.classList.remove('drag-over');
        const id = e.dataTransfer.getData('id');
        const kind = e.dataTransfer.getData('kind');
        const newDate = cell.dataset.date;
        if (kind === 'event') {
          const ev = data().events.find(x => x.id === id);
          if (ev) {
            const oldStart = new Date(ev.start);
            const oldEnd = new Date(ev.end);
            const dur = oldEnd - oldStart;
            const ns = new Date(newDate); ns.setHours(oldStart.getHours(), oldStart.getMinutes());
            const ne = new Date(ns.getTime() + dur);
            Store.update('events', id, { start: ns.toISOString(), end: ne.toISOString() });
            render(); UI.toast('已移动事件');
          }
        } else if (kind === 'todo') {
          Store.update('todos', id, { dueDate: newDate });
          render(); UI.toast('已移动待办');
        }
      });
    });
    // 让事件条可拖拽
    wrap.querySelectorAll('.ev-bar').forEach(bar => {
      bar.setAttribute('draggable', 'true');
      bar.addEventListener('dragstart', (e) => {
        e.stopPropagation();
        e.dataTransfer.setData('id', bar.dataset.id);
        e.dataTransfer.setData('kind', bar.dataset.kind);
        bar.classList.add('dragging');
      });
      bar.addEventListener('dragend', () => bar.classList.remove('dragging'));
    });
  }

  // ---------- 周视图 ----------
  function renderWeek() {
    const wrap = document.getElementById('calWrap');
    const start = UI.D.startOfWeek(state.current);
    const todayIso = UI.D.iso(new Date());
    const days = Array.from({ length: 7 }, (_, i) => UI.D.addDays(start, i));

    let html = `<div class="week-grid"><div class="corner"></div>`;
    for (const d of days) {
      const isToday = UI.D.iso(d) === todayIso;
      html += `<div class="dhead ${isToday ? 'today' : ''}"><div class="wkd">周${WEEKDAYS_CN[(d.getDay()+6)%7]}</div><div class="dn">${d.getDate()}</div></div>`;
    }
    html += `</div>`;
    // 时间轴
    const wrap2 = document.createElement('div');
    wrap2.style.display = 'contents';
    html += `<div class="time-col">`;
    for (let h = 0; h < 24; h++) html += `<div class="slot">${String(h).padStart(2,'0')}:00</div>`;
    html += `</div>`;
    for (const d of days) {
      const isToday = UI.D.iso(d) === todayIso;
      html += `<div class="day-col ${isToday ? 'today' : ''}" data-date="${UI.D.iso(d)}">`;
      for (let h = 0; h < 24; h++) html += `<div class="slot"></div>`;
      // 事件块
      const evs = eventsOn(d).filter(e => e._kind === 'event' && !e.allDay);
      for (const e of evs) {
        const s = new Date(e.start); const en = new Date(e.end);
        const top = s.getHours() * 48 + s.getMinutes() * 0.8;
        const height = Math.max(20, (en - s) / 60000 * 0.8);
        html += `<div class="ev-block" style="background:${UI.COLORS[e.color]};top:${top}px;height:${height}px" data-id="${e.id}" data-kind="event" draggable="true"><div style="font-weight:600">${e.title}</div><div style="font-size:9px;opacity:.85">${UI.D.fmtTime(s)}-${UI.D.fmtTime(en)}</div></div>`;
      }
      // 全天事件 & 待办
      const allDay = eventsOn(d).filter(e => e._kind === 'event' && e.allDay);
      const todos = eventsOn(d).filter(e => e._kind === 'todo');
      if (allDay.length || todos.length) {
        html += `<div style="position:absolute;top:2px;left:3px;right:3px;z-index:3;display:flex;flex-direction:column;gap:2px">`;
        allDay.forEach(e => html += `<div class="ev-block all-day" style="position:static;border-left-color:${UI.COLORS[e.color]};height:auto;padding:2px 6px;font-size:9px" data-id="${e.id}" data-kind="event">${e.title}</div>`);
        todos.forEach(t => html += `<div class="ev-block todo" style="position:static;height:auto;padding:2px 6px;font-size:9px" data-id="${t.id}" data-kind="todo">${t.done ? '✓' : '○'} ${t.title}</div>`);
        html += `</div>`;
      }
      html += `</div>`;
    }
    html += `</div>`;
    wrap.innerHTML = html;

    // 绑定
    wrap.querySelectorAll('.ev-block[data-kind="event"]').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); openEventDetail(b.dataset.id); };
      b.draggable = true;
      b.ondragstart = (e) => { e.dataTransfer.setData('id', b.dataset.id); e.dataTransfer.setData('kind', 'event'); };
    });
    wrap.querySelectorAll('.ev-block[data-kind="todo"]').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); toggleTodo(b.dataset.id); };
    });
    wrap.querySelectorAll('.day-col').forEach(col => {
      col.onclick = (e) => {
        if (e.target.classList.contains('slot')) {
          const rect = e.target.getBoundingClientRect();
          const colRect = col.getBoundingClientRect();
          const y = e.clientY - colRect.top;
          const hour = Math.floor(y / 48);
          openNewAt(col.dataset.date, hour);
        }
      };
    });
  }

  // ---------- 日视图 ----------
  function renderDay() {
    const wrap = document.getElementById('calWrap');
    const d = state.current;
    const todayIso = UI.D.iso(new Date());
    const isToday = UI.D.iso(d) === todayIso;
    const evs = eventsOn(d);

    let html = `<div class="day-grid"><div class="corner"></div>
      <div class="dhead"><div style="font-size:var(--fs-md);font-weight:600">周${WEEKDAYS_CN[(d.getDay()+6)%7]} · ${d.getMonth()+1}月${d.getDate()}日</div></div>
      <div class="time-col">`;
    for (let h = 0; h < 24; h++) html += `<div class="slot">${String(h).padStart(2,'0')}:00</div>`;
    html += `</div><div class="day-col ${isToday ? 'today' : ''}" data-date="${UI.D.iso(d)}">`;
    for (let h = 0; h < 24; h++) html += `<div class="slot"></div>`;
    for (const e of evs.filter(x => x._kind === 'event' && !x.allDay)) {
      const s = new Date(e.start); const en = new Date(e.end);
      const top = s.getHours() * 56 + s.getMinutes() * 0.93;
      const height = Math.max(28, (en - s) / 60000 * 0.93);
      html += `<div class="ev-block" style="background:${UI.COLORS[e.color]};top:${top}px;height:${height}px" data-id="${e.id}" data-kind="event" draggable="true"><div class="title">${e.title}</div><div class="time">${UI.D.fmtTime(s)} - ${UI.D.fmtTime(en)}</div></div>`;
    }
    html += `</div></div>`;
    wrap.innerHTML = html;

    wrap.querySelectorAll('.ev-block[data-kind="event"]').forEach(b => {
      b.onclick = () => openEventDetail(b.dataset.id);
    });
    wrap.querySelector('.day-col').onclick = (e) => {
      if (e.target.classList.contains('slot')) {
        const col = wrap.querySelector('.day-col');
        const y = e.clientY - col.getBoundingClientRect().top;
        const hour = Math.floor(y / 56);
        openNewAt(UI.D.iso(d), hour);
      }
    };

    // 底部展示当日待办
    const todos = evs.filter(x => x._kind === 'todo');
    if (todos.length) {
      const foot = UI.el('div', { class: 'list-group', style: 'margin-top:16px' }, todos.map(t => todoRow(t)));
      wrap.parentElement.appendChild(foot);
    }
  }

  // ---------- 年视图 ----------
  function renderYear() {
    const wrap = document.getElementById('calWrap');
    const y = state.current.getFullYear();
    const todayIso = UI.D.iso(new Date());
    const eventDates = new Set();
    data().events.forEach(e => eventDates.add(UI.D.iso(e.start)));
    data().todos.forEach(t => { if (t.hasDue) eventDates.add(t.dueDate); });

    let html = `<div class="year-grid">`;
    for (let m = 0; m < 12; m++) {
      const first = new Date(y, m, 1);
      const last = new Date(y, m + 1, 0);
      const startPad = (first.getDay() + 6) % 7;
      html += `<div class="year-month" data-month="${m}"><div class="ym-head">${m+1}月</div><div class="ym-grid">`;
      for (let i = 0; i < startPad; i++) html += `<div class="ym-cell other"></div>`;
      for (let day = 1; day <= last.getDate(); day++) {
        const iso = `${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
        html += `<div class="ym-cell ${iso === todayIso ? 'today' : ''} ${eventDates.has(iso) ? 'has-ev' : ''}">${day}</div>`;
      }
      html += `</div></div>`;
    }
    html += `</div>`;
    wrap.innerHTML = html;

    wrap.querySelectorAll('.year-month').forEach(mm => {
      mm.onclick = () => {
        state.current = new Date(y, parseInt(mm.dataset.month), 1);
        state.mode = 'month';
        render();
      };
    });
  }

  // ---------- 待办行 ----------
  function todoRow(t) {
    return UI.el('div', { class: `list-row ${t.done ? '' : ''}` }, [
      UI.el('div', { class: `check ${t.done ? 'checked' : ''}`, onclick: () => toggleTodo(t.id) }),
      UI.el('div', { class: 'label' }, [
        UI.el('div', { style: t.done ? 'text-decoration:line-through;opacity:.5' : '', text: t.title }),
        t.note ? UI.el('div', { class: 'dim', style: 'font-size:11px', text: t.note }) : null,
      ]),
      t.hasDue ? UI.el('span', { class: 'pill', text: UI.D.fmtDate(t.dueDate) }) : null,
      UI.el('span', { class: 'dot', style: { background: UI.COLORS[t.color] } }),
    ]);
  }

  // ---------- 切换待办完成 ----------
  function toggleTodo(id) {
    const t = data().todos.find(x => x.id === id);
    if (!t) return;
    Store.update('todos', id, { done: !t.done });
    render();
    App.updateDueBadge();
    UI.toast(t.done ? '已取消完成' : '已完成 ✓');
  }

  // ---------- 事件详情 ----------
  function openEventDetail(id) {
    const e = data().events.find(x => x.id === id);
    if (!e) return;
    const s = new Date(e.start), en = new Date(e.end);
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      UI.el('div', { class: 'flex gap-3 center' }, [
        UI.el('span', { class: 'dot', style: { width: '14px', height: '14px', background: UI.COLORS[e.color] } }),
        UI.el('h2', { style: 'font-size:20px;font-weight:600', text: e.title }),
      ]),
      UI.el('div', { class: 'list-group' }, [
        row('时间', e.allDay ? `全天 · ${UI.D.fmtDateFull(s)}` : `${UI.D.fmtDateFull(s)} ${UI.D.fmtTime(s)} - ${UI.D.fmtTime(en)}`),
        row('重复', { none: '不重复', daily: '每天', weekly: '每周' }[e.repeat] || '不重复'),
        row('提醒', e.reminder ? `提前 ${e.reminder} 分钟` : '无'),
      ]),
      e.note ? UI.el('div', { class: 'card', style: 'padding:14px' }, [UI.el('div', { class: 'muted', style: 'font-size:11px;margin-bottom:4px', text: '备注' }), UI.el('div', { text: e.note })]) : null,
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: () => { openEventEditor(id); }, html: UI.icons.edit + '编辑' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-danger', onclick: () => { Store.remove('events', id); UI.closeDrawer(); render(); UI.toast('已删除事件'); }, text: '删除' }),
    ]);
    UI.openDrawer({ title: '日历事件', body, foot });
  }

  function openTodoDetail(id) {
    const t = data().todos.find(x => x.id === id);
    if (!t) return;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      UI.el('div', { class: 'flex gap-3 center' }, [
        UI.el('div', { class: `check ${t.done ? 'checked' : ''}`, onclick: () => { toggleTodo(id); openTodoDetail(id); } }),
        UI.el('h2', { style: `font-size:20px;font-weight:600;${t.done ? 'text-decoration:line-through;opacity:.5' : ''}`, text: t.title }),
      ]),
      UI.el('div', { class: 'list-group' }, [
        row('截止', t.hasDue ? UI.D.fmtDateFull(t.dueDate) : '无截止日期'),
        row('状态', t.done ? '已完成' : '未完成'),
        row('标签', ''),
      ]),
      t.note ? UI.el('div', { class: 'card', style: 'padding:14px' }, [UI.el('div', { class: 'muted', style: 'font-size:11px;margin-bottom:4px', text: '备注' }), UI.el('div', { text: t.note })]) : null,
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: () => openTodoEditor(id), html: UI.icons.edit + '编辑' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-danger', onclick: () => { Store.remove('todos', id); UI.closeDrawer(); render(); App.updateDueBadge(); UI.toast('已删除待办'); }, text: '删除' }),
    ]);
    UI.openDrawer({ title: '提醒事项', body, foot });
  }

  function row(label, value) {
    return UI.el('div', { class: 'list-row' }, [
      UI.el('div', { class: 'muted', style: 'width:64px;font-size:13px', text: label }),
      UI.el('div', { class: 'value', style: 'color:var(--text)', text: String(value) }),
    ]);
  }

  // ---------- 新建（点击空白时间） ----------
  function openNewAt(date, hour) {
    openNewDialog(date, hour);
  }

  // ---------- 新建弹窗：先选类型 ----------
  function openNewDialog(date, hour) {
    const body = UI.el('div', { class: 'type-pick' }, [
      typeCard('event', UI.icons.calendar, 'var(--accent)', '日历事件', '时间段 / 全天 / 重复 / 提醒'),
      typeCard('todo', UI.icons.todo, 'var(--success)', '提醒事项', '待办清单，可带截止日期'),
    ]);
    let picked = null;
    body.querySelectorAll('.type-card').forEach(c => c.onclick = () => {
      body.querySelectorAll('.type-card').forEach(x => x.classList.remove('active'));
      c.classList.add('active');
      picked = c.dataset.type;
    });
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '下一步', onclick: () => {
        if (!picked) { UI.toast('请选择类型'); return; }
        UI.closeModal();
        if (picked === 'event') openEventEditor(null, date, hour);
        else openTodoEditor(null, date);
      } }),
    ]);
    UI.modal({ title: '新建 · 选择类型', body, foot });
  }

  function typeCard(type, icon, color, t, d) {
    const card = UI.el('button', { class: 'type-card', dataset: { type } }, []);
    card.innerHTML = `<div class="ic" style="background:${color}22;color:${color}">${icon}</div><div class="t">${t}</div><div class="d">${d}</div>`;
    return card;
  }

  // ---------- 事件编辑器 ----------
  function openEventEditor(id, date, hour) {
    const e = id ? data().events.find(x => x.id === id) : null;
    const d = date || (e ? UI.D.iso(e.start) : UI.D.iso(new Date()));
    const h = hour ?? (e ? new Date(e.start).getHours() : 10);
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('标题', UI.el('input', { class: 'input', id: 'evTitle', value: e?.title || '', placeholder: '事件名称' })),
      field('颜色', colorSwatches(e?.color || 'blue', 'evColor')),
      UI.el('div', { class: 'flex gap-3' }, [
        field('开始', UI.el('input', { class: 'input', type: 'datetime-local', id: 'evStart', value: localDT(`${d}T${String(h).padStart(2,'0')}:00`) })),
        field('结束', UI.el('input', { class: 'input', type: 'datetime-local', id: 'evEnd', value: localDT(`${d}T${String(h+1).padStart(2,'0')}:00`) })),
      ]),
      UI.el('label', { class: 'flex gap-2 center', style: 'font-size:13px' }, [
        UI.el('input', { type: 'checkbox', id: 'evAllDay', checked: e?.allDay || false, style: 'accent-color:var(--accent)' }),
        UI.el('span', { text: '全天事件' }),
      ]),
      UI.el('div', { class: 'flex gap-3' }, [
        field('重复', select('evRepeat', [['none','不重复'],['daily','每天'],['weekly','每周']], e?.repeat || 'none')),
        field('提醒', select('evReminder', [['0','无'],['5','5分钟'],['10','10分钟'],['15','15分钟'],['30','30分钟'],['60','1小时'],['540','前一天']], String(e?.reminder ?? 15))),
      ]),
      field('备注', UI.el('textarea', { class: 'textarea', id: 'evNote', html: escapeHtml(e?.note || '') })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const title = document.getElementById('evTitle').value.trim();
        if (!title) { UI.toast('请输入标题'); return; }
        const allDay = document.getElementById('evAllDay').checked;
        const patch = {
          title,
          color: document.querySelector('#evColor .swatch.active')?.dataset.color || 'blue',
          start: new Date(document.getElementById('evStart').value).toISOString(),
          end: new Date(document.getElementById('evEnd').value).toISOString(),
          allDay,
          repeat: document.getElementById('evRepeat').value,
          reminder: parseInt(document.getElementById('evReminder').value),
          note: document.getElementById('evNote').value,
        };
        if (allDay) { patch.start = patch.start.slice(0,10)+'T00:00'; patch.end = patch.end.slice(0,10)+'T23:59'; }
        if (id) Store.update('events', id, patch);
        else Store.add('events', { id: Store.uid('e'), ...patch });
        UI.closeModal(); render(); UI.toast('已保存事件');
      } }),
    ]);
    UI.modal({ title: id ? '编辑事件' : '新建事件', body, foot });
  }

  // ---------- 待办编辑器 ----------
  function openTodoEditor(id, date) {
    const t = id ? data().todos.find(x => x.id === id) : null;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('标题', UI.el('input', { class: 'input', id: 'tdTitle', value: t?.title || '', placeholder: '待办内容' })),
      field('颜色', colorSwatches(t?.color || 'gray', 'tdColor')),
      UI.el('label', { class: 'flex gap-2 center', style: 'font-size:13px' }, [
        UI.el('input', { type: 'checkbox', id: 'tdHasDue', checked: t?.hasDue ?? true, style: 'accent-color:var(--accent)', onchange: (e) => { document.getElementById('tdDueWrap').style.display = e.target.checked ? '' : 'none'; } }),
        UI.el('span', { text: '设置截止日期（否则仅显示在侧边列表）' }),
      ]),
      UI.el('div', { id: 'tdDueWrap', style: (t?.hasDue ?? true) ? '' : 'display:none' }, [
        field('截止日期', UI.el('input', { class: 'input', type: 'date', id: 'tdDue', value: t?.dueDate || date || UI.D.iso(new Date()) })),
      ]),
      field('备注', UI.el('textarea', { class: 'textarea', id: 'tdNote', html: escapeHtml(t?.note || '') })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const title = document.getElementById('tdTitle').value.trim();
        if (!title) { UI.toast('请输入标题'); return; }
        const hasDue = document.getElementById('tdHasDue').checked;
        const patch = {
          title,
          color: document.querySelector('#tdColor .swatch.active')?.dataset.color || 'gray',
          hasDue,
          dueDate: hasDue ? document.getElementById('tdDue').value : null,
          note: document.getElementById('tdNote').value,
          done: t?.done || false,
        };
        if (id) Store.update('todos', id, patch);
        else Store.add('todos', { id: Store.uid('t'), ...patch });
        UI.closeModal(); render(); App.updateDueBadge(); UI.toast('已保存待办');
      } }),
    ]);
    UI.modal({ title: id ? '编辑待办' : '新建待办', body, foot });
  }

  // ---------- 工具 ----------
  function field(label, input) {
    return UI.el('div', { class: 'field' }, [UI.el('label', { text: label }), input]);
  }
  function select(id, opts, val) {
    const s = UI.el('select', { class: 'select', id });
    for (const [v, t] of opts) s.appendChild(UI.el('option', { value: v, text: t, ...(v === val ? { selected: '' } : {}) }));
    return s;
  }
  function colorSwatches(active, id) {
    const wrap = UI.el('div', { class: 'color-swatches', id });
    for (const [name, hex] of Object.entries(UI.COLORS)) {
      const s = UI.el('div', { class: `swatch ${name === active ? 'active' : ''}`, dataset: { color: name }, style: { background: hex } });
      s.onclick = () => { wrap.querySelectorAll('.swatch').forEach(x => x.classList.remove('active')); s.classList.add('active'); };
      wrap.appendChild(s);
    }
    return wrap;
  }
  function localDT(s) { return s.slice(0, 16); }
  function escapeHtml(s) { return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  // ---------- 渲染入口 ----------
  function render() {
    const label = document.getElementById('calLabel');
    const sub = document.getElementById('calSubText');
    const zoomWrap = document.getElementById('zoomWrap');
    document.querySelectorAll('#calMode .seg').forEach(s => s.classList.toggle('active', s.dataset.mode === state.mode));
    zoomWrap.classList.toggle('hidden', state.mode !== 'month');
    document.getElementById('showTodoToggle').checked = data().settings.showTodoOnCal;

    if (state.mode === 'month') { label.textContent = UI.D.monthLabel(state.current); sub.textContent = '月视图 · 滚轮或滑块缩放'; renderMonth(); }
    else if (state.mode === 'week') { label.textContent = UI.D.fmtDate(UI.D.startOfWeek(state.current)) + ' - ' + UI.D.fmtDate(UI.D.addDays(UI.D.startOfWeek(state.current), 6)); sub.textContent = '周视图'; renderWeek(); }
    else if (state.mode === 'day') { label.textContent = UI.D.fmtDateFull(state.current); sub.textContent = '日视图'; renderDay(); }
    else if (state.mode === 'year') { label.textContent = state.current.getFullYear() + '年'; sub.textContent = '年视图 · 点击月份进入'; renderYear(); }
  }

  function init() {
    document.getElementById('calMode').addEventListener('click', (e) => {
      const seg = e.target.closest('.seg'); if (!seg) return;
      state.mode = seg.dataset.mode; render();
    });
    document.getElementById('calPrev').onclick = () => { nav(-1); };
    document.getElementById('calNext').onclick = () => { nav(1); };
    document.getElementById('calToday').onclick = () => { state.current = new Date(); render(); };
    document.getElementById('calZoom').oninput = (e) => { Store.update('settings', '__self__', {}); data().settings.calZoom = parseInt(e.target.value); Store.save(); state.zoom = parseInt(e.target.value); renderMonth(); };
    document.getElementById('showTodoToggle').onchange = (e) => { data().settings.showTodoOnCal = e.target.checked; Store.save(); render(); };

    // 滚轮缩放
    document.getElementById('calWrap').addEventListener('wheel', (e) => {
      if (state.mode !== 'month') return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        state.zoom = Math.max(0, Math.min(2, state.zoom + (e.deltaY < 0 ? 1 : -1)));
        document.getElementById('calZoom').value = state.zoom;
        data().settings.calZoom = state.zoom; Store.save();
        renderMonth();
      }
    }, { passive: false });
  }

  function nav(dir) {
    if (state.mode === 'month') state.current = UI.D.addMonths(state.current, dir);
    else if (state.mode === 'week') state.current = UI.D.addDays(state.current, dir * 7);
    else if (state.mode === 'day') state.current = UI.D.addDays(state.current, dir);
    else if (state.mode === 'year') state.current = UI.D.addYears(state.current, dir);
    render();
  }

  return { init, render, state, openNewDialog, openEventEditor, openTodoEditor, openTodoDetail, toggleTodo, eventsOn };
})();
