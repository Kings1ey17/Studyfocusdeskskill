# Studyfocusdeskskill

Studyfocusdeskskill 是一款本地优先的学习工作台，使用 React 19、TypeScript、Tauri v2、Tailwind CSS、Zustand 和 Radix UI。

## 从书桌开始

默认打开「窗边工作室」。相机按钮切换正面和右前方侧视角，放大镜靠近显示器。点击灯条开关灯，点击窗户切换风景。五套窗景分别提供开灯和关灯光照。桌面采用 Blender Cycles 离线渲染，运行时无需 Blender。

- 点击显示器中的数字切换表盘。点击右下角时间或右侧手柄进入纯时钟展示，按 Esc 或点击屏幕返回。
- 在任务行关联待办，然后开始专注。支持倒计时、正计时、短休、长休、自定义模式和白名单。
- 键盘打开 GlassBoard，平板进入日历，鼠标打开命令面板。点击音响、灯牌、笔筒和水杯，可分别使用混音、世界时钟、速记和饮水记录。
- 使用 Ctrl / ⌘ + Shift + K 搜索应用、学习文件夹和工作区。按 Ctrl / ⌘ + K 查找命令。网页预览会模拟本地应用和目录，原生启动依赖 Tauri。
- 想单独更换家具，可在右上角的「家具与窗景工坊」切换到「自由搭配」。切换时会保留已有数据。思维导图和自由绘图工具按需加载。

[界面与交互规范](DESIGN.md) · [五张窗景分析、灯光数据和重渲染方法](tools/studio/README.md)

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
