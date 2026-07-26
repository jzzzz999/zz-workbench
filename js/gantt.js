/* ============================================================
   gantt.js · 模块2：项目时间轴（甘特图 + 项目卡片）
   ============================================================ */

const Gantt = (() => {
  const state = {
    rangeStart: null,
    days: 42,
    view: 'timeline', // timeline | cards
  };

  // 低饱和 iOS 风格项目配色
  const PROJ_COLORS = ['#ff6b6b', '#ff9f43', '#feca57', '#1dd1a1', '#54d3c0', '#54a0ff', '#5f7bff', '#a55eea', '#ff7fb6'];

  function data() { return Store.get(); }

  function init() {
    state.rangeStart = UI.D.addDays(new Date(), -7);
    document.getElementById('ganttPrev').onclick = () => { state.rangeStart = UI.D.addDays(state.rangeStart, -14); if (state.view === 'timeline') renderTimeline(); };
    document.getElementById('ganttNext').onclick = () => { state.rangeStart = UI.D.addDays(state.rangeStart, 14); if (state.view === 'timeline') renderTimeline(); };
    document.getElementById('ganttToday').onclick = () => { state.rangeStart = UI.D.addDays(new Date(), -7); if (state.view === 'timeline') renderTimeline(); };
    document.getElementById('dlThreshold').onchange = (e) => { data().settings.dlThreshold = parseInt(e.target.value); Store.save(); render(); };
    document.getElementById('newProjectBtn').onclick = () => openProjectEditor(null);
    // 视图切换
    const seg = document.getElementById('ganttViewSeg');
    if (seg) seg.addEventListener('click', (e) => {
      const s = e.target.closest('.seg'); if (!s) return;
      state.view = s.dataset.v;
      seg.querySelectorAll('.seg').forEach(x => x.classList.toggle('active', x === s));
      render();
    });
  }

  function render() {
    const body = document.getElementById('ganttBody');
    const cards = document.getElementById('ganttWrap');
    const tlTools = document.getElementById('ganttTlTools');
    if (state.view === 'timeline') {
      if (body) body.classList.remove('hidden');
      if (cards) cards.classList.add('hidden');
      if (tlTools) tlTools.classList.remove('hidden');
      renderTimeline();
    } else {
      if (body) body.classList.add('hidden');
      if (cards) cards.classList.remove('hidden');
      if (tlTools) tlTools.classList.add('hidden');
      renderCards();
    }
  }

  // ---------- 时间轴（甘特）视图 ----------
  function renderTimeline() {
    const threshold = data().settings.dlThreshold || 3;
    const start = state.rangeStart;
    const days = state.days;
    const end = UI.D.addDays(start, days - 1);
    document.getElementById('ganttRange').textContent = `${UI.D.fmtDate(start)} — ${UI.D.fmtDate(end)}`;

    const todayIso = UI.D.iso(new Date());
    const dayWidth = 46;
    const totalWidth = days * dayWidth;

    const l1s = data().projects.filter(p => p.level === 1);

    let rulerHtml = `<div class="gantt-ruler" style="width:${totalWidth}px">`;
    for (let i = 0; i < days; i++) {
      const d = UI.D.addDays(start, i);
      const isToday = UI.D.iso(d) === todayIso;
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
      rulerHtml += `<div class="day-col ${isToday ? 'today' : ''} ${isWeekend ? 'weekend' : ''}"><div class="wkd">${UI.D.weekdayShort(d)}</div><div class="dn">${d.getDate()}</div></div>`;
    }
    rulerHtml += `</div>`;

    const left = document.getElementById('ganttLeft');
    left.innerHTML = '';
    let trackHtml = `<div style="position:relative;width:${totalWidth}px">`;
    const todayOffset = UI.D.diffDays(start, new Date());
    let colorIdx = 0;

    l1s.forEach(p => {
      const color = PROJ_COLORS[colorIdx++ % PROJ_COLORS.length];
      const subs = data().projects.filter(x => x.parentId === p.id);
      // 左：一级
      left.appendChild(rowEl(p, true, color));
      // 右：一级车道（空）
      trackHtml += `<div class="gantt-lane l1">`;
      for (let i = 0; i < days; i++) { const d = UI.D.addDays(start, i); const w = d.getDay()===0||d.getDay()===6; trackHtml += `<div class="grid-line ${w?'weekend':''}" style="left:${i*dayWidth}px;width:${dayWidth}px"></div>`; }
      trackHtml += `</div>`;
      if (p.expanded) {
        subs.forEach(s => {
          left.appendChild(rowEl(s, false, color));
          trackHtml += `<div class="gantt-lane">`;
          for (let i = 0; i < days; i++) { const d = UI.D.addDays(start, i); const w = d.getDay()===0||d.getDay()===6; trackHtml += `<div class="grid-line ${w?'weekend':''}" style="left:${i*dayWidth}px;width:${dayWidth}px"></div>`; }
          const tasks = data().ganttTasks.filter(t => t.projectId === s.id);
          for (const t of tasks) {
            const tStart = UI.D.diffDays(start, UI.D.dt(t.start));
            const tEnd = UI.D.diffDays(start, UI.D.dt(t.end));
            const left0 = Math.max(0, tStart) * dayWidth;
            const width = Math.max(dayWidth - 4, (Math.min(days - 1, tEnd) - Math.max(0, tStart) + 1) * dayWidth - 4);
            const dl = UI.D.dt(t.deadline);
            const isOverdue = t.status !== 'done' && UI.D.diffDays(new Date(), dl) < 0;
            const isNear = !isOverdue && t.status !== 'done' && (() => { const dd = UI.D.diffDays(new Date(), dl); return dd >= 0 && dd <= threshold; })();
            const sc = isOverdue ? 'overdue' : `s-${t.status}`;
            const dlFlag = isNear ? `<span class="dl-flag"></span>` : '';
            const bg = isOverdue ? 'var(--danger)' : t.status === 'done' ? 'var(--success)' : t.status === 'progress' ? 'var(--accent)' : '#8e9198';
            trackHtml += `<div class="gantt-bar ${sc}" style="left:${left0}px;width:${width}px;background:${bg};color:#fff" data-id="${t.id}" title="${t.title}${t.note ? ' · ' + t.note : ''}">${dlFlag}${t.title}</div>`;
          }
          trackHtml += `</div>`;
        });
      }
    });

    if (todayOffset >= 0 && todayOffset < days) {
      trackHtml += `<div class="today-line" style="left:${todayOffset * dayWidth + dayWidth/2}px"></div>`;
    }
    trackHtml += `</div>`;

    const right = document.getElementById('ganttRight');
    right.innerHTML = rulerHtml + trackHtml;
    right.scrollLeft = Math.max(0, (todayOffset - 3) * dayWidth);

    right.querySelectorAll('.gantt-bar').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); openTaskEditor(b.dataset.id); };
    });
  }

  function rowEl(p, isL1, color) {
    const row = UI.el('div', { class: `gantt-row ${isL1 ? 'l1' : 'l2'} ${p.expanded ? '' : 'collapsed'}`, dataset: { id: p.id } });
    if (isL1) {
      const dot = UI.el('span', { class: 'dot', style: { width: '10px', height: '10px', background: color, flexShrink: '0' } });
      row.appendChild(dot);
      row.appendChild(UI.el('svg', { class: 'caret', viewBox: '0 0 24 24', html: '<path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5"/>' }));
    } else row.appendChild(UI.el('div', { style: 'width:22px;flex-shrink:0' }));
    row.appendChild(UI.el('div', { class: 'row-label', text: p.name }));
    if (isL1) {
      const addBtn = UI.el('button', { class: 'add-sub', title: '新建子项目', html: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>' });
      addBtn.onclick = (e) => { e.stopPropagation(); openProjectEditor(null, p.id); };
      row.appendChild(addBtn);
    }
    row.onclick = () => {
      if (isL1) { p.expanded = !p.expanded; Store.save(); render(); }
      else openProjectDetail(p.id);
    };
    return row;
  }

  // ---------- 项目卡片视图 ----------
  function renderCards() {
    const wrap = document.getElementById('ganttWrap');
    const threshold = data().settings.dlThreshold || 3;
    const l1s = data().projects.filter(p => p.level === 1);
    const today = new Date();

    const grid = UI.el('div', { class: 'proj-grid' });
    l1s.forEach((p, idx) => {
      const color = PROJ_COLORS[idx % PROJ_COLORS.length];
      const subs = data().projects.filter(x => x.parentId === p.id);
      let allTasks = [];
      subs.forEach(s => { allTasks = allTasks.concat(data().ganttTasks.filter(t => t.projectId === s.id)); });
      const done = allTasks.filter(t => t.status === 'done').length;
      const progress = allTasks.filter(t => t.status === 'progress').length;
      const notStart = allTasks.filter(t => t.status === 'not-started').length;
      const overdue = allTasks.filter(t => t.status !== 'done' && UI.D.diffDays(today, UI.D.dt(t.deadline)) < 0).length;
      const near = allTasks.filter(t => { if (t.status === 'done') return false; const dd = UI.D.diffDays(today, UI.D.dt(t.deadline)); return dd >= 0 && dd <= threshold; }).length;
      const pct = allTasks.length ? Math.round(done / allTasks.length * 100) : 0;

      const card = UI.el('div', { class: `proj-card ${p.expanded ? '' : 'collapsed'}` }, [
        UI.el('div', { class: 'pc-accent', style: { background: color } }),
        UI.el('div', { class: 'pc-head' }, [
          UI.el('div', { class: 'pc-icon', style: { background: color }, html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h10M3 12h16M3 18h7"/></svg>' }),
          UI.el('div', { class: 'pc-title', text: p.name }),
          UI.el('div', { class: 'pc-caret', html: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg>', onclick: (e) => { e.stopPropagation(); p.expanded = !p.expanded; Store.save(); render(); } }),
        ]),
        UI.el('div', { class: 'pc-stats' }, [
          allTasks.length ? UI.el('span', { class: 'pc-stat', text: `共 ${allTasks.length}` }) : null,
          progress ? UI.el('span', { class: 'pc-stat s-progress', text: `进行中 ${progress}` }) : null,
          notStart ? UI.el('span', { class: 'pc-stat', text: `未开始 ${notStart}` }) : null,
          done ? UI.el('span', { class: 'pc-stat s-done', text: `已完成 ${done}` }) : null,
          near ? UI.el('span', { class: 'pc-stat s-near', text: `临近 ${near}` }) : null,
          overdue ? UI.el('span', { class: 'pc-stat s-over', text: `逾期 ${overdue}` }) : null,
        ].filter(Boolean)),
        UI.el('div', { class: 'pc-progress' }, [UI.el('div', { class: 'fill', style: { width: pct + '%', background: color } })]),
        UI.el('div', { style: 'font-size:var(--fs-xs);color:var(--text-3)', text: `完成度 ${pct}%` }),
        p.expanded && subs.length ? UI.el('div', { class: 'pc-sublist' }, subs.flatMap(s => {
          const stasks = data().ganttTasks.filter(t => t.projectId === s.id);
          if (!stasks.length) return [UI.el('div', { class: 'pc-sub', onclick: () => openProjectDetail(s.id) }, [UI.el('span', { class: 'ps-dot', style: { background: color } }), UI.el('div', { class: 'ps-info' }, [UI.el('div', { class: 'ps-title', text: s.name }), UI.el('div', { class: 'ps-meta', text: '暂无任务' })])])];
          return stasks.map(t => {
            const dl = UI.D.dt(t.deadline);
            const isOver = t.status !== 'done' && UI.D.diffDays(today, dl) < 0;
            const isNear = !isOver && t.status !== 'done' && (() => { const dd = UI.D.diffDays(today, dl); return dd >= 0 && dd <= threshold; })();
            const sc = t.status === 'done' ? 'var(--success)' : t.status === 'progress' ? 'var(--accent)' : '#b8bcc4';
            return UI.el('div', { class: 'pc-sub', onclick: () => openTaskEditor(t.id) }, [
              UI.el('span', { class: 'ps-dot', style: { background: isOver ? 'var(--danger)' : sc } }),
              UI.el('div', { class: 'ps-info' }, [
                UI.el('div', { class: 'ps-title', text: t.title }),
                UI.el('div', { class: 'ps-meta', text: `${UI.D.fmtDate(t.start)} — ${UI.D.fmtDate(t.end)}${t.note ? ' · ' + t.note : ''}` }),
              ]),
              isNear ? UI.el('span', { class: 'ps-dl near', text: `${UI.D.diffDays(today, dl)}天` }) : isOver ? UI.el('span', { class: 'ps-dl over', text: '逾期' }) : t.status === 'done' ? UI.el('span', { class: 'ps-dl', style: { background: 'rgba(52,199,89,0.14)', color: 'var(--success)' }, text: '✓' }) : null,
            ]);
          });
        })) : null,
        UI.el('div', { class: 'pc-addsub', onclick: () => openProjectEditor(null, p.id), text: '+ 添加细分板块' }),
      ]);
      grid.appendChild(card);
    });

    wrap.innerHTML = '';
    wrap.style.overflow = 'auto';
    wrap.appendChild(grid);
  }

  function openProjectDetail(id) {
    const p = data().projects.find(x => x.id === id);
    if (!p) return;
    const tasks = data().ganttTasks.filter(t => t.projectId === id);
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      UI.el('h2', { style: 'font-size:20px;font-weight:600', text: p.name }),
      UI.el('div', { class: 'list-group' }, [
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'muted', style: 'width:80px;font-size:13px', text: '层级' }), UI.el('div', { text: p.level === 1 ? '一级分类' : '二级板块' })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'muted', style: 'width:80px;font-size:13px', text: '任务数' }), UI.el('div', { text: String(tasks.length) })]),
      ]),
      tasks.length ? UI.el('div', { class: 'flex col gap-2' }, [
        UI.el('div', { class: 'muted', style: 'font-size:11px;font-weight:600', text: '关联任务' }),
        ...tasks.map(t => UI.el('div', { class: 'list-row', onclick: () => openTaskEditor(t.id) }, [
          UI.el('span', { class: `pill ${t.status === 'done' ? 'success' : t.status === 'progress' ? 'accent' : ''}`, text: statusLabel(t.status) }),
          UI.el('div', { class: 'label', text: t.title }),
          UI.el('div', { class: 'value', text: `${UI.D.fmtDate(t.start)} ~ ${UI.D.fmtDate(t.end)}` }),
        ]))
      ]) : null,
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: () => openTaskEditor(null, id), html: UI.icons.plus + '新建任务' }),
      UI.el('button', { class: 'btn btn-ghost', onclick: () => openProjectEditor(id), html: UI.icons.edit + '编辑' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-danger', onclick: () => {
        Store.remove('projects', id);
        data().ganttTasks = data().ganttTasks.filter(t => t.projectId !== id);
        Store.save();
        UI.closeDrawer(); render(); UI.toast('已删除项目');
      }, text: '删除' }),
    ]);
    UI.openDrawer({ title: '项目详情', body, foot });
  }

  function statusLabel(s) { return { 'not-started': '未开始', 'progress': '进行中', 'done': '已完成' }[s] || s; }

  function openProjectEditor(id, parentId) {
    const p = id ? data().projects.find(x => x.id === id) : null;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('名称', UI.el('input', { class: 'input', id: 'pjName', value: p?.name || '', placeholder: '项目 / 板块名称' })),
      field('层级', select('pjLevel', [['1','一级分类'],['2','二级板块']], String(p?.level || (parentId ? 2 : 1)))),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const name = document.getElementById('pjName').value.trim();
        if (!name) { UI.toast('请输入名称'); return; }
        const level = parseInt(document.getElementById('pjLevel').value);
        const patch = { name, level, expanded: true, parentId: level === 2 ? (p?.parentId || parentId) : null };
        if (id) Store.update('projects', id, patch);
        else Store.add('projects', { id: Store.uid('p'), ...patch });
        UI.closeModal(); render(); UI.toast('已保存项目');
      } }),
    ]);
    UI.modal({ title: id ? '编辑项目' : '新建项目', body, foot });
  }

  function openTaskEditor(id, projectId) {
    const t = id ? data().ganttTasks.find(x => x.id === id) : null;
    const projects = data().projects.filter(p => p.level === 2);
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('标题', UI.el('input', { class: 'input', id: 'tkTitle', value: t?.title || '', placeholder: '任务名称' })),
      field('所属板块', select('tkProject', projects.map(p => [p.id, p.name]), t?.projectId || projectId || projects[0]?.id)),
      UI.el('div', { class: 'flex gap-3' }, [
        field('开始日期', UI.el('input', { class: 'input', type: 'date', id: 'tkStart', value: t?.start || UI.D.iso(new Date()) })),
        field('结束日期', UI.el('input', { class: 'input', type: 'date', id: 'tkEnd', value: t?.end || UI.D.iso(UI.D.addDays(new Date(), 2)) })),
      ]),
      UI.el('div', { class: 'flex gap-3' }, [
        field('截止日期', UI.el('input', { class: 'input', type: 'date', id: 'tkDl', value: t?.deadline || t?.end || UI.D.iso(UI.D.addDays(new Date(), 2)) })),
        field('状态', select('tkStatus', [['not-started','未开始'],['progress','进行中'],['done','已完成']], t?.status || 'not-started')),
      ]),
      field('备注', UI.el('textarea', { class: 'textarea', id: 'tkNote', html: escapeHtml(t?.note || '') })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      id ? UI.el('button', { class: 'btn btn-danger', onclick: () => { Store.remove('ganttTasks', id); UI.closeModal(); render(); UI.toast('已删除任务'); }, text: '删除' }) : null,
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const title = document.getElementById('tkTitle').value.trim();
        if (!title) { UI.toast('请输入标题'); return; }
        const patch = {
          title,
          projectId: document.getElementById('tkProject').value,
          start: document.getElementById('tkStart').value,
          end: document.getElementById('tkEnd').value,
          deadline: document.getElementById('tkDl').value,
          status: document.getElementById('tkStatus').value,
          note: document.getElementById('tkNote').value,
        };
        if (id) Store.update('ganttTasks', id, patch);
        else Store.add('ganttTasks', { id: Store.uid('g'), ...patch });
        UI.closeModal(); render(); UI.toast('已保存任务');
      } }),
    ]);
    UI.modal({ title: id ? '编辑任务' : '新建任务', body, foot });
  }

  function field(label, input) { return UI.el('div', { class: 'field' }, [UI.el('label', { text: label }), input]); }
  function select(id, opts, val) {
    const s = UI.el('select', { class: 'select', id });
    for (const [v, t] of opts) s.appendChild(UI.el('option', { value: v, text: t, ...(v === val ? { selected: '' } : {}) }));
    return s;
  }
  function escapeHtml(s) { return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  return { init, render, openTaskEditor, state };
})();
