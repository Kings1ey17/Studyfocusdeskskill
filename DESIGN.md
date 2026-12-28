# DESIGN.md — Studyfocusdeskskill 设计系统规范

> 融合 **Apple Liquid Glass（单款烟色磨砂玻璃）**、**GlassBoard（大面板与全局磨砂参数联动）**、**Flocus（固定中轴沉浸专注）**、**影棚实拍 + PBR 物理光线追踪 1:1 真实书桌** 与 **Pomofocus（高效任务聚焦）**，全站采用纯简体中文界面与本地优先架构。

## 1. 视觉原则

- **零玩具塑料感，真实影棚材质**：桌面与道具由 **15° 坐姿透视实拍资产（Hasselblad 风格影棚抠图 + 去白/黑边光晕）** 与 **C++ 多线程 PBR 光线追踪资产（Snell 折射 / Schlick Fresnel / Beer-Lambert 吸收 / GGX 金属微表面）** 共同构成，彻底淘汰平面卡通 SVG 摆件。
- **单一极致玻璃材质**：保留并精修唯一一款 **中性烟色磨砂玻璃（Smoked Frosted Glass）**，叠加细腻云母微噪点（Mica Noise Grain）、顶部镜面高光与柔和景深阴影。
- **建筑感窗景衔接**：顶部内凹 **窗檐（ceiling valance / soffit）** + 两侧深腔 **窗框立柱（jamb reveal）** + 玻璃幕墙淡反光与水平护栏细线 + **凹入式 22px 窗台板与 8px 暗缝**，自然分隔室外自然风光与室内桌面。
- **克制留白与可读性**：默认烟色浓度 `--glass-opacity: 0.60`，普通文字在亮暗 5 套窗景上均满足 **WCAG >= 4.5:1**；纯简体中文排版，无霓虹渐变与堆叠框。

## 2. 材质层级与 GlassBoard 全局联动参数

| 变量 / 层级 | 用途 | 模糊 | 背景浓度 | 边缘高光 |
| :--- | :--- | :--- | :--- | :--- |
| `--glass-blur` | 全局模糊度（设置可调 `12–36px`） | 默认 `24px` | — | — |
| `--glass-opacity` | 全局玻璃浓度（设置及「大面板」实时同步） | — | 默认 `0.60` | — |
| `--glass-edge-strength` | 全局边缘高光强度 | — | — | 默认 `1.0` |
| `clear` (`.lg-clear`) | 右上角工具胶囊、水杯局部提示 | `var(--glass-blur)` | `clamp(0.44, opacity*0.92, 0.80)` | `1px` 细腻顶/左高光 |
| `frosted` (`.lg-frosted`) | 中央烟色磨砂主钟、左侧任务台 | `var(--glass-blur)` | `clamp(0.48, opacity, 0.84)` | `1px` 镜面高光 + 云母噪点 + 可选折射 |
| `elevated` (`.lg-elevated`) | 大面板、笔盒工作室、快捷指令、弹窗、Toast | `var(--glass-blur)` | `clamp(0.78, opacity+0.24, 0.94)` | 清晰内高光 + 深景深阴影 |

## 3. 15° 坐姿透视 3 层景深书桌（`--desk-height: 276px / 228px`）

- **统一光源**：顶部悬浮 **5000K 拉丝银线性挂灯**（冷白柔和桌面光池）+ 左侧 **3100K 哑光黑黄铜关节建筑师台灯**（全幅暖光衰减，支持点击开关联动）+ 窗外天光 `--scene-tint` 实时洒向窗台板与桌板。
- **桌板与 3D 透视桌垫**：全量预挂载 5 款桌板（默认 **哑光炭黑 `desk_charcoal.jpg`**，可选深胡桃木/浅橡木/奶油岩板/雾面纯白）与 2 款真实 15° 透视透明底桌垫（**3mm 厚羊毛毡 `felt_mat_3d.png`**、**全粒面缝线炭黑皮垫 `leather_mat_3d.png`**），切换采用纯 CSS `opacity` 无闪烁过渡。
- **三层前后景空间排布**：
  - **后景排（`z-10`，跨过窗台暗缝融入下沿窗景）**：哑光黑建筑师台灯（`lamp_architect.png`）、黑叶芋陶瓷盆栽（`plant_alocasia.png`）、显示器与悬浮线性挂灯（实时显示本机时间、专注阶段及预计结束时间）、胡桃木黄铜笔座 / 烟色亚克力笔筒（`penbox_walnut.png` / `penbox_acrylic.png`）。
  - **中景排（`z-20`）**：阳极氧化深色 OLED 三地世界时钟底座、亚麻精装参考书（`books_stack.png`）、工业铝木黑胶唱片机（`turntable_metal.png`），可选琥珀玻璃香薰蜡烛（`candle_amber.png`）与北欧雕塑小猫（`cat_ceramic.png`）。
  - **前景排（`z-30`，紧贴用户视角、最深双层接触阴影）**：贴合羊毛毡桌垫的 75% 矮轴机械键盘（`keyboard_mech.png`）与光追拉丝银色鼠标（`mouse_silver.png`）；右前方为 PBR 光追高硼硅玻璃水杯（`cup_borosilicate.png`）叠加月牙焦散光斑（`cup_caustic.png`，`screen` 混合）与微模糊光学透视折射，另含钛灰保温杯、粗陶茶杯、棱纹冰抹茶。

## 4. 固定中轴沉浸专注与微交互

- 首页左侧任务台为固定定位悬浮层，点击「开始专注」后仅通过 `opacity` 自然淡出（移入/聚焦恢复），主钟与显示器中轴实测位移 **`0px`**（要求 `<= 2px`）。
- 5 套窗景、5 款桌板与 2 款 3D 桌垫全部在初始 DOM 预挂载，纯合成属性 `opacity` / `transform` 过渡。
- Z-Index 语义层：`--z-backdrop (0)` / `--z-window (10)` / `--z-desk (20)` / `--z-clock (30)` / `--z-sidebar (40)` / `--z-popover (50)` / `--z-modal (60)` / `--z-toast (70)`。
- 数字强制 `tabular-nums`，遵守 `prefers-reduced-motion` 与 `prefers-reduced-transparency`，破坏性操作统一使用 Radix `AlertDialog`，全视口壳使用 `h-dvh`。
