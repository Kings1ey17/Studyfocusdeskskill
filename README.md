# Studyfocusdeskskill

> 纯简体中文、烟色磨砂液态玻璃 + 影棚级 1:1 真实透视书桌的本地桌面端学习工作台 · Local-first Tauri v2 + React 19 Study Desk & Pomodoro Workbench

基于 **React 19 + TypeScript + Tauri v2 + Tailwind CSS v4 + Zustand + Radix UI** 构建，融合 **Apple Liquid Glass** 烟色磨砂材质、**GlassBoard** 大面板与全局透明度/模糊度控制、**Flocus** 固定中轴沉浸专注、**影棚实拍 + PBR 光线追踪 3D 书桌物件** 以及 **Pomofocus** 任务聚焦效率。

## 核心特性

- **单一极致烟色磨砂玻璃（Smoked Frosted Glass）**
  - 精修唯一一款中性烟色磨砂材质（云母微噪点 + 细腻边缘高光 + 柔和景深阴影），并移植 GlassBoard 的全局 **模糊度 / 玻璃浓度 / 边缘高光强度** 联动调节。
  - 亮暗 5 套自然风光窗景下普通文字均保持 **WCAG >= 4.5:1** 高对比度。
- **建筑感窗景衔接 + 影棚实拍/光线追踪 3D 书桌**
  - **窗框与窗檐**：顶部内凹窗檐、深腔侧向窗框立柱、柔和玻璃反光与水平护栏细线，配合 **凹入式 22px 窗台板 + 8px 暗缝**，自然过渡窗外自然风光与室内桌面。
  - **5 套窗景 + 5 款桌板 + 2 款 3D 透视桌垫**：内置晨雾阿尔卑斯、京都雨后竹庭、落日海岸悬崖、北欧冬日雪林、暮春樱花湖畔；默认 **哑光炭黑桌板 + 3mm 羊毛毡 3D 透视桌垫**（可切换深胡桃木、浅橡木、奶油岩板、雾面纯白及缝线炭黑皮垫），全部在初始 DOM 预挂载并支持无闪烁交叉淡化。
  - **实拍 + C++ PBR 光追物件（三层前后景透视）**：
    - 实拍抠图：75% 矮轴机械键盘、哑光黑黄铜关节建筑师台灯、黑叶芋氟纹陶瓷盆栽、亚麻精装参考书、工业铝木黑胶唱片机、钛灰保温杯、胡桃木黄铜笔座、琥珀玻璃香薰蜡烛。
    - PBR 光线追踪（Snell 折射 / Fresnel / GGX 金属反射）：高硼硅玻璃水杯 + 月牙光学焦散光斑、拉丝银色无线鼠标、烟色亚克力笔筒、日系粗陶茶杯、棱纹冰抹茶、北欧雕塑小猫。
  - **悬浮线性挂灯与实时显示器**：灵感源自极简工作室顶置长条挂灯，显示器屏幕实时呈现本机时间 `HH:MM:SS`、精准阶段状态（专注中 / 短休中 / 长休中 / 已暂停 / 待机）及 **预计完成/结束时间**。
- **固定中轴沉浸专注模式 & 仿 Apple 专注策略**
  - 点击「开始专注」后，左侧浮动任务台、右上工具胶囊与主钟次要控件自然淡出，**时钟与电脑保持固定中轴（实测位移 0px）**，主按钮位置稳定不变。
  - 重复点击当前已选专注模式不会重置计时；支持倒计时与正计时双模，预设 4 档专注策略并支持自定义白名单拦截、饮水静默与窗景压暗。
- **GlassBoard「大面板」与任务台**
  - 实时搜索、分类计数标签、应用与学习文件夹分组网格、**一键创建与启动学习工作区**，右下角内置实时 **玻璃浓度** 滑块。
  - 左侧浮动任务台整合首页书桌、专注模式、日历与仿 Apple 提醒事项、App 连接口与本地学习文件夹。
- **克制的桌面物件互动**
  - **水杯**：点击记录喝水仅在杯口弹出局部 `+1 · X/Y` 轻提示，无全局遮挡 Toast。
  - **笔座 / 笔筒**：点击弹出锚定速记浮层（完全避开显示器时间区），回车保存至「桌面速记」，一键跳转思维导图（`@xyflow/react`）、自由绘图（`@excalidraw/excalidraw`）与完整 Markdown 笔记。
  - **三地世界时钟**：深色阳极氧化 OLED 底座，支持模拟 / 翻页 / 数字样式与自定义时区。
- **离线白噪音、诚实统计空态与扩展中心**
  - 7 大官方可插拔扩展模块（家具工坊、世界时钟、笔盒工作室、饮水与 20-20-20 护眼守护、离线 Web Audio 白噪音混音台、专注热力图统计、`Cmd/Ctrl+K` 快捷指令面板）。

## 设计与参考

- **设计系统规范**：[`DESIGN.md`](./DESIGN.md)
- **技术栈**：React 19、TypeScript、Tauri v2、Tailwind CSS v4、Zustand、Radix UI、Lucide React、`@xyflow/react`、`@excalidraw/excalidraw`

## 本地开发与验证

```bash
pnpm install
pnpm dev

pnpm typecheck
pnpm test
pnpm build

cd src-tauri && cargo check
pnpm tauri dev
pnpm tauri build
```

## 扩展开发

阅读 [`docs/EXTENSION_SDK.md`](./docs/EXTENSION_SDK.md) 查看扩展清单字段与导入流程，示例模板见 [`extensions-template/sample-extension.json`](./extensions-template/sample-extension.json)。

## License

MIT
