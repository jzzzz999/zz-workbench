/* ============================================================
   books.js · 模块4：读书笔记（参考苹果「图书」样式）
   ============================================================ */

const Books = (() => {
  const state = { filter: 'all' };

  function data() { return Store.get(); }

  function init() {
    document.getElementById('newBookBtn').onclick = () => openBookEditor();
    document.getElementById('bookFilter').addEventListener('click', (e) => {
      const seg = e.target.closest('.seg'); if (!seg) return;
      state.filter = seg.dataset.f;
      document.querySelectorAll('#bookFilter .seg').forEach(s => s.classList.toggle('active', s === seg));
      renderShelf();
    });
    render();
  }

  function render() {
    renderStats();
    renderShelf();
    renderHeat();
  }

  // ---------- 统计 ----------
  function renderStats() {
    const books = data().books;
    const today = UI.D.iso(new Date());
    let todayMin = 0, totalMin = 0;
    for (const b of books) for (const s of (b.sessions || [])) {
      totalMin += s.minutes;
      if (s.date === today) todayMin += s.minutes;
    }
    const done = books.filter(b => b.status === 'done').length;
    const reading = books.filter(b => b.status === 'reading').length;

    const cards = [
      { label: '今日阅读', num: todayMin, unit: '分钟' },
      { label: '累计阅读', num: Math.round(totalMin / 60 * 10) / 10, unit: '小时' },
      { label: '已读完', num: done, unit: '本' },
      { label: '在读', num: reading, unit: '本' },
    ];
    document.getElementById('readStats').innerHTML = cards.map(c =>
      `<div class="stat-card"><div class="label">${c.label}</div><div class="num">${c.num}<span class="unit">${c.unit}</span></div></div>`
    ).join('');
  }

  // ---------- 书架 ----------
  function renderShelf() {
    const books = data().books.filter(b => state.filter === 'all' || b.status === state.filter);
    const shelf = document.getElementById('shelf');
    shelf.innerHTML = '';
    if (!books.length) {
      shelf.appendChild(UI.el('div', { class: 'empty', style: 'grid-column:1/-1' }, [UI.el('h4', { text: '暂无书籍' }), UI.el('p', { text: '点击右上角添加书籍' })]));
      return;
    }
    for (const b of books) {
      const card = UI.el('div', { class: 'book-card', onclick: () => openBookDetail(b.id) }, [
        UI.el('div', { class: 'book-cover', style: { background: b.cover } }, [
          UI.el('div', { class: `status-dot ${b.status}` }),
          UI.el('div', { class: 'bc-title', text: b.title }),
        ]),
        UI.el('div', { class: 'book-meta' }, [
          UI.el('div', { class: 'bt', text: b.title }),
          UI.el('div', { class: 'ba', text: b.author }),
        ]),
      ]);
      shelf.appendChild(card);
    }
  }

  // ---------- 书籍详情：三段式笔记 ----------
  function openBookDetail(id) {
    const b = data().books.find(x => x.id === id);
    if (!b) return;
    const statusMap = { want: '想读', reading: '在读', done: '已读完' };

    const body = UI.el('div', { class: 'flex col gap-4' }, [
      UI.el('div', { class: 'flex gap-3' }, [
        UI.el('div', { class: 'book-cover', style: { width: '72px', aspectRatio: '3/4', background: b.cover, flexShrink: '0' } }, [
          UI.el('div', { class: 'bc-title', style: 'font-size:11px', text: b.title }),
        ]),
        UI.el('div', { style: 'flex:1' }, [
          UI.el('h2', { style: 'font-size:20px;font-weight:600', text: b.title }),
          UI.el('div', { class: 'muted', style: 'font-size:13px;margin-top:2px', text: b.author }),
          UI.el('div', { class: 'flex gap-2', style: 'margin-top:8px' }, [
            UI.el('span', { class: `pill ${b.status === 'done' ? 'success' : b.status === 'reading' ? 'accent' : 'warning'}`, text: statusMap[b.status] }),
            UI.el('span', { class: 'pill', text: `${(b.sessions || []).reduce((a, s) => a + s.minutes, 0)} 分钟` }),
          ]),
        ]),
      ]),
      UI.el('button', { class: 'btn btn-sm btn-ghost', style: 'align-self:flex-start', onclick: () => addSession(id), html: UI.icons.clock + '记录今日阅读时长' }),
      // 三段式
      noteSection('1', '核心概述', 'summary', b.summary || '', '本书整体讲述内容'),
      noteSection('2', '作者观点', 'viewpoint', b.viewpoint || '', '摘录有感悟的重点观点、金句'),
      noteSection('3', '我的感悟', 'insight', b.insight || '', '个人收获、思考、可落地行动'),
    ]);

    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: () => openBookEditor(id), html: UI.icons.edit + '编辑信息' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-danger', onclick: () => { Store.remove('books', id); UI.closeDrawer(); render(); UI.toast('已删除书籍'); }, text: '删除' }),
    ]);
    UI.openDrawer({ title: '读书笔记', body, foot });
  }

  function noteSection(num, title, field, value, placeholder) {
    const ta = UI.el('textarea', { class: 'textarea', id: 'note_' + field, placeholder, html: escapeHtml(value) });
    // 自动保存
    let timer;
    ta.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const bookId = document.querySelector('.drawer')?.dataset?.bookId;
        // 通过 title 定位：取当前抽屉关联书籍
        const cur = currentBookId;
        if (cur) { Store.update('books', cur, { [field]: ta.value }); UI.toast('已自动保存', 1200); }
      }, 700);
    };
    return UI.el('div', { class: 'note-section' }, [
      UI.el('div', { class: 'ns-title' }, [UI.el('span', { class: 'num', text: num }), UI.el('span', { text: title })]),
      ta,
    ]);
  }

  let currentBookId = null;
  const _openBookDetail = openBookDetail;
  openBookDetail = function (id) { currentBookId = id; _openBookDetail(id); };

  function addSession(id) {
    const b = data().books.find(x => x.id === id);
    const mins = prompt('今日阅读时长（分钟）', '30');
    if (mins == null) return;
    const m = parseInt(mins);
    if (!m || m < 0) { UI.toast('请输入有效分钟数'); return; }
    const today = UI.D.iso(new Date());
    const sessions = b.sessions || [];
    const existing = sessions.find(s => s.date === today);
    if (existing) existing.minutes += m;
    else sessions.push({ date: today, minutes: m });
    Store.update('books', id, { sessions });
    UI.closeDrawer();
    render();
    setTimeout(() => openBookDetail(id), 100);
    UI.toast(`已记录 ${m} 分钟`);
  }

  function openBookEditor(id) {
    const b = id ? data().books.find(x => x.id === id) : null;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      UI.el('div', { class: 'flex gap-3' }, [
        field('书名', UI.el('input', { class: 'input', id: 'bkTitle', value: b?.title || '', placeholder: '书名' })),
        field('作者', UI.el('input', { class: 'input', id: 'bkAuthor', value: b?.author || '', placeholder: '作者' })),
      ]),
      field('阅读状态', select('bkStatus', [['want','想读'],['reading','在读'],['done','已读完']], b?.status || 'want')),
      field('封面配色', colorSwatches(b?.cover || coverPresets[0], 'bkCover')),
      b ? field('核心概述', UI.el('textarea', { class: 'textarea', id: 'bkSummary', html: escapeHtml(b.summary || '') })) : null,
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const title = document.getElementById('bkTitle').value.trim();
        if (!title) { UI.toast('请输入书名'); return; }
        const patch = {
          title,
          author: document.getElementById('bkAuthor').value.trim(),
          status: document.getElementById('bkStatus').value,
          cover: document.querySelector('#bkCover .swatch.active')?.dataset.color || coverPresets[0],
        };
        if (id) {
          if (document.getElementById('bkSummary')) patch.summary = document.getElementById('bkSummary').value;
          Store.update('books', id, patch);
        } else {
          Store.add('books', { id: Store.uid('b'), viewpoint: '', insight: '', sessions: [], ...patch });
        }
        UI.closeModal(); render(); UI.toast('已保存书籍');
      } }),
    ]);
    UI.modal({ title: id ? '编辑书籍' : '添加书籍', body, foot });
  }

  // ---------- 热力日历 ----------
  function renderHeat() {
    const cal = document.getElementById('heatCal');
    const map = {};
    for (const b of data().books) for (const s of (b.sessions || [])) {
      map[s.date] = (map[s.date] || 0) + s.minutes;
    }
    // 近 53 周
    const today = new Date();
    const start = UI.D.startOfWeek(UI.D.addDays(today, -52 * 7));
    const cells = [];
    let d = new Date(start);
    while (d <= today) {
      const iso = UI.D.iso(d);
      const min = map[iso] || 0;
      let lvl = '';
      if (min === 0) lvl = '';
      else if (min < 30) lvl = 'l1';
      else if (min < 60) lvl = 'l2';
      else if (min < 90) lvl = 'l3';
      else lvl = 'l4';
      cells.push(`<div class="heat-cell ${lvl}" title="${iso} · ${min}分钟"></div>`);
      d = UI.D.addDays(d, 1);
    }
    cal.innerHTML = cells.join('');
  }

  // ---------- 工具 ----------
  const coverPresets = [
    'linear-gradient(135deg,#5f7bff,#a55eea)',
    'linear-gradient(135deg,#ff9f43,#ff6b6b)',
    'linear-gradient(135deg,#1dd1a1,#54d3c0)',
    'linear-gradient(135deg,#54a0ff,#5f7bff)',
    'linear-gradient(135deg,#a55eea,#ff7fb6)',
    'linear-gradient(135deg,#feca57,#ff9f43)',
    'linear-gradient(135deg,#ff7fb6,#a55eea)',
    'linear-gradient(135deg,#54d3c0,#1dd1a1)',
  ];
  function colorSwatches(active, id) {
    const wrap = UI.el('div', { class: 'color-swatches', id });
    for (const g of coverPresets) {
      const s = UI.el('div', { class: `swatch ${g === active ? 'active' : ''}`, dataset: { color: g }, style: { background: g, borderRadius: '6px', width: '32px', height: '24px' } });
      s.onclick = () => { wrap.querySelectorAll('.swatch').forEach(x => x.classList.remove('active')); s.classList.add('active'); };
      wrap.appendChild(s);
    }
    return wrap;
  }
  function field(label, input) { return UI.el('div', { class: 'field' }, [UI.el('label', { text: label }), input]); }
  function select(id, opts, val) {
    const s = UI.el('select', { class: 'select', id });
    for (const [v, t] of opts) s.appendChild(UI.el('option', { value: v, text: t, ...(v === val ? { selected: '' } : {}) }));
    return s;
  }
  function escapeHtml(s) { return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  return { init, render, openBookDetail };
})();
