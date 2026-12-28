# Studyfocusdeskskill

Studyfocusdeskskill 是一款本地优先的学习工作台，使用 React 19、TypeScript、Tauri v2、Tailwind CSS、Zustand 和 Radix UI。

## 从书桌开始

第一次打开「窗边工作室」，整面窗前只有一台笔记本，屏幕显示本地时间。桌面和物品由同一台正面相机在 Blender Cycles 中离线渲染。运行时只需浏览器或 Tauri。

- 从左上角 GlassBoard 切到「专注计时」。在笔记本右下角选择本轮分钟数，关联待办并开始。切回时钟会暂停本轮，单独熄屏则继续计时。
- 点右上角「布置」，把物品从工具栏拖到桌面，也可以直接移动笔记本。白格空闲，红格占用，绿色表示可以放置。红色斜纹表示重叠或越界，松手会复原。点「完成」保存在本机。
- 选中物件后可按方向键逐格调整，回车确认，Delete 移除摆件。触屏竖屏提供微调按钮。撤销和重做只影响这次布置，点「取消」可放弃整次编辑。
- 点风景按钮切换五套窗光。家具与窗景工坊可导入本地图片，也能回到原有的自由搭配布局。
- Ctrl / ⌘ + Shift + K 打开 GlassBoard，Ctrl / ⌘ + K 搜索命令。浏览器中本地应用和目录的启动是模拟操作，原生启动依赖 Tauri。

[界面与交互规范](DESIGN.md) · [五张窗景和重渲染方法](tools/studio/README.md) · [Antigravity 提示词](docs/ANTIGRAVITY.md)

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
