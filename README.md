# Studyfocusdeskskill

> 纯简体中文、烟色磨砂液态玻璃质感的本地桌面端学习工作台 · Local-first Tauri v2 + React 19 Study Desk & Pomodoro Workbench

基于 **React 19 + TypeScript + Tauri v2 + Tailwind CSS v4 + Zustand + Radix UI** 构建，融合 **Apple Liquid Glass** 烟色磨砂材质、**GlassBoard** 大面板与全局透明度/模糊度控制、**Flocus** 固定中轴沉浸专注、**Spirit City** 真实书桌物件互动以及 **Pomofocus** 任务聚焦效率。

## 核心特性

- **单一极致烟色磨砂玻璃（Smoked Frosted Glass）**
  - 聚焦打磨唯一一款中性烟色磨砂材质（云母微噪点 + 细腻边缘高光 + 柔和景深阴影），并移植 GlassBoard 的全局 **模糊度 / 玻璃浓度 / 边缘高光强度** 联动调节。
  - 在亮暗 5 套自然风光窗景下均保持高对比度可读性。
- **1:1 真实感 2.5D 书桌与窗外自然风光**
  - 内置 5 套高清自然风光窗景（晨雾阿尔卑斯、京都雨后竹庭、落日海岸悬崖、北欧冬日雪林、暮春樱花湖畔）+ 本地图片上传；预设壁纸预挂载至 DOM，采用纯 CSS `opacity` 平滑交叉淡化，无闪烁切换。
  - 4 款建筑感窗框（极简黑框 / 日式原木 / 法式拱窗 / 无框全景）、4 款实拍桌板材质（胡桃木 / 浅橡木 / 奶油岩板 / 哑光白）及 **羊毛毡 / 炭黑皮革 2.5D 透视桌垫**。
  - 统一左上天光 + 左侧 3200K 台灯光源与双层阴影（接触阴影 + 投射阴影）；开关台灯实时联动桌面暖光池、桌垫掠射光与显示器/水杯/笔盒边缘高光。
  - **Studio Display / 双屏 / 复古 / 银色笔记本**：配备拉丝铝屏幕挂灯、胡桃木增高架、机械键盘与银色鼠标；屏幕实时显示本机时间 `HH:MM:SS`、精准阶段状态（专注中 / 短休中 / 长休中 / 已暂停 / 待机）及 **预计完成/结束时间**。
- **固定中轴沉浸专注模式 & 仿 Apple 专注策略**
  - 点击「开始专注」后，左侧浮动任务台、右上工具胶囊与主钟次要控件通过 `opacity` 自然淡出，**时钟与电脑保持固定中轴（实测位移 0px）**，主按钮位置稳定不变。
  - 重复点击当前已选专注模式不会重置正在进行的计时；支持倒计时（专注 / 短休 / 长休）与正计时双模。
  - 预设 4 档专注策略（深度专注 / 常规学习 / 轻度阅读 / 自由休息）并支持自定义，控制 App 白名单拦截、饮水提醒静默级别、通知静音、窗景压暗与自动白噪音。
- **GlassBoard「大面板」与任务台**
  - 仿 GlassBoard 大面板弹窗（Launchpad）：实时搜索、分类计数标签、应用与学习文件夹分组网格、**一键创建与启动学习工作区**，右下角内置实时 **玻璃浓度** 滑块。
  - 左侧浮动任务台整合首页书桌、专注模式、日历与仿 Apple 提醒事项（无按钮回车快速添加待办）、App 连接口与本地学习文件夹。
- **克制的桌面物件互动**
  - **水杯**：独立木质杯垫 + 光学水色/蒸汽动效，点击记录喝水后仅在杯口弹出局部 `+1 · X/Y` 轻提示，无全局遮挡 Toast。
  - **烟色亚克力笔盒**：点击弹出锚定速记浮层（避开显示器文字区），回车保存至「桌面速记」，一键跳转思维导图（`@xyflow/react`）、自由绘图（`@excalidraw/excalidraw`）与完整 Markdown 笔记。
  - **三地世界时钟**：深烟熏底座，支持模拟 / 翻页 / 数字样式与自定义时区。
- **离线白噪音、专注统计与扩展中心**
  - 7 大官方可插拔扩展模块（家具工坊、世界时钟、笔盒工作室、饮水与 20-20-20 护眼守护、离线 Web Audio 白噪音混音台、专注热力图统计、`Cmd/Ctrl+K` 快捷指令面板）。
  - 统计页默认保持诚实空态，无预设示例数据污染；提供独立的演示数据加载与一键清除入口，且导出数据时自动排除演示记录。

## 设计与参考

- **设计系统规范**：[`DESIGN.md`](./DESIGN.md)
- **风格与功能参考**：Apple Liquid Glass、GlassBoard (`llm147369/GlassBoard-Source` / `xinxiao1011/GlassBoard`)、Flocus、Spirit City、Pomofocus、`ibelick/skills`
- **技术栈**：React 19、TypeScript、Tauri v2、Tailwind CSS v4、Zustand、Radix UI、Lucide React、`@xyflow/react`、`@excalidraw/excalidraw`

## 本地开发与验证

```bash
# 安装依赖并启动前端预览
pnpm install
pnpm dev

# 类型检查、单元测试与生产构建
pnpm typecheck
pnpm test
pnpm build

# Rust / Tauri 检查与桌面端开发打包
cd src-tauri && cargo check
pnpm tauri dev
pnpm tauri build
```

> Linux 下编译 Tauri v2 原生应用前需安装：`libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev libayatana-appindicator3-dev pkg-config libssl-dev`。

## 扩展开发

阅读 [`docs/EXTENSION_SDK.md`](./docs/EXTENSION_SDK.md) 查看扩展清单字段、插槽机制与导入流程，示例模板见 [`extensions-template/sample-extension.json`](./extensions-template/sample-extension.json)。

## License

MIT
