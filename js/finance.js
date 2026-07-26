/* ============================================================
   finance.js · 模块5：资产管理（记账 + 存钱目标）
   ============================================================ */

const Finance = (() => {
  const state = { tab: 'overview' };

  // 账户类型元数���
  const ACCT_TYPES = {
    wechat:  { label: '微信',     icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8.5 2C5 2 2 4.5 2 8c0 1.8.9 3.4 2.3 4.5L4 14l2-1c.7.2 1.5.3 2.3.3"/><path d="M15 8c-3.3 0-6 2.2-6 5s2.7 5 6 5c.8 0 1.6-.1 2.3-.3l2 1-.3-1.5C20.1 16.4 21 14.8 21 13c0-2.8-2.7-5-6-5z"/></svg>', defaultColor: '#1dd1a1' },
    alipay:  { label: '支付宝',   icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></svg>', defaultColor: '#54a0ff' },
    piggy:   { label: '小荷包',   icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 9V7a2 2 0 0 0-2-2h-2a4 4 0 0 0-8 0H5a2 2 0 0 0-2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2a3 3 0 0 0 0-6z"/><circle cx="9" cy="11" r="1"/></svg>', defaultColor: '#ff9f43' },
    bank:    { label: '银行账户', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10 12 4l9 6"/><path d="M5 10v8M19 10v8M3 18h18M9 10v8M15 10v8"/></svg>', defaultColor: '#a55eea' },
    credit:  { label: '信用卡',   icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/></svg>', defaultColor: '#ff6b6b' },
    exclude: { label: '不计入账户', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M4.9 4.9l14.2 14.2"/></svg>', defaultColor: '#8a8f9c' },
  };

  const EXPENSE_CATS = ['餐饮', '交通', '美妆护肤', '设备器材', '拍摄成本', '广告投放', '学习提升', '生活日用', '娱乐', '其他'];
  const INCOME_CATS = ['工资收入', '广告合作', '带货佣金', '平台分成', '赞赏打赏', '理财收益', '其他收入'];

  function data() { return Store.get(); }

  function init() {
    document.getElementById('finTab').addEventListener('click', (e) => {
      const seg = e.target.closest('.seg'); if (!seg) return;
      state.tab = seg.dataset.tab;
      document.querySelectorAll('#finTab .seg').forEach(s => s.classList.toggle('active', s === seg));
      render();
    });
  }

  function render() {
    document.querySelectorAll('#finTab .seg').forEach(s => s.classList.toggle('active', s.dataset.tab === state.tab));
    const c = document.getElementById('finContent');
    c.innerHTML = '';
    if (state.tab === 'overview') renderOverview(c);
    else if (state.tab === 'bills') renderBills(c);
    else if (state.tab === 'savings') renderSavings(c);
  }

  // ---------- 资产总览 ----------
  function renderOverview(c) {
    const accts = data().accounts;
    const incl = accts.filter(a => a.include);
    const totalAssets = incl.filter(a => a.balance >= 0).reduce((s, a) => s + a.balance, 0);
    const totalLiab = incl.filter(a => a.balance < 0).reduce((s, a) => s + (-a.balance), 0);
    const net = totalAssets - totalLiab;

    const summary = UI.el('div', { class: 'fin-summary' }, [
      sumCard('总资产', totalAssets, 'assets', '#007aff', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>'),
      sumCard('总负债', totalLiab, 'liab', '#ff3b30', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/></svg>'),
      sumCard('净资产', net, 'net', '#34c759', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m7 14 4-4 4 4 5-5"/></svg>'),
    ]);

    const actions = UI.el('div', { class: 'fin-fab-row' }, [
      UI.el('button', { class: 'btn btn-primary', onclick: () => openTxEditor(), html: UI.icons.plus + '记一笔' }),
      UI.el('button', { class: 'btn', onclick: () => openTxEditor(null, 'transfer'), html: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 7h13M7 7l4-4M7 7l4 4M17 17H4M17 17l-4-4M17 17l-4 4"/></svg>账户转账' }),
      UI.el('button', { class: 'btn', onclick: () => openAccountEditor(), html: UI.icons.plus + '新建账户' }),
    ]);

    // 按类型分组
    const groups = {};
    for (const a of accts) (groups[a.type] = groups[a.type] || []).push(a);
    const order = ['wechat', 'alipay', 'piggy', 'bank', 'credit', 'exclude'];
    const groupsWrap = UI.el('div', { class: 'acct-groups' });
    for (const t of order) {
      if (!groups[t]) continue;
      const list = groups[t];
      const gSum = list.reduce((s, a) => s + a.balance, 0);
      const meta = ACCT_TYPES[t];
      const g = UI.el('div', { class: 'acct-group' }, [
        UI.el('h4', {}, [
          UI.el('span', { text: meta.label }),
          UI.el('span', { class: 'gsum', text: t === 'exclude' ? '不计入统计' : `合计 ¥${fmtMoney(gSum)}` }),
        ]),
        UI.el('div', { class: 'acct-grid' }, list.map(a => acctCard(a))),
      ]);
      groupsWrap.appendChild(g);
    }

    c.append(summary, actions, groupsWrap);
  }

  function sumCard(label, num, cls, color, icon) {
    return UI.el('div', { class: `sum-card ${cls}` }, [
      UI.el('div', { class: 'sc-ic', style: { background: color + '22', color } , html: icon }),
      UI.el('div', { class: 'sc-label', text: label }),
      UI.el('div', { class: 'sc-num', html: `<span class="yuan">¥</span>${fmtMoney(num)}` }),
    ]);
  }

  function acctCard(a) {
    const meta = ACCT_TYPES[a.type] || ACCT_TYPES.exclude;
    return UI.el('div', { class: `acct-card ${a.type === 'exclude' ? 'exclude' : ''}`, onclick: () => openAccountDetail(a.id) }, [
      UI.el('div', { class: 'ac-top' }, [
        UI.el('div', { class: 'ac-ic', style: { background: a.color || meta.defaultColor }, html: meta.icon }),
        UI.el('div', { class: 'ac-name', text: a.name }),
      ]),
      UI.el('div', { class: `ac-bal ${a.balance < 0 ? 'neg' : ''}`, text: (a.balance < 0 ? '-' : '') + '¥' + fmtMoney(Math.abs(a.balance)) }),
      UI.el('div', { class: 'ac-meta' }, [
        UI.el('span', { text: meta.label }),
        UI.el('span', { text: a.include ? '计入资产' : '不计入' }),
      ]),
    ]);
  }

  function openAccountDetail(id) {
    const a = data().accounts.find(x => x.id === id);
    if (!a) return;
    const txs = data().transactions.filter(t => t.account === id || t.from === id || t.to === id).slice().reverse();
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      UI.el('div', { class: 'flex gap-3 center' }, [
        UI.el('div', { class: 'ac-ic', style: { width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', background: a.color }, html: (ACCT_TYPES[a.type] || ACCT_TYPES.exclude).icon }),
        UI.el('div', {}, [
          UI.el('h2', { style: 'font-size:20px;font-weight:600', text: a.name }),
          UI.el('div', { class: 'muted', style: 'font-size:13px', text: (ACCT_TYPES[a.type] || ACCT_TYPES.exclude).label }),
        ]),
      ]),
      UI.el('div', { class: 'sum-card', style: 'padding:18px' }, [
        UI.el('div', { class: 'sc-label', text: '当前余额' }),
        UI.el('div', { class: 'sc-num', style: `color:${a.balance < 0 ? 'var(--danger)' : 'var(--text)'}`, html: `<span class="yuan">¥</span>${fmtMoney(Math.abs(a.balance))}${a.balance < 0 ? '（负债）' : ''}` }),
      ]),
      UI.el('div', { class: 'muted', style: 'font-size:11px;font-weight:600', text: '近期账单' }),
      txs.length ? UI.el('div', { class: 'bill-list' }, txs.slice(0, 8).map(t => billRow(t))) : UI.el('div', { class: 'empty', style: 'padding:20px' }, [UI.el('p', { text: '暂无记录' })]),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: () => openTxEditor(null, 'expense', id), text: '支出' }),
      UI.el('button', { class: 'btn btn-ghost', onclick: () => openTxEditor(null, 'income', id), text: '收入' }),
      UI.el('button', { class: 'btn btn-ghost', onclick: () => openAccountEditor(id), html: UI.icons.edit + '编辑' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-danger', onclick: () => { Store.remove('accounts', id); data().transactions = data().transactions.filter(t => t.account !== id && t.from !== id && t.to !== id); Store.save(); UI.closeDrawer(); render(); UI.toast('已删除账户'); }, text: '删除' }),
    ]);
    UI.openDrawer({ title: '账户详情', body, foot });
  }

  function openAccountEditor(id) {
    const a = id ? data().accounts.find(x => x.id === id) : null;
    const typeOpts = Object.entries(ACCT_TYPES).map(([k, v]) => [k, v.label]);
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('账户名称', UI.el('input', { class: 'input', id: 'acName', value: a?.name || '', placeholder: '如：招商银行 储蓄卡' })),
      field('账户类型', select('acType', typeOpts, a?.type || 'bank')),
      field('当前余额（负数表示负债）', UI.el('input', { class: 'input', type: 'number', step: '0.01', id: 'acBal', value: a?.balance ?? 0 })),
      UI.el('label', { class: 'flex gap-2 center', style: 'font-size:13px' }, [
        UI.el('input', { type: 'checkbox', id: 'acInclude', checked: a?.include ?? (a?.type !== 'exclude'), style: 'accent-color:var(--accent)' }),
        UI.el('span', { text: '计入总资产统计（不计入账户用于备用金/零钱）' }),
      ]),
      field('卡片配色', colorSwatches(a?.color || ACCT_TYPES[a?.type || 'bank'].defaultColor, 'acColor')),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const name = document.getElementById('acName').value.trim();
        if (!name) { UI.toast('请输入账户名称'); return; }
        const type = document.getElementById('acType').value;
        const patch = {
          name, type,
          balance: parseFloat(document.getElementById('acBal').value) || 0,
          include: document.getElementById('acInclude').checked,
          color: document.querySelector('#acColor .swatch.active')?.dataset.color || ACCT_TYPES[type].defaultColor,
        };
        if (id) Store.update('accounts', id, patch);
        else Store.add('accounts', { id: Store.uid('ac'), ...patch });
        UI.closeModal(); render(); UI.toast('已保存账户');
      } }),
    ]);
    UI.modal({ title: id ? '编辑账户' : '新建账户', body, foot });
  }

  // ---------- 账单 ----------
  const billFilter = { type: 'all', account: 'all', range: 'all' };
  function renderBills(c) {
    const accts = data().accounts;
    const txs = data().transactions.slice().sort((a, b) => new Date(b.date) - new Date(a.date));

    const toolbar = UI.el('div', { class: 'bill-toolbar' }, [
      UI.el('button', { class: 'btn btn-primary btn-sm', onclick: () => openTxEditor(), html: UI.icons.plus + '记一笔' }),
      selectEl('bfType', [['all','全部类型'],['income','收入'],['expense','支出'],['transfer','转账']], billFilter.type, (v) => { billFilter.type = v; renderBills(c); }),
      selectEl('bfAcct', [['all','全部账户'], ...accts.map(a => [a.id, a.name])], billFilter.account, (v) => { billFilter.account = v; renderBills(c); }),
      selectEl('bfRange', [['all','全部时间'],['7','近7天'],['30','近30天'],['90','近90天']], billFilter.range, (v) => { billFilter.range = v; renderBills(c); }),
    ]);

    let filtered = txs;
    if (billFilter.type !== 'all') filtered = filtered.filter(t => t.type === billFilter.type);
    if (billFilter.account !== 'all') filtered = filtered.filter(t => t.account === billFilter.account || t.from === billFilter.account || t.to === billFilter.account);
    if (billFilter.range !== 'all') {
      const days = parseInt(billFilter.range);
      const cut = UI.D.addDays(new Date(), -days);
      filtered = filtered.filter(t => new Date(t.date) >= cut);
    }

    // 按日期分组
    const grouped = {};
    for (const t of filtered) {
      const d = UI.D.iso(t.date);
      (grouped[d] = grouped[d] || []).push(t);
    }
    const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

    const list = UI.el('div', { class: 'bill-list' });
    if (!dates.length) list.appendChild(UI.el('div', { class: 'empty' }, [UI.el('h4', { text: '暂无账单' }), UI.el('p', { text: '点击「记一笔」开始记录' })]));
    for (const d of dates) {
      list.appendChild(UI.el('div', { class: 'bill-day-group', text: UI.D.fmtDateFull(d) + ' · ' + (new Date(d).getDay() === 0 || new Date(d).getDay() === 6 ? '周末' : '工作日') }));
      for (const t of grouped[d]) list.appendChild(billRow(t));
    }
    c.append(toolbar, list);
  }

  function billRow(t) {
    const accts = data().accounts;
    const findAcct = (id) => accts.find(a => a.id === id);
    const isIncome = t.type === 'income';
    const isTransfer = t.type === 'transfer';
    let icon, color, label, amt;
    if (isIncome) { icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'; color = 'var(--success)'; label = t.category; amt = '+' + fmtMoney(t.amount); }
    else if (isTransfer) { icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 7h13M7 7l4-4M7 7l4 4M17 17H4M17 17l-4-4M17 17l-4 4"/></svg>'; color = 'var(--accent)'; label = '转账'; amt = fmtMoney(t.amount); }
    else { icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12l7 7 7-7"/></svg>'; color = 'var(--danger)'; label = t.category; amt = '-' + fmtMoney(t.amount); }

    let acctText;
    if (isTransfer) {
      acctText = `${findAcct(t.from)?.name || '?'} → ${findAcct(t.to)?.name || '?'}`;
    } else {
      acctText = findAcct(t.account)?.name || '?';
    }
    return UI.el('div', { class: 'bill-row', onclick: () => openTxEditor(t.id) }, [
      UI.el('div', { class: 'br-ic', style: { background: color + '22', color }, html: icon }),
      UI.el('div', { class: 'br-info' }, [
        UI.el('div', { class: 'br-cat', text: label }),
        UI.el('div', { class: 'br-note', text: `${acctText}${t.note ? ' · ' + t.note : ''}` }),
      ]),
      UI.el('div', { class: `br-amt ${isIncome ? 'in' : isTransfer ? 'tf' : 'ex'}`, text: amt }),
    ]);
  }

  function openTxEditor(id, forceType, presetAccount) {
    const t = id ? data().transactions.find(x => x.id === id) : null;
    const accts = data().accounts;
    let txType = t?.type || forceType || 'expense';
    const acctOpts = accts.map(a => [a.id, a.name]);

    const body = UI.el('div', { class: 'flex col gap-4' });
    // 类型分段
    const typeSeg = UI.el('div', { class: 'segmented', id: 'txTypeSeg' }, [
      segBtn('expense', '支出', txType),
      segBtn('income', '收入', txType),
      segBtn('transfer', '转账', txType),
    ]);
    body.appendChild(typeSeg);

    const dynWrap = UI.el('div', { class: 'flex col gap-4', id: 'txDyn' });
    body.appendChild(dynWrap);

    function renderDyn() {
      dynWrap.innerHTML = '';
      if (txType === 'transfer') {
        dynWrap.appendChild(field('转出账户', select('txFrom', acctOpts, t?.from || presetAccount || accts[0]?.id)));
        dynWrap.appendChild(field('转入账户', select('txTo', acctOpts, t?.to || accts[1]?.id)));
      } else {
        dynWrap.appendChild(field('账户', select('txAccount', acctOpts, t?.account || presetAccount || accts[0]?.id)));
        dynWrap.appendChild(field('分类', select('txCat', (txType === 'income' ? INCOME_CATS : EXPENSE_CATS).map(c => [c, c]), t?.category || (txType === 'income' ? INCOME_CATS[0] : EXPENSE_CATS[0]))));
      }
      dynWrap.appendChild(field('金额', UI.el('input', { class: 'input', type: 'number', step: '0.01', id: 'txAmt', value: t?.amount || '' , placeholder: '0.00'})));
      dynWrap.appendChild(UI.el('div', { class: 'flex gap-3' }, [
        field('日期', UI.el('input', { class: 'input', type: 'date', id: 'txDate', value: (t?.date || new Date().toISOString()).slice(0, 10) })),
        field('时间', UI.el('input', { class: 'input', type: 'time', id: 'txTime', value: (t?.date ? new Date(t.date) : new Date()).toTimeString().slice(0, 5) })),
      ]));
      dynWrap.appendChild(field('备注', UI.el('input', { class: 'input', id: 'txNote', value: t?.note || '', placeholder: '选填' })));
      // 图片凭证
      dynWrap.appendChild(field('图片凭证（选填）', fileInput(t?.image)));
    }
    typeSeg.querySelectorAll('.seg').forEach(s => s.onclick = () => { txType = s.dataset.type; typeSeg.querySelectorAll('.seg').forEach(x => x.classList.remove('active')); s.classList.add('active'); renderDyn(); });

    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      id ? UI.el('button', { class: 'btn btn-danger', onclick: () => { revertTx(id); Store.remove('transactions', id); UI.closeModal(); render(); UI.toast('已删除记录'); }, text: '删除' }) : null,
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const amt = parseFloat(document.getElementById('txAmt').value);
        if (!amt || amt <= 0) { UI.toast('请输入有效金额'); return; }
        const date = document.getElementById('txDate').value + 'T' + document.getElementById('txTime').value;
        const img = document.getElementById('txImgData')?.value || null;
        let patch;
        if (txType === 'transfer') {
          const from = document.getElementById('txFrom').value;
          const to = document.getElementById('txTo').value;
          if (from === to) { UI.toast('转出与转入账户不能相同'); return; }
          patch = { type: 'transfer', from, to, amount: amt, category: '转账', note: document.getElementById('txNote').value, date, image: img };
        } else {
          patch = { type: txType, account: document.getElementById('txAccount').value, amount: amt, category: document.getElementById('txCat').value, note: document.getElementById('txNote').value, date, image: img };
        }
        if (id) { revertTx(id); Store.update('transactions', id, patch); }
        else { applyTx(patch); Store.add('transactions', { id: Store.uid('tx'), ...patch }); }
        UI.closeModal(); render(); UI.toast('已保存记录');
      } }),
    ]);
    UI.modal({ title: id ? '编辑账单' : '记一笔', body, foot });
    renderDyn();
  }

  function segBtn(val, label, active) {
    return UI.el('button', { class: `seg ${active === val ? 'active' : ''}`, dataset: { type: val }, text: label });
  }

  function fileInput(existing) {
    const wrap = UI.el('div', {});
    const preview = UI.el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' });
    const hidden = UI.el('input', { type: 'hidden', id: 'txImgData', value: existing || '' });
    if (existing) {
      preview.appendChild(UI.el('img', { src: existing, style: 'width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid var(--border)' }));
    }
    const inp = UI.el('input', { type: 'file', accept: 'image/*', style: 'font-size:12px' });
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { hidden.value = r.result; preview.innerHTML = ''; preview.appendChild(UI.el('img', { src: r.result, style: 'width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid var(--border)' })); };
      r.readAsDataURL(f);
    };
    wrap.append(inp, preview, hidden);
    return wrap;
  }

  // 应用交易：调整账户余额
  function applyTx(t) {
    if (t.type === 'transfer') {
      const f = data().accounts.find(a => a.id === t.from);
      const to = data().accounts.find(a => a.id === t.to);
      if (f) f.balance -= t.amount;
      if (to) to.balance += t.amount;
    } else {
      const a = data().accounts.find(a => a.id === t.account);
      if (a) a.balance += (t.type === 'income' ? t.amount : -t.amount);
    }
    Store.save();
  }
  // 回滚交易（编辑/删除前）
  function revertTx(id) {
    const t = data().transactions.find(x => x.id === id);
    if (!t) return;
    if (t.type === 'transfer') {
      const f = data().accounts.find(a => a.id === t.from);
      const to = data().accounts.find(a => a.id === t.to);
      if (f) f.balance += t.amount;
      if (to) to.balance -= t.amount;
    } else {
      const a = data().accounts.find(a => a.id === t.account);
      if (a) a.balance -= (t.type === 'income' ? t.amount : -t.amount);
    }
    Store.save();
  }

  // ---------- 存钱计划 ----------
  function renderSavings(c) {
    const plans = data().savingsPlans;
    const header = UI.el('div', { class: 'fin-fab-row' }, [
      UI.el('button', { class: 'btn btn-primary', onclick: () => openPlanEditor(), html: UI.icons.plus + '新建存钱计划' }),
      UI.el('div', { class: 'pill', text: `${plans.filter(p => !p.archived).length} 个进行中 · ${plans.filter(p => p.archived).length} 已归档` }),
    ]);
    const grid = UI.el('div', { class: 'savings-grid' });
    const active = plans.filter(p => !p.archived);
    const archived = plans.filter(p => p.archived);
    for (const p of active) grid.appendChild(planCard(p));
    if (archived.length) {
      grid.appendChild(UI.el('div', { class: 'bill-day-group', style: 'grid-column:1/-1;padding:8px 0' }, [UI.el('span', { text: '已归档' })]));
      for (const p of archived) grid.appendChild(planCard(p));
    }
    if (!plans.length) grid.appendChild(UI.el('div', { class: 'empty', style: 'grid-column:1/-1' }, [UI.el('h4', { text: '还没有存钱计划' }), UI.el('p', { text: '为学跳舞、旅行、设备等目标开始存钱吧' })]));
    c.append(header, grid);
  }

  function planCard(p) {
    const pct = p.target > 0 ? Math.min(100, Math.round(p.saved / p.target * 100)) : 0;
    const done = pct >= 100;
    const remain = Math.max(0, p.target - p.saved);
    const card = UI.el('div', { class: `plan-card ${done ? 'done' : ''} ${p.archived ? 'archived' : ''}` }, [
      UI.el('div', { class: 'pc-head' }, [
        UI.el('div', { class: 'pc-ic', html: done ? UI.icons.check : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>' }),
        UI.el('div', { class: 'pc-title', text: p.name }),
        done ? UI.el('span', { class: 'pc-tag', text: '目标达成' }) : (p.archived ? UI.el('span', { class: 'pc-tag', text: '已归档' }) : null),
      ]),
      p.note ? UI.el('div', { class: 'muted', style: 'font-size:13px', text: p.note }) : null,
      UI.el('div', { class: 'pc-amounts' }, [
        UI.el('div', { class: 'pc-saved', html: '<span style="font-size:14px;color:var(--text-3);font-weight:500">¥</span>' + fmtMoney(p.saved) }),
        UI.el('div', { class: 'pc-target', html: `目标 ¥${fmtMoney(p.target)} · <span class="pct">${pct}%</span>` }),
      ]),
      UI.el('div', { class: 'plan-bar' }, [UI.el('div', { class: 'fill', style: { width: pct + '%' } })]),
      UI.el('div', { class: 'pc-foot' }, [
        UI.el('span', { text: p.deadline ? `截止 ${UI.D.fmtDate(p.deadline)}` : '无截止日期' }),
        UI.el('span', { text: done ? '已达成 🎉' : (remain > 0 ? `还差 ¥${fmtMoney(remain)}` : '') }),
      ]),
      UI.el('div', { class: 'pc-actions' }, [
        !p.archived ? UI.el('button', { class: 'btn btn-primary btn-sm', onclick: () => openDeposit(p.id), html: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>存入' }) : null,
        UI.el('button', { class: 'btn btn-ghost btn-sm', onclick: () => openPlanEditor(p.id), text: '编辑' }),
        !p.archived ? UI.el('button', { class: 'btn btn-ghost btn-sm', onclick: () => { Store.update('savingsPlans', p.id, { archived: true }); render(); UI.toast('已归档'); }, text: done ? '归档' : '归档' }) : UI.el('button', { class: 'btn btn-ghost btn-sm', onclick: () => { Store.update('savingsPlans', p.id, { archived: false }); render(); UI.toast('已恢复'); }, text: '恢复' }),
      ]),
    ]);
    return card;
  }

  function openDeposit(id) {
    const p = data().savingsPlans.find(x => x.id === id);
    const remain = Math.max(0, p.target - p.saved);
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      UI.el('div', { class: 'sum-card net', style: 'padding:18px' }, [
        UI.el('div', { class: 'sc-label', text: p.name }),
        UI.el('div', { class: 'sc-num', html: `<span class="yuan">¥</span>${fmtMoney(p.saved)} / ${fmtMoney(p.target)}` }),
        UI.el('div', { class: 'sc-sub', text: `还差 ¥${fmtMoney(remain)} 达成目标` }),
      ]),
      field('存入金额', UI.el('input', { class: 'input', type: 'number', step: '0.01', id: 'dpAmt', value: remain, placeholder: '0.00' })),
      field('资金来源账户（可选，会从该账户扣款）', select('dpAcct', [['', '不关联账户（仅记录存钱计划）'], ...data().accounts.map(a => [a.id, a.name])], '')),
      field('备注', UI.el('input', { class: 'input', id: 'dpNote', placeholder: '选填' })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-primary', text: '存入', onclick: () => {
        const amt = parseFloat(document.getElementById('dpAmt').value);
        if (!amt || amt <= 0) { UI.toast('请输入有效金额'); return; }
        const newSaved = p.saved + amt;
        Store.update('savingsPlans', id, { saved: newSaved });
        // 关联账户扣款
        const acctId = document.getElementById('dpAcct').value;
        if (acctId) {
          const a = data().accounts.find(x => x.id === acctId);
          if (a) { a.balance -= amt; Store.save(); }
          // 同时生成一笔转账记录
          Store.add('transactions', { id: Store.uid('tx'), type: 'expense', account: acctId, amount: amt, category: '存钱计划', note: `存入「${p.name}」`, date: new Date().toISOString(), image: null });
        }
        UI.closeModal(); render();
        if (newSaved >= p.target) UI.toast('🎉 目标达成！');
        else UI.toast('已存入');
      } }),
    ]);
    UI.modal({ title: '存入资金', body, foot });
  }

  function openPlanEditor(id) {
    const p = id ? data().savingsPlans.find(x => x.id === id) : null;
    const body = UI.el('div', { class: 'flex col gap-4' }, [
      field('计划名称', UI.el('input', { class: 'input', id: 'plName', value: p?.name || '', placeholder: '如：存钱学跳舞' })),
      UI.el('div', { class: 'flex gap-3' }, [
        field('目标金额', UI.el('input', { class: 'input', type: 'number', step: '0.01', id: 'plTarget', value: p?.target || '' })),
        field('已存金额', UI.el('input', { class: 'input', type: 'number', step: '0.01', id: 'plSaved', value: p?.saved || 0 })),
      ]),
      field('目标截止日期（可选）', UI.el('input', { class: 'input', type: 'date', id: 'plDl', value: p?.deadline || '' })),
      field('备注', UI.el('input', { class: 'input', id: 'plNote', value: p?.note || '' })),
    ]);
    const foot = UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, [
      id ? UI.el('button', { class: 'btn btn-danger', onclick: () => { Store.remove('savingsPlans', id); UI.closeModal(); render(); UI.toast('已删除计划'); }, text: '删除' }) : null,
      UI.el('div', { style: 'flex:1' }),
      UI.el('button', { class: 'btn btn-ghost', onclick: UI.closeModal, text: '取消' }),
      UI.el('button', { class: 'btn btn-primary', text: '保存', onclick: () => {
        const name = document.getElementById('plName').value.trim();
        if (!name) { UI.toast('请输入计划名称'); return; }
        const patch = {
          name,
          target: parseFloat(document.getElementById('plTarget').value) || 0,
          saved: parseFloat(document.getElementById('plSaved').value) || 0,
          deadline: document.getElementById('plDl').value || null,
          note: document.getElementById('plNote').value,
        };
        if (id) Store.update('savingsPlans', id, patch);
        else Store.add('savingsPlans', { id: Store.uid('sp'), archived: false, ...patch });
        UI.closeModal(); render(); UI.toast('已保存计划');
      } }),
    ]);
    UI.modal({ title: id ? '编辑存钱计划' : '新建存钱计划', body, foot });
  }

  // ---------- 工具 ----------
  function field(label, input) { return UI.el('div', { class: 'field' }, [UI.el('label', { text: label }), input]); }
  function selectEl(id, opts, val, onchange) {
    const s = UI.el('select', { class: 'select', id, onchange: onchange ? (e) => onchange(e.target.value) : null });
    for (const o of opts) {
      const [v, t] = Array.isArray(o) ? o : [o, o];
      s.appendChild(UI.el('option', { value: v, text: t, ...(v === val ? { selected: '' } : {}) }));
    }
    return s;
  }
  function select(id, opts, val) { return selectEl(id, opts, val); }
  function colorSwatches(active, id) {
    const colors = ['#1dd1a1', '#54a0ff', '#ff9f43', '#a55eea', '#5f7bff', '#ff6b6b', '#ff7fb6', '#8a8f9c'];
    const wrap = UI.el('div', { class: 'color-swatches', id });
    for (const hex of colors) {
      const s = UI.el('div', { class: `swatch ${hex === active ? 'active' : ''}`, dataset: { color: hex }, style: { background: hex } });
      s.onclick = () => { wrap.querySelectorAll('.swatch').forEach(x => x.classList.remove('active')); s.classList.add('active'); };
      wrap.appendChild(s);
    }
    return wrap;
  }
  function fmtMoney(n) {
    const v = Math.abs(n);
    return v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  return { init, render, openTxEditor, openPlanEditor, openAccountEditor, openDeposit, get state() { return state; }, set state(v) { Object.assign(state, v); } };
})();
