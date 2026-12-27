# Studyfocusdeskskill

> 液态玻璃 + 磨砂质感的本地桌面端学习工作台 · Local-first Liquid Glass 2.5D Study Desk & Pomodoro Workbench

Built with **Tauri v2 (Rust) + React 19 + TypeScript + Tailwind CSS v4**, crafted with **Apple macOS 26 Tahoe Liquid Glass** aesthetics and **`ibelick/skills`** design engineering discipline.

## ✨ 核心特性 (Key Features)

- **窗外自然风光 + 2.5D 治愈书桌**
  - 内置 5 套高清定制自然风光窗景壁纸（晨雾阿尔卑斯、京都雨后竹庭、落日海岸悬崖、北欧冬日雪林、暮春樱花湖畔）+ **本地图片自定义上传**
  - 4 款建筑感窗框（日式原木 / 极简黑框 / 法式拱窗 / 无框全景）+ 4 款桌板材质（浅橡木 / 胡桃木 / 奶油岩板 / 哑光白）
  - 桌上的 **电脑实时显示本机精确时间 `HH:MM:SS` 与专注模式状态**（4 款电脑外观可换）
- **水杯自适应饮水提醒动效 (`hydration-guard`)**
  - 透明玻璃杯 / 冰抹茶杯：液面涟漪 + 细密气泡上浮 + 杯壁冷露微光
  - 日式陶瓷热茶杯：杯口袅袅升腾柔和白雾
  - 极简磨砂保温杯：柔和暖光呼吸光环
  - 点击水杯触发「喝一口」水位下降动画、可选 Web Audio 清脆水滴声并记录今日饮水进度；支持自定义提醒间隔/关闭及 20-20-20 护眼提醒
- **中央磨砂液态玻璃专注时钟 & 仿 Apple 专注模式**
  - 番茄钟（专注 / 短休 / 长休）+ 正计时双模，SVG 折射进度环 + `tabular-nums` 超清数字 + 当前任务绑定胶囊
  - 仿 iOS/macOS 专注策略：预设 4 档（深度专注 / 常规学习 / 轻度阅读 / 自由休息）+ 支持新建/编辑/删除自定义模式，控制 **App 白名单拦截、饮水提醒静默级别、通知静音、沉浸收起侧栏、窗景压暗与自动联动白噪音**
- **笔盒三合一灵感工作室 (`pen-box-studio`)**
  - 点击桌上笔盒一键进入：**思维导图 (`@xyflow/react`)** + **自由绘图白板 (`@excalidraw/excalidraw`)** + **Markdown 实时学习笔记**，支持一键保存导出到本地学习文件夹
- **左侧液态玻璃任务台**
  - 首页书桌 / 专注模式 / **日历与仿 Apple 提醒事项**（智能列表：今天 / 计划 / 全部 / 旗标 / 已完成 + 自定义清单 + 月历打点 + 一键设为当前番茄钟目标）
  - **App 连接口**：预置 Google / ChatGPT / Gemini / GitHub，支持增删任意网站或本地应用路径，原生直启并受专注模式白名单管控
  - **学习文件夹**：绑定本地文件夹，一键打开系统资源管理器或展开文件速览抽屉
- **扩展中心 & 标准插件 SDK (`docs/EXTENSION_SDK.md`)**
  - 7 大官方可插拔扩展模块（自由启停）：家具摆件工坊、3 地区世界时钟、笔盒工作室、饮水与护眼守护、离线 Web Audio 白噪音混音台、专注热力图统计、`Cmd/Ctrl+K` 全局快捷指令面板
  - 支持导入自定义 JSON 扩展清单，仓库提供 `extensions-template/` 开发模板

## 🏗️ 设计与开源参考 (Design & References)

- **UI 与动效工程规范**：[`DESIGN.md`](./DESIGN.md)（提炼自 [`ibelick/skills`](https://github.com/ibelick/skills) 的 `baseline-ui`、`fixing-motion-performance`、`fixing-accessibility`）
- **核心开源组件**：`@xyflow/react` (MIT)、`@excalidraw/excalidraw` (MIT)、Radix UI、Zustand、Lucide React、Tauri v2
- **材质与审美灵感**：Apple Liquid Glass HIG、Awwwards Liquid Glass UI、`Splode/pomotroid`、`RoderickQiu/wnr`

## 🚀 本地运行与打包 (Development & Desktop Build)

### 环境要求
- Node.js 20+ 与 pnpm
- （可选，用于打包原生桌面端）Rust 1.80+ 与 Tauri v2 平台依赖

### 前端预览模式
```bash
pnpm install
pnpm dev
```

### 运行检查与单元测试
```bash
pnpm typecheck
pnpm test
pnpm build
```

### Tauri v2 原生桌面端开发与打包
```bash
# 桌面端实时开发
pnpm tauri dev

# 打包当前平台安装包 (.dmg / .exe / .msi / .AppImage / .deb)
pnpm tauri build
```

> Linux 打包前需安装系统依赖：`libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev libayatana-appindicator3-dev pkg-config libssl-dev`。

## 🧩 扩展开发

阅读 [`docs/EXTENSION_SDK.md`](./docs/EXTENSION_SDK.md) 查看扩展清单字段、插槽机制与导入流程，示例模板见 [`extensions-template/sample-extension.json`](./extensions-template/sample-extension.json)。

## License

MIT
