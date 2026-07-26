# Z的工作台 · ZZ Workbench

一款为自媒体创作者设计的个人工作台桌面应用，复刻苹果 iOS 原生「日历、提醒事项、图书、钱包」视觉风格：柔和圆角、低饱和配色、极简界面、毛玻璃效果、Inter 无衬线字体，支持浅色 / 深色模式。

## 五大模块

| 模块 | 功能 |
|------|------|
| 日历 & 待办 | 日/周/月/年视图、滚轮缩放、日历事件与待办融合、拖拽调整日期、颜色标签 |
| 项目时间轴 | 甘特图、两级项目层级、状态色块、今日时间线、Deadline 警示 |
| 每日 & 热点 | 每日任务打卡、抖音热点模拟抓取、内容复盘库、灵感素材库 |
| 读书笔记 | 书架视图、三段式笔记模板、阅读时长统计、阅读热力日历 |
| 资产管理 | 资产总览 / 负债 / 净资产、多账户记账、收支转账、图片凭证、存钱目标计划 |

## 数据存储

所有数据优先保存在本地 `localStorage`，刷新不丢失。代码中已预留 `CloudSync` 适配器，后续可接入云端同步。

## 桌面端安装

### Linux（已打包）

- **AppImage**：`release/Z的工作台-1.0.0.AppImage`
  ```bash
  chmod +x "release/Z的工作台-1.0.0.AppImage"
  ./"release/Z的工作台-1.0.0.AppImage"
  ```
- **deb 安装包**：`release/z-workbench_1.0.0_amd64.deb`
  ```bash
  sudo dpkg -i release/z-workbench_1.0.0_amd64.deb
  ```
- **绿色运行目录**：`release/linux-unpacked/`
  ```bash
  ./release/linux-unpacked/z-workbench --no-sandbox
  ```

### macOS / Windows（需自行打包）

项目已配置 `electron-builder`，在对应系统上执行：

```bash
cd zz-workbench
npm install
npm run dist:mac   # macOS
npm run dist:win   # Windows
```

## 开发运行

```bash
cd zz-workbench
npm install
npm start          # 启动 Electron
# 或直接用浏览器打开 index.html
```

## 快捷键

- `⌘/Ctrl + K`：全局搜索
- `⌘/Ctrl + N`：新建
- `Esc`：关闭弹窗 / 抽屉
- 日历月视图：`Ctrl/Cmd + 滚轮` 缩放

## 文件结构

```
zz-workbench/
├── index.html          # 应用入口
├── styles/             # CSS 设计系统与各模块样式
├── js/                 # 业务逻辑
│   ├── store.js        # 本地存储 + 数据模型
│   ├── ui.js           # UI 工具 / 日期 / 弹窗
│   ├── app.js          # 路由 / 主题 / 搜索
│   ├── calendar.js     # 日历 + 待办
│   ├── gantt.js        # 项目时间轴
│   ├── dash.js         # 每日任务 / 热点 / 复盘
│   ├── books.js        # 读书笔记
│   └── finance.js      # 资产管理 + 存钱计划
├── electron/           # Electron 主进程 / 预加载脚本
├── assets/             # 应用图标
├── package.json        # Electron 打包配置
└── release/            # 已构建的桌面应用
```

## 备注

- 抖音热点抓取当前使用模拟数据兜底，代码中已预留手动录入与刷新开关，后续可替换为真实爬虫 / 接口。
- 图片凭证使用 base64 本地存储，大图片会占用较多 localStorage 空间，后续建议接入本地文件系统或云存储。
