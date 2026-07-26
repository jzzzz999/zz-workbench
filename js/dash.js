/* ============================================================
   dash.js · 模块3：每日任务 / 抖音热点 / 复盘灵感库
   ============================================================ */

const Dash = (() => {
  const state = {
    dailyDate: UI.D.iso(new Date()),
    hotTrack: 'all',
  };

  function data() { return Store.get(); }

  function init() {
    render();
  }

  function render() {
    renderDaily();
    renderHot();
    renderReview();
  }

  // ---------- 每日任务 ----------
  function renderDaily() {
    const panel = document.getElementById('dailyPanel');
    const date = state.dailyDate;
    const tasks = data().dailyTasks[date] || [];
    const done = tasks.filter(t => t.done).length;
    const rate = tasks.length ? Math.round(done / tasks.length * 100) : 0;

    const header = UI.el('div', { class: 'panel-head' }, [
      UI.el('h3', { html: UI.icons.check + '每日任务' }),
      UI.el('div', { class: 'sub', text: '日常打卡 · 完成率统计' }),
    ]);

    const dateBar = UI.el('div', { class: 'daily-date-bar' }, [
      UI.el('div', { class: 'flex center gap-2' }, [
        UI.el('button', { class: 'btn-icon', onclick: () => { state.dailyDate = UI.D.iso(UI.D.addDays(date, -1)); renderDaily(); }, html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m15 18-6-6 6-6"/></svg>' }),
        UI.el('div', { class: 'd', text: UI.D.fmtDateFull(date) }),
        UI.el('button', { class: 'btn-icon', onclick: () => { state.dailyDate = UI.D.iso(UI.D.addDays(date, 1)); renderDaily(); }, html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg>' }),
        UI.el('button', { class: 'btn btn-sm btn-ghost', onclick: () => { state.dailyDate = UI.D.iso(new Date()); renderDaily(); }, text: '今天' }),
      ]),
      UI.el('div', { class: 'daily-rate' }, [
        UI.el('span', { text: `${done}/${tasks.length}` }),
        UI.el('div', { class: 'bar' }, [UI.el('div', { class: 'fill', style: { width: rate + '%' } })]),
        UI.el('span', { text: rate + '%' }),
      ]),
    ]);

    const list = UI.el('div', { class: 'flex col' }, tasks.map(t => taskRow(t, date)));
    if (!tasks.length) list.appendChild(emptyState('今日还没有任务', '点击下方添加'));

    const addBtn = UI.el('button', { class: 'btn btn-ghost btn-sm', style: 'align-self:flex-start', onclick: () => openDailyTaskEditor(null, date), html: UI.icons.plus + '添加任务' });

    panel.innerHTML = '';
    panel.append(header, dateBar, list, addBtn);
  }

  function taskRow(t, date) {
    const row = UI.el('div', { class: `task-row ${t.done ? 'done' : ''}` }, [
      UI.el('div', { class: `check ${t.done ? 'checked' : ''}`, onclick: () => {
        const arr = data().dailyTasks[date] || [];
        const idx = arr.findIndex(x => x.id === t.id);
        if (idx >= 0) { arr[idx].done = !arr[idx].done; Store.save(); renderDaily(); }
      } }),
      UI.el('div', { class: 'info' }, [
        UI.el('div', { class: 't', text: t.name }),
        t.est ? UI.el('div', { class: 'est', text: `预估 ${t.est} 分钟${t.builtin ? ' · 固定任务' : ''}` }) : null,
      ]),
      t.note ? UI.el('div', { class: 'note-btn', text: t.note }) : null,
      UI.el('button', { class: 'btn-icon', style: 'width:28px;height:28px', onclick: () => openDailyTaskEditor(t.id, date), html: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>' }),
      UI.el('button', { class: 'btn-icon', style: 'width:28px;height:28px', onclick: () => {
        data().dailyTasks[date] = (data().dailyTasks[date] || []).filter(x => x.id !== t.id);
        Store.save(); renderDaily(); UI.toast('已删除');
      }, html: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' }),
    ]);
    return row;
  }

  function openDailyTaskEditor(id, date) {
    const arr = data().dailyTasks[date] || [];
    const t = id ? arr.find(x => x.id === id) : null;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('任务名', UI.el('input', { class: 'input', id: 'dtName', value: t?.name || '', placeholder: '如：健身、阅读、剪辑…' })),
      field('预估耗时（分钟）', UI.el('input', { class: 'input', type: 'number', id: 'dtEst', value: t?.est || 30 })),
      field('备注', UI.el('textarea', { class: 'textarea', id: 'dtNote', html: escapeHtml(t?.note || '') })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const name = document.getElementById('dtName').value.trim();
        if (!name) { UI.toast('请输入任务名'); return; }
        const patch = { name, est: parseInt(document.getElementById('dtEst').value) || 0, note: document.getElementById('dtNote').value, builtin: t?.builtin || false };
        if (!data().dailyTasks[date]) data().dailyTasks[date] = [];
        if (id) { const i = data().dailyTasks[date].findIndex(x => x.id === id); data().dailyTasks[date][i] = { ...data().dailyTasks[date][i], ...patch }; }
        else data().dailyTasks[date].push({ id: Store.uid('d'), done: false, ...patch });
        Store.save(); UI.closeModal(); renderDaily(); UI.toast('已保存');
      } }),
    ]);
    UI.modal({ title: id ? '编辑任务' : '新建任务', body, foot });
  }

  // ---------- 抖音热点 ----------
  function renderHot() {
    const panel = document.getElementById('hotPanel');
    const tracks = ['all', '美妆', '穿搭', '人像拍照', '照片修图'];
    const header = UI.el('div', { class: 'panel-head' }, [
      UI.el('h3', { html: UI.icons.fire + '抖音热点' }),
      UI.el('div', { class: 'flex gap-2' }, [
        UI.el('button', { class: 'btn btn-sm btn-ghost', onclick: () => UI.toast('已请求刷新（模拟数据）'), html: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>刷新' }),
        UI.el('button', { class: 'btn btn-sm btn-ghost', onclick: () => openHotEditor(), html: UI.icons.plus + '手动录入' }),
      ]),
    ]);

    const filter = UI.el('div', { class: 'hot-filter' }, tracks.map(tr => UI.el('div', { class: `chip ${state.hotTrack === tr ? 'active' : ''}`, onclick: () => { state.hotTrack = tr; renderHot(); }, text: tr === 'all' ? '全部赛道' : tr })));

    let list = data().hotspots.filter(h => state.hotTrack === 'all' || h.track === state.hotTrack);
    if (!list.length) list = data().hotspots;
    const hotList = UI.el('div', { class: 'hot-list' }, list.map(h => hotCard(h)));

    panel.innerHTML = '';
    panel.append(header, filter, hotList);
  }

  function hotCard(h) {
    const card = UI.el('div', { class: 'hot-card' }, [
      UI.el('div', { class: 'hc-top' }, [
        UI.el('div', { class: 'thumb', style: { background: h.thumb } }),
        UI.el('div', { class: 'hc-title', text: h.title }),
      ]),
      UI.el('div', { class: 'tags' }, h.tags.map(t => UI.el('span', { class: 'pill', text: '#' + t }))),
      UI.el('div', { class: 'stats' }, [
        statChip(UI.icons.heart, h.likes), statChip(UI.icons.star, h.collects),
        UI.el('span', { class: 'pill accent', text: h.track }),
      ]),
      UI.el('div', { class: 'idea', html: `<b>二创方向：</b>${escapeHtml(h.idea)}` }),
      UI.el('div', { class: 'flex gap-2' }, [
        UI.el('button', { class: 'btn btn-sm btn-ghost', onclick: () => {
          // 收藏到灵感库
          Store.add('inspirations', { id: Store.uid('i'), type: '镜头', body: `【${h.track}】${h.title} → ${h.idea}`, tags: ['热点', h.track] });
          UI.toast('已收藏到灵感库');
        }, text: '存入灵感库' }),
        UI.el('button', { class: 'btn btn-sm btn-ghost', onclick: () => openHotEditor(h.id), text: '编辑' }),
        UI.el('button', { class: 'btn btn-sm btn-ghost', onclick: () => { Store.remove('hotspots', h.id); renderHot(); UI.toast('已删除'); }, text: '删除' }),
      ]),
    ]);
    return card;
  }
  function statChip(icon, val) {
    const n = val >= 10000 ? (val / 10000).toFixed(1) + 'w' : String(val);
    const span = UI.el('span', { html: icon + ' ' + n });
    const s = span.querySelector('svg');
    if (s) { s.setAttribute('width', '12'); s.setAttribute('height', '12'); }
    return span;
  }

  function openHotEditor(id) {
    const h = id ? data().hotspots.find(x => x.id === id) : null;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('标题', UI.el('input', { class: 'input', id: 'htTitle', value: h?.title || '', placeholder: '视频标题' })),
      UI.el('div', { class: 'flex gap-3' }, [
        field('赛道', select('htTrack', [['美妆','美妆'],['穿搭','穿搭'],['人像拍照','人像拍照'],['照片修图','照片修图']], h?.track || '美妆')),
        field('日期', UI.el('input', { class: 'input', type: 'date', id: 'htDate', value: h?.date || UI.D.iso(new Date()) })),
      ]),
      UI.el('div', { class: 'flex gap-3' }, [
        field('点赞', UI.el('input', { class: 'input', type: 'number', id: 'htLikes', value: h?.likes || 0 })),
        field('收藏', UI.el('input', { class: 'input', type: 'number', id: 'htCollects', value: h?.collects || 0 })),
      ]),
      field('话题标签（逗号分隔）', UI.el('input', { class: 'input', id: 'htTags', value: (h?.tags || []).join(','), placeholder: '枫叶眼妆,消肿' })),
      field('二创创意方向', UI.el('textarea', { class: 'textarea', id: 'htIdea', html: escapeHtml(h?.idea || '') })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const patch = {
          title: document.getElementById('htTitle').value.trim(),
          track: document.getElementById('htTrack').value,
          date: document.getElementById('htDate').value,
          likes: parseInt(document.getElementById('htLikes').value) || 0,
          collects: parseInt(document.getElementById('htCollects').value) || 0,
          tags: document.getElementById('htTags').value.split(',').map(s => s.trim()).filter(Boolean),
          idea: document.getElementById('htIdea').value,
          thumb: h?.thumb || 'linear-gradient(135deg,#ff9f43,#ff6b6b)',
        };
        if (id) Store.update('hotspots', id, patch);
        else Store.add('hotspots', { id: Store.uid('h'), ...patch });
        UI.closeModal(); renderHot(); UI.toast('已保存');
      } }),
    ]);
    UI.modal({ title: id ? '编辑热点' : '手动录入热点', body, foot });
  }

  // ---------- 复盘 + 灵感库 ----------
  function renderReview() {
    const panel = document.getElementById('reviewPanel');
    const reviews = data().reviews;
    const inspirations = data().inspirations;

    const header = UI.el('div', { class: 'panel-head' }, [
      UI.el('h3', { html: UI.icons.review + '复盘 & 灵感' }),
      UI.el('div', { class: 'flex gap-2' }, [
        UI.el('button', { class: 'btn btn-sm btn-ghost', onclick: () => openInspireEditor(), html: UI.icons.plus + '灵感' }),
        UI.el('button', { class: 'btn btn-sm btn-primary', onclick: () => openReviewEditor(), html: UI.icons.plus + '复盘' }),
      ]),
    ]);

    const reviewTitle = UI.el('div', { class: 'muted', style: 'font-size:11px;font-weight:600', text: '内容复盘库' });
    const reviewList = UI.el('div', { class: 'flex col gap-2' }, reviews.length ? reviews.map(r => reviewCard(r)) : [emptyState('暂无复盘', '发布内容后进行复盘')]);

    const inspTitle = UI.el('div', { class: 'muted', style: 'font-size:11px;font-weight:600;margin-top:8px', text: '灵感素材库' });
    const inspList = UI.el('div', { class: 'flex col gap-2' }, inspirations.length ? inspirations.map(i => inspireCard(i)) : [emptyState('暂无灵感', '收藏文案/镜头/封面想法')]);

    panel.innerHTML = '';
    panel.append(header, reviewTitle, reviewList, inspTitle, inspList);
  }

  function reviewCard(r) {
    return UI.el('div', { class: 'review-card', onclick: () => openReviewEditor(r.id) }, [
      UI.el('div', { class: 'rc-title', text: r.title }),
      UI.el('div', { class: 'rc-stats' }, [
        UI.el('span', { html: `${UI.icons.play} ${fmtNum(r.plays)}` }),
        UI.el('span', { html: `${UI.icons.heart} ${fmtNum(r.likes)}` }),
        UI.el('span', { html: `${UI.icons.star} ${fmtNum(r.collects)}` }),
        UI.el('span', { html: `${UI.icons.comment} ${fmtNum(r.comments)}` }),
        UI.el('span', { text: UI.D.fmtDate(r.date) }),
      ]),
    ]);
  }

  function inspireCard(i) {
    return UI.el('div', { class: 'inspire-card', onclick: () => openInspireEditor(i.id) }, [
      UI.el('div', { class: 'ic-type', text: i.type }),
      UI.el('div', { class: 'ic-body', text: i.body }),
      UI.el('div', { class: 'ic-tags' }, (i.tags || []).map(t => UI.el('span', { class: 'pill', text: t }))),
    ]);
  }

  function openReviewEditor(id) {
    const r = id ? data().reviews.find(x => x.id === id) : null;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('作品标题', UI.el('input', { class: 'input', id: 'rvTitle', value: r?.title || '', placeholder: '如：日常通勤妆｜5分钟出门' })),
      UI.el('div', { class: 'flex gap-3' }, [
        field('发布日期', UI.el('input', { class: 'input', type: 'date', id: 'rvDate', value: r?.date || UI.D.iso(new Date()) })),
        field('标签（逗号分隔）', UI.el('input', { class: 'input', id: 'rvTags', value: (r?.tags || []).join(',') })),
      ]),
      UI.el('div', { class: 'list-group' }, [
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'muted', style: 'width:60px', text: '基础数据' })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'label', text: '播放' }), UI.el('input', { class: 'input', type: 'number', id: 'rvPlays', value: r?.plays || 0, style: 'width:120px' })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'label', text: '点赞' }), UI.el('input', { class: 'input', type: 'number', id: 'rvLikes', value: r?.likes || 0, style: 'width:120px' })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'label', text: '收藏' }), UI.el('input', { class: 'input', type: 'number', id: 'rvCollects', value: r?.collects || 0, style: 'width:120px' })]),
        UI.el('div', { class: 'list-row' }, [UI.el('div', { class: 'label', text: '评论' }), UI.el('input', { class: 'input', type: 'number', id: 'rvComments', value: r?.comments || 0, style: 'width:120px' })]),
      ]),
      field('① 优点亮点', UI.el('textarea', { class: 'textarea', id: 'rvPros', html: escapeHtml(r?.pros || '') })),
      field('② 问题 / 流量流失原因', UI.el('textarea', { class: 'textarea', id: 'rvCons', html: escapeHtml(r?.cons || '') })),
      field('③ 下次优化方案', UI.el('textarea', { class: 'textarea', id: 'rvPlan', html: escapeHtml(r?.plan || '') })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      id ? UI.el('button', { class: 'btn btn-danger', onclick: () => { Store.remove('reviews', id); UI.closeModal(); renderReview(); UI.toast('已删除'); }, text: '删除' }) : null,
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const patch = {
          title: document.getElementById('rvTitle').value.trim(),
          date: document.getElementById('rvDate').value,
          tags: document.getElementById('rvTags').value.split(',').map(s => s.trim()).filter(Boolean),
          plays: parseInt(document.getElementById('rvPlays').value) || 0,
          likes: parseInt(document.getElementById('rvLikes').value) || 0,
          collects: parseInt(document.getElementById('rvCollects').value) || 0,
          comments: parseInt(document.getElementById('rvComments').value) || 0,
          pros: document.getElementById('rvPros').value,
          cons: document.getElementById('rvCons').value,
          plan: document.getElementById('rvPlan').value,
        };
        if (id) Store.update('reviews', id, patch);
        else Store.add('reviews', { id: Store.uid('r'), ...patch });
        UI.closeModal(); renderReview(); UI.toast('已保存复盘');
      } }),
    ]);
    UI.modal({ title: id ? '编辑复盘' : '新建复盘', body, foot, size: 'lg' });
  }

  function openInspireEditor(id) {
    const i = id ? data().inspirations.find(x => x.id === id) : null;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('类型', select('inType', [['文案','文案'],['镜头','镜头'],['封面','封面'],['其他','其他']], i?.type || '文案')),
      field('内容', UI.el('textarea', { class: 'textarea', id: 'inBody', style: 'min-height:100px', html: escapeHtml(i?.body || '') })),
      field('标签（逗号分隔）', UI.el('input', { class: 'input', id: 'inTags', value: (i?.tags || []).join(','), placeholder: '如：开场,转场,高点击' })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      id ? UI.el('button', { class: 'btn btn-danger', onclick: () => { Store.remove('inspirations', id); UI.closeModal(); renderReview(); UI.toast('已删除'); }, text: '删除' }) : null,
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const patch = {
          type: document.getElementById('inType').value,
          body: document.getElementById('inBody').value,
          tags: document.getElementById('inTags').value.split(',').map(s => s.trim()).filter(Boolean),
        };
        if (id) Store.update('inspirations', id, patch);
        else Store.add('inspirations', { id: Store.uid('i'), ...patch });
        UI.closeModal(); renderReview(); UI.toast('已保存灵感');
      } }),
    ]);
    UI.modal({ title: id ? '编辑灵感' : '新建灵感', body, foot });
  }

  // ---------- 工具 ----------
  function field(label, input) { return UI.el('div', { class: 'field' }, [UI.el('label', { text: label }), input]); }
  function select(id, opts, val) {
    const s = UI.el('select', { class: 'select', id });
    for (const [v, t] of opts) s.appendChild(UI.el('option', { value: v, text: t, ...(v === val ? { selected: '' } : {}) }));
    return s;
  }
  function emptyState(t, s) {
    return UI.el('div', { class: 'empty', style: 'padding:24px' }, [UI.el('h4', { text: t }), UI.el('p', { text: s })]);
  }
  function escapeHtml(s) { return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function fmtNum(n) { return n >= 10000 ? (n / 10000).toFixed(1) + 'w' : String(n || 0); }

  return { init, render, openReviewEditor, openInspireEditor };
})();
