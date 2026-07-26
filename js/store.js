/* ============================================================
   store.js · 数据存储层
   - 本地持久化（localStorage）
   - 预留云同步接口（CloudSyncAdapter，默认 no-op）
   - 统一的数据模型与 CRUD
   ============================================================ */

const Store = (() => {
  const KEY = 'zz-workbench-v1';
  const VERSION = 1;

  // 默认数据模型
  function seed() {
    const today = new Date();
    const iso = (d) => d.toISOString().slice(0, 10);
    const at = (h, m = 0) => { const d = new Date(today); d.setHours(h, m, 0, 0); return d.toISOString(); };
    const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };

    return {
      _meta: { version: VERSION, createdAt: Date.now() },
      // 日历事件
      events: [
        { id: 'e1', title: '美妆脚本头脑风暴', start: at(10), end: at(11, 30), allDay: false, color: 'purple', repeat: 'none', note: '秋季新品试色方向', reminder: 15 },
        { id: 'e2', title: '外景拍摄 · 秋日枫叶主题', start: at(14), end: at(18), allDay: false, color: 'orange', repeat: 'none', note: '带反光板与补光灯', reminder: 60 },
        { id: 'e3', title: '健身房训练', start: at(19, 30), end: at(20, 30), allDay: false, color: 'green', repeat: 'weekly', note: '腿臀日', reminder: 0 },
        { id: 'e4', title: '团队周会', start: at(9), end: at(9, 45), allDay: false, color: 'blue', repeat: 'weekly', note: '', reminder: 10 },
        { id: 'e5', title: '《创作聊斋》共读', start: at(21), end: at(22), allDay: false, color: 'teal', repeat: 'daily', note: '每晚1小时', reminder: 0 },
        { id: 'e6', title: '全天 · 上海美妆展会', start: addDays(2) + 'T00:00', end: addDays(2) + 'T23:59', allDay: true, color: 'pink', repeat: 'none', note: '收集新品趋势素材', reminder: 540 },
      ],
      // 待办（提醒事项）
      todos: [
        { id: 't1', title: '剪辑「秋日枫叶妆」成片', dueDate: addDays(1), done: false, note: '加字幕与BGM', color: 'orange', hasDue: true },
        { id: 't2', title: '回复品牌方合作邮件', dueDate: iso(today), done: false, note: '3封待回', color: 'red', hasDue: true },
        { id: 't3', title: '采购新补光灯', dueDate: null, done: false, note: '对比神牛/爱图仕', color: 'gray', hasDue: false },
        { id: 't4', title: '整理本月粉丝评论 Top10', dueDate: null, done: false, note: '用于下期选题', color: 'blue', hasDue: false },
        { id: 't5', title: '发布「日常通勤妆」视频', dueDate: addDays(3), done: false, note: '晚8点黄金档', color: 'purple', hasDue: true },
        { id: 't6', title: '本月数据复盘报告', dueDate: addDays(5), done: false, note: '', color: 'indigo', hasDue: true },
        { id: 't7', title: '读完《影响力》第3章', dueDate: iso(today), done: true, note: '', color: 'teal', hasDue: true },
      ],
      // 甘特项目
      projects: [
        { id: 'p1', name: '美妆自媒体账号', expanded: true, level: 1, parentId: null },
        { id: 'p2', name: '脚本策划', expanded: true, level: 2, parentId: 'p1' },
        { id: 'p3', name: '外景拍摄', expanded: true, level: 2, parentId: 'p1' },
        { id: 'p4', name: '视频剪辑', expanded: true, level: 2, parentId: 'p1' },
        { id: 'p5', name: '封面制作', expanded: true, level: 2, parentId: 'p1' },
        { id: 'p6', name: '发布运营', expanded: true, level: 2, parentId: 'p1' },
        { id: 'p7', name: '内容复盘', expanded: true, level: 2, parentId: 'p1' },
        { id: 'p8', name: '穿搭账号孵化', expanded: true, level: 1, parentId: null },
        { id: 'p9', name: '人设定位', expanded: true, level: 2, parentId: 'p8' },
        { id: 'p10', name: '首期内容', expanded: true, level: 2, parentId: 'p8' },
      ],
      ganttTasks: [
        { id: 'g1', projectId: 'p2', title: '秋季主题选题会', start: addDays(-2), end: addDays(1), deadline: addDays(1), status: 'progress', note: '输出5个脚本方向' },
        { id: 'g2', projectId: 'p3', title: '枫叶外景拍摄', start: addDays(0), end: addDays(0), deadline: addDays(0), status: 'progress', note: '已拍6条素材' },
        { id: 'g3', projectId: 'p4', title: '枫叶妆成片剪辑', start: addDays(1), end: addDays(4), deadline: addDays(4), status: 'not-started', note: '' },
        { id: 'g4', projectId: 'p5', title: '封面设计与AB测试', start: addDays(4), end: addDays(6), deadline: addDays(6), status: 'not-started', note: '3版封面' },
        { id: 'g5', projectId: 'p6', title: '发布与数据监测', start: addDays(6), end: addDays(13), deadline: addDays(13), status: 'not-started', note: '' },
        { id: 'g6', projectId: 'p7', title: '本周内容复盘', start: addDays(13), end: addDays(15), deadline: addDays(15), status: 'not-started', note: '' },
        { id: 'g7', projectId: 'p2', title: '通勤妆脚本', start: addDays(-5), end: addDays(-3), deadline: addDays(-3), status: 'done', note: '已发布' },
        { id: 'g8', projectId: 'p9', title: '人设调研与定位', start: addDays(-3), end: addDays(2), deadline: addDays(2), status: 'progress', note: '' },
        { id: 'g9', projectId: 'p10', title: '首期穿搭视频策划', start: addDays(3), end: addDays(8), deadline: addDays(8), status: 'not-started', note: '' },
      ],
      // 每日任务（按日期隔离）
      dailyTasks: (() => {
        const t = iso(today);
        return {
          [t]: [
            { id: 'd1', name: '健身', done: true, est: 60, note: '臀腿训练', builtin: true },
            { id: 'd2', name: '阅读', done: false, est: 30, note: '《影响力》', builtin: true },
            { id: 'd3', name: '回复评论', done: false, est: 20, note: '', builtin: false },
            { id: 'd4', name: '剪辑1小时', done: false, est: 60, note: '枫叶妆', builtin: false },
          ]
        };
      })(),
      // 抖音热点（模拟数据兜底）
      hotspots: [
        { id: 'h1', date: iso(today), track: '美妆', title: '清透底妆「妈生皮」教程｜手残党也能学会', tags: ['清透底妆', '新手教程', '妈生皮'], likes: 128000, collects: 89000, idea: '将「妈生皮」概念嫁接到日常通勤场景，强调5分钟出门妆', thumb: 'linear-gradient(135deg,#ff9f43,#ff6b6b)' },
        { id: 'h2', date: iso(today), track: '美妆', title: '秋季枫叶眼妆｜一学就会的消肿画法', tags: ['枫叶眼妆', '消肿', '秋季'], likes: 96000, collects: 72000, idea: '配合户外枫叶实景拍摄，氛围感拉满', thumb: 'linear-gradient(135deg,#a55eea,#ff7fb6)' },
        { id: 'h3', date: iso(today), track: '穿搭', title: '微胖女孩秋冬穿搭｜显瘦10斤的秘密', tags: ['微胖穿搭', '显瘦', '秋冬'], likes: 210000, collects: 156000, idea: '改造为「梨形身材通勤穿搭」垂直细分', thumb: 'linear-gradient(135deg,#54a0ff,#5f7bff)' },
        { id: 'h4', date: iso(today), track: '穿搭', title: '一衣多穿｜白衬衫的7种穿法', tags: ['一衣多穿', '白衬衫', '极简'], likes: 88000, collects: 94000, idea: '结合职场场景，做「周一到周日不重样」', thumb: 'linear-gradient(135deg,#1dd1a1,#54d3c0)' },
        { id: 'h5', date: iso(today), track: '人像拍照', title: '手机人像｜夕阳逆光氛围感大片', tags: ['夕阳', '逆光', '氛围感'], likes: 152000, collects: 110000, idea: '结合美妆账号做「妆造+拍摄」一条龙教程', thumb: 'linear-gradient(135deg,#ff9f43,#feca57)' },
        { id: 'h6', date: iso(today), track: '人像拍照', title: '室内自拍9宫格pose｜告别僵硬', tags: ['自拍', 'pose', '室内'], likes: 73000, collects: 58000, idea: '针对妆容展示设计专属自拍pose库', thumb: 'linear-gradient(135deg,#a55eea,#5f7bff)' },
        { id: 'h7', date: iso(today), track: '照片修图', title: '醒图「冷白皮」调色公式｜一键复制', tags: ['冷白皮', '调色', '醒图'], likes: 305000, collects: 240000, idea: '做「不同妆容对应的修图参数包」', thumb: 'linear-gradient(135deg,#54d3c0,#1dd1a1)' },
        { id: 'h8', date: iso(today), track: '照片修图', title: '废片拯救｜模糊照片变大片', tags: ['废片拯救', '清晰度', '修复'], likes: 64000, collects: 51000, idea: '系列化「粉丝投稿废片改造」互动选题', thumb: 'linear-gradient(135deg,#ff7fb6,#a55eea)' },
      ],
      // 内容复盘
      reviews: [
        { id: 'r1', title: '日常通勤妆｜5分钟出门', date: addDays(-3), plays: 86000, likes: 12000, collects: 8900, comments: 540, pros: '节奏快、痛点准、封面信息密度高', cons: '后半段产品露出略生硬，3秒跳出率上升', plan: '产品植入用「不经意特写」替代口播', tags: ['通勤妆', '快节奏'] },
        { id: 'r2', title: '枫叶眼妆教程', date: addDays(-7), plays: 54000, likes: 7800, collects: 6200, comments: 320, pros: '氛围感强，完播率高', cons: '标题缺少关键词，搜索流量低', plan: '标题加入「秋季」「消肿」等搜索词', tags: ['眼妆', '氛围感'] },
      ],
      // 灵感素材库
      inspirations: [
        { id: 'i1', type: '文案', body: '「不是我化了妆，是妆容点亮了我的日常」', tags: ['金句', '开场'] },
        { id: 'i2', type: '镜头', body: '产品特写 + 指腹打圈晕染慢动作，突出质地', tags: ['特写', '转场'] },
        { id: 'i3', type: '封面', body: '左右对比图：素颜 vs 妆后，加粗大字标题', tags: ['对比图', '高点击'] },
      ],
      // 读书笔记
      books: [
        { id: 'b1', title: '影响力', author: '罗伯特·西奥迪尼', status: 'reading', cover: 'linear-gradient(135deg,#5f7bff,#a55eea)', summary: '系统阐述影响他人的六大原则：互惠、承诺一致、社会认同、喜好、权威、稀缺。', viewpoint: '「人们倾向于在请求前后给予一点好处，互惠原则会让人产生回报义务感。」', insight: '可应用于内容创作中的「先提供价值再引导关注」结构，每期视频先输出干货再软性植入。', sessions: [
          { date: iso(today), minutes: 45 },
          { date: addDays(-1), minutes: 30 },
          { date: addDays(-2), minutes: 60 },
        ] },
        { id: 'b2', title: '创作聊斋', author: '张佳玮', status: 'done', cover: 'linear-gradient(135deg,#ff9f43,#ff6b6b)', summary: '以聊斋笔法谈创作心法，从灵感捕捉到文本打磨的随笔集。', viewpoint: '「好故事不是编出来的，是从生活缝隙里漏出来的。」', insight: '建立「生活碎片本」，每天记录3个真实细节作为创作素材库。', sessions: [
          { date: addDays(-10), minutes: 40 },
          { date: addDays(-11), minutes: 50 },
        ] },
        { id: 'b3', title: '心流', author: '米哈里·契克森米哈赖', status: 'want', cover: 'linear-gradient(135deg,#1dd1a1,#54d3c0)', summary: '', viewpoint: '', insight: '', sessions: [] },
      ],
      // 设置
      settings: {
        theme: 'light',
        showTodoOnCal: true,
        calZoom: 2,
        dlThreshold: 3,
        autoFetchHot: true,
      },
      // 模块5：资产账户
      accounts: [
        { id: 'ac1', name: '微信钱包', type: 'wechat', balance: 8420.50, include: true, color: '#1dd1a1' },
        { id: 'ac2', name: '支付宝', type: 'alipay', balance: 15680.00, include: true, color: '#54a0ff' },
        { id: 'ac3', name: '小荷包', type: 'piggy', balance: 3200.00, include: true, color: '#ff9f43' },
        { id: 'ac4', name: '招商银行 储蓄卡', type: 'bank', balance: 48600.00, include: true, color: '#a55eea' },
        { id: 'ac5', name: '建设银行 工资卡', type: 'bank', balance: 12300.00, include: true, color: '#5f7bff' },
        { id: 'ac6', name: '零钱罐', type: 'exclude', balance: 580.00, include: false, color: '#8a8f9c' },
        // 信用卡（负债示例）
        { id: 'ac7', name: '招行信用卡', type: 'credit', balance: -3260.00, include: true, color: '#ff6b6b' },
      ],
      // 收支记录
      transactions: [
        { id: 'tx1', type: 'income', account: 'ac5', amount: 8000, category: '工资收入', note: '本月工资', date: addDays(-2) + 'T09:00', image: null },
        { id: 'tx2', type: 'expense', account: 'ac1', amount: 158, category: '餐饮', note: '拍摄日工作餐', date: addDays(-1) + 'T12:30', image: null },
        { id: 'tx3', type: 'expense', account: 'ac2', amount: 899, category: '设备器材', note: '补光灯', date: iso(today) + 'T14:00', image: null },
        { id: 'tx4', type: 'income', account: 'ac4', amount: 3500, category: '广告合作', note: '美妆品牌软广', date: iso(today) + 'T10:00', image: null },
        { id: 'tx5', type: 'transfer', from: 'ac5', to: 'ac1', amount: 2000, category: '转账', note: '工资转零花', date: iso(today) + 'T18:00', image: null },
        { id: 'tx6', type: 'expense', account: 'ac7', amount: 680, category: '美妆护肤', note: '粉底液', date: iso(today) + 'T20:00', image: null },
      ],
      // 存钱目标计划
      savingsPlans: [
        { id: 'sp1', name: '存钱学跳舞', target: 5000, saved: 3200, deadline: addDays(40), archived: false, note: '爵士舞季卡' },
        { id: 'sp2', name: '存钱旅游', target: 12000, saved: 12000, deadline: addDays(60), archived: false, note: '云南10日' },
        { id: 'sp3', name: '购买拍摄设备', target: 8000, saved: 1500, deadline: addDays(90), archived: false, note: '微单+镜头' },
      ],
    };
  }

  let data = null;

  // ---------- IndexedDB 持久化层 ----------
  // iPad Safari「添加到主屏幕」模式下 localStorage 不稳，IndexedDB 持久且容量大。
  // 同时双写 localStorage 作为同步缓存，保证启动秒开。
  let idb = null;
  const IDB_NAME = 'zz-workbench-db';
  const IDB_STORE = 'kv';
  const IDB_KEY = 'data';

  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('IndexedDB 不可用')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function idbGet(db) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  function idbSet(db, value) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // 异步落盘到 IndexedDB（防抖）
  let saveTimer = null;
  function persistIDB() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        if (!idb) idb = await idbOpen();
        await idbSet(idb, data);
      } catch (e) {
        console.warn('IndexedDB 写入失败，已用 localStorage 兜底', e);
      }
    }, 250);
  }

  // 从 IndexedDB 异步校验/恢复数据
  async function syncFromIDB() {
    try {
      if (!idb) idb = await idbOpen();
      const stored = await idbGet(idb);
      if (stored) {
        // IndexedDB 数据较新则覆盖内存（合并新字段）
        const s = seed();
        let changed = false;
        for (const k of Object.keys(s)) {
          if (stored[k] === undefined) { stored[k] = s[k]; changed = true; }
        }
        data = stored;
        // 同步回 localStorage 缓存
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) {}
        if (changed) persistIDB();
        // 通知应用刷新界面（若已渲染）
        if (window.App && typeof App.refresh === 'function') App.refresh();
      } else {
        // IndexedDB 空，把当前 localStorage/种子数据写入
        persistIDB();
      }
    } catch (e) {
      console.warn('IndexedDB 读取失败，沿用 localStorage', e);
    }
  }

  function load() {
    // 同步优先用 localStorage 秒开
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        data = JSON.parse(raw);
        const s = seed();
        for (const k of Object.keys(s)) {
          if (data[k] === undefined) data[k] = s[k];
        }
      } else {
        data = seed();
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) {}
      }
    } catch (e) {
      console.error('localStorage 加载失败，重置为默认', e);
      data = seed();
    }
    // 异步用 IndexedDB 校验/恢复（不阻塞首屏）
    syncFromIDB();
    return data;
  }

  function save() {
    // 同步写 localStorage（缓存）
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('localStorage 写入失败', e);
    }
    // 异步落盘 IndexedDB（主存储）
    persistIDB();
    // 预留：云同步钩子
    CloudSync && CloudSync.onLocalChange && CloudSync.onLocalChange(data);
  }

  // 通用 ID 生成
  function uid(prefix = 'id') {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  // 对外 API
  return {
    init: load,
    get: () => data,
    save,
    uid,
    reset: () => { data = seed(); save(); return data; },
    // 各集合快捷方法
    collection(name) { return data[name]; },
    add(name, item) { data[name].push(item); save(); return item; },
    update(name, id, patch) {
      const i = data[name].findIndex(x => x.id === id);
      if (i >= 0) { data[name][i] = { ...data[name][i], ...patch }; save(); return data[name][i]; }
      return null;
    },
    remove(name, id) {
      data[name] = data[name].filter(x => x.id !== id);
      save();
    },
  };
})();

// 预留云同步适配器（默认不启用）
window.CloudSync = {
  enabled: false,
  onLocalChange(_data) { /* TODO: 接入云同步 API */ },
  async pull() { /* TODO */ },
  async push(_data) { /* TODO */ },
};
