# Studyfocusdeskskill

Studyfocusdeskskill 是一款本地优先的桌面端学习工作台，使用 React 19、TypeScript、Tauri v2、Tailwind CSS、Zustand 和 Radix UI。

## 从主页开始

打开「主页」，整面窗前默认摆放着笔记本电脑、左侧**双时区手机**（Apple StandBy 风格左右并排显示两个不同地区的当前时间）以及右侧实体**胡桃木笔盒**。桌面与 13 种摆件全部由同一台正面相机在 Blender Cycles 中离线渲染，运行时只需浏览器或 Tauri。已彻底移除旧版「自由搭配」双模式，统一为单一 3D 主页。

- **专注与时钟**：从左上角 GlassBoard（`Ctrl / ⌘ + Shift + K`）在「时钟」与「专注计时」之间切换。专注时可设本轮分钟数、关联待办，点击计时数字在「数字 / 机械指针表盘（DialClock）」之间切换。熄屏会继续在后台按真实时间走时。
- **双时区手机 & 世界时钟**：横屏手机左右分别同步世界时钟列表的前两个地区，点击手机即可直接切换地区、修改时区或熄屏（状态持久化保存在本机）。
- **实体笔盒**：点击桌上的胡桃木笔盒打开「快速记录灵感」浮窗，回车直存「桌面速记」，也可一键进入思维导图、自由绘图与完整 Markdown 笔记。不再绑定到笔记本触控板。
- **自由布置 13 种 3D 物件**：点右上角「布置」，在 40 × 22 透视网格（每格 3 厘米）上拖放或点选放置：笔记本、氛围灯、双时区手机、笔盒、音箱（最多 2 个）、鼠标、陶瓷杯、外置键盘、黑叶芋盆栽、精装书叠、黑胶唱片机、打盹瓷猫、琥珀香薰蜡烛。网格线置于物件下方避免穿模，冲突或越界显示红色斜纹并自动回滚。
- **窗景与快捷键**：切换五套窗光（内置跨预设图片缓存）或上传自定义照片自动匹配光影。放大靠近笔记本后可直接点底部「返回全景」。`Ctrl / ⌘ + K` 打开命令面板。

[界面与交互规范](DESIGN.md) · [Blender 建模与重渲染说明](tools/studio/README.md)

## 本地开发与验证

```bash
pnpm install
pnpm dev

pnpm typecheck
pnpm test
pnpm build

(cd src-tauri && cargo check)
pnpm tauri dev
pnpm tauri build
```

## 扩展开发

阅读 [`docs/EXTENSION_SDK.md`](./docs/EXTENSION_SDK.md) 查看扩展清单字段与导入流程，示例模板见 [`extensions-template/sample-extension.json`](./extensions-template/sample-extension.json)。

## License

MIT
