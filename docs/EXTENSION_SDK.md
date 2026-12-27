# Studyfocusdeskskill Extension SDK Guide / 扩展开发指南

> Bilingual developer guide for building manifest extensions and full React plugin modules for **Studyfocusdeskskill**.
>
> **Studyfocusdeskskill** 扩展开发双语指南，涵盖轻量级 JSON 清单扩展与完整的 React 内置插件模块贡献流程。

---

## 1. Overview / 概述

Studyfocusdeskskill supports two extensibility tiers:

Studyfocusdeskskill 提供两个层级的扩展能力：

| Tier / 层级 | Format / 形式 | Execution / 执行方式 | Best For / 适用场景 |
| :--- | :--- | :--- | :--- |
| **1. Custom JSON Manifest** | Declarative `.json` pasted in Extension Center | Pure data validated by `validateCustomExtensionManifest` (no arbitrary JS evaluation) | Academic portals, AnkiWeb, ArXiv, Notion databases, quick study launchers |
| **2. Built-in React Plugin Module** | TypeScript + React module registered in `src/extensions/registry.ts` | First-party bundled code with typed Zustand store & Tauri v2 IPC access | Interactive desk objects, studio panels, analytics views, Web Audio modules |

Security principle: User-imported manifests **never execute remote scripts**. External links always pass strict `http://` / `https://` validation before being handed to `desktopBridge.openExternalUrl` (and `open_external_url` in Rust on desktop).

安全原则：用户导入的 JSON 清单**不会执行任何远程脚本**。所有外部链接均经过严格的 `http://` / `https://` 协议校验，再交由 `desktopBridge.openExternalUrl`（桌面端由 Rust 命令 `open_external_url`）打开。

---

## 2. Core Source Files / 核心源码位置

| File / 文件 | Purpose / 职责 |
| :--- | :--- |
| `src/types/workspace.ts` | Defines `ExtensionId`, `ExtensionCategory`, `ExtensionManifest`, `NavRoute`, and `DirectoryEntry`. |
| `src/extensions/types.ts` | Re-exports manifest types and defines `CustomExtensionValidationResult`. |
| `src/extensions/registry.ts` | Declares `OFFICIAL_EXTENSIONS` and implements `validateCustomExtensionManifest(rawJson)`. |
| `src/store/useWorkspaceStore.ts` | Holds `enabledExtensions`, `customExtensions`, and actions `setExtensionEnabled`, `installCustomExtension`, `removeCustomExtension`. |
| `src/platform/desktopBridge.ts` | Cross-platform bridge wrapping Tauri v2 IPC commands with safe web-preview fallbacks. |
| `src-tauri/src/lib.rs` | Native Rust command implementations (`get_platform_info`, `open_external_url`, `open_local_path`, `launch_local_app`, `list_directory_entries`, `write_study_note`). |
| `extensions-template/sample-extension.json` | Ready-to-import reference JSON manifest. |

---

## 3. `ExtensionManifest` Schema / 清单结构

From `src/types/workspace.ts`:

```ts
export type ExtensionId =
  | 'furniture-studio'
  | 'world-clocks'
  | 'pen-box-studio'
  | 'hydration-guard'
  | 'ambient-soundscape'
  | 'focus-analytics'
  | 'command-palette'
  | (string & {});

export type ExtensionCategory = 'scene' | 'productivity' | 'wellness' | 'custom';

export interface ExtensionManifest {
  id: ExtensionId;
  nameZh: string;
  nameEn: string;
  descriptionZh: string;
  descriptionEn: string;
  version: string;
  author: string;
  category: ExtensionCategory;
  icon:
    | 'armchair'
    | 'clock'
    | 'pen-tool'
    | 'droplets'
    | 'waves'
    | 'bar-chart'
    | 'command'
    | 'puzzle';
  slots: Array<'desk' | 'sidebar' | 'top-bar' | 'modal' | 'shortcut'>;
  permissions: string[];
  defaultEnabled: boolean;
  isOfficial: boolean;
  settingsRoute?: NavRoute;
  quickActionLabelZh?: string;
  quickActionLabelEn?: string;
  quickActionUrl?: string;
}
```

### Field Validation Rules (Custom JSON Import) / 自定义导入校验规则

Implemented in `validateCustomExtensionManifest(rawJson: string)`:

1. Input must parse as a non-null, non-array JSON object.
2. `id` (trimmed) must match `/^[a-z0-9][a-z0-9-_]{2,48}$/` (3–49 chars, lowercase alphanumeric start, lowercase letters/digits/`-`/`_`).
3. `id` must **not** conflict with any entry in `OFFICIAL_EXTENSIONS`.
4. At least one of `nameZh` or `nameEn` must be non-empty (if one is omitted, it falls back to the other).
5. `descriptionZh` / `descriptionEn` fall back to each other, or to default localized text.
6. `version` defaults to `'1.0.0'`; `author` defaults to `'Community'`.
7. `slots` filters unknown entries against `['desk', 'sidebar', 'top-bar', 'modal', 'shortcut']`; if empty or omitted, defaults to `['sidebar']`.
8. `permissions` keeps string elements only; defaults to `[]`.
9. `quickActionUrl` is retained **only** if it matches `/^https?:\/\//i`; otherwise coerced to `undefined`.
10. Normalized fields forced on custom imports:
    - `category: 'custom'`
    - `icon: 'puzzle'`
    - `defaultEnabled: true`
    - `isOfficial: false`

---

## 4. Slots Reference / 槽位说明

Extensions declare which UI regions they integrate with via `slots`:

| Slot / 槽位 | Surface Area / 界面区域 | Official Examples / 官方示例 |
| :--- | :--- | :--- |
| `desk` | Interactive 2.5D study desk canvas (furniture, world clocks, cup, pen box, decor). / 2.5D 书桌交互画布 | `furniture-studio`, `world-clocks`, `pen-box-studio`, `hydration-guard`, `ambient-soundscape` |
| `sidebar` | Left Liquid Glass navigation rail and workbench panels. / 左侧液态玻璃工作台导航栏 | `pen-box-studio`, `focus-analytics` |
| `top-bar` | Floating top status pills, quick toggles, and ambient mixers. / 顶部悬浮状态胶囊与快捷开关 | `furniture-studio`, `hydration-guard`, `ambient-soundscape` |
| `modal` | Radix Dialog/AlertDialog overlays, studios, and drawers. / 弹窗、工作室抽屉与命令面板 | `furniture-studio`, `pen-box-studio`, `command-palette` |
| `shortcut` | Global keyboard shortcuts & Command Palette (`Cmd/Ctrl+K`) entries. / 全局快捷键与快捷指令面板 | `command-palette` |

---

## 5. Permissions Conventions / 权限声明规范

Permissions communicate user-visible capability intent in the Extension Center. Current official scopes:

权限字符串用于在扩展中心向用户透明展示扩展所需能力。当前官方权限标识如下：

| Permission / 权限 | Meaning / 含义 |
| :--- | :--- |
| `workspace:furniture` | Reads/writes `FurnitureConfig` (window view, frame, desk surface, decor). |
| `workspace:clocks` | Reads/writes the 3 `WorldClockConfig` entries. |
| `workspace:notes` | Creates/edits Pen Box mind maps, drawings, and Markdown notes. |
| `workspace:logs` | Reads `FocusSessionLog` history and hydration stats for analytics. |
| `fs:export-study-folder` | Exports files into a user-selected study folder via `desktopBridge.saveFileToStudyFolder` (`write_study_note`). |
| `audio:chime` | Plays subtle synthesized alert chimes (e.g., hydration / timer completion). |
| `audio:playback` | Synthesizes continuous procedural Web Audio soundscapes. |
| `notification:optional` | Requests optional OS notifications via `@tauri-apps/plugin-notification` (gracefully degrades if denied). |
| `keyboard:shortcut` | Registers global keyboard launchers (e.g., `Cmd/Ctrl+K`). |
| `network:open-external` *(convention)* | Indicates a custom manifest launches an external `http://` or `https://` URL via `quickActionUrl`. |

> **Desktop Capabilities (`src-tauri/capabilities/default.json`)**:
> The Tauri v2 shell explicitly grants `core:default`, `opener:default`, `dialog:default`, `fs:default`, and `notification:default` to the `main` window only. Any new native plugin capability must be reviewed in `src-tauri/capabilities/default.json`.

---

## 6. Custom JSON Manifest Import Flow / 自定义扩展导入流程

```mermaid
flowchart LR
  A["Author JSON Manifest"] --> B["Extension Center Import UI"]
  B --> C["validateCustomExtensionManifest(rawJson)"]
  C -->|invalid| D["Show bilingual validation error"]
  C -->|valid| E["installCustomExtension(manifest)"]
  E --> F["Persist customExtensions & enabledExtensions"]
  F --> G["Render in Extension Center + launch quickActionUrl safely"]
```

1. **Draft** your manifest based on [`extensions-template/sample-extension.json`](../extensions-template/sample-extension.json).
2. **Import** via **Extension Center / 扩展中心** → **Import JSON / 导入 JSON**.
3. **Store mutation**: `useWorkspaceStore.getState().installCustomExtension(manifest)`:
   - Replaces any existing custom extension with the same `id` (idempotent upgrade).
   - Automatically enables the extension (`enabledExtensions[manifest.id] = true`).
4. **Toggle / Uninstall**:
   - `setExtensionEnabled(id, boolean)` enables or disables an extension without deleting its config.
   - `removeCustomExtension(id)` removes the custom manifest and cleans up its key in `enabledExtensions`.
5. **Backup & Restore**: Both `enabledExtensions` and `customExtensions` are included in workspace JSON export/import snapshots and cleared only on full workspace reset.

---

## 7. Contributing Full React Plugin Modules / 贡献完整 React 插件模块

To build a rich interactive plugin module (e.g., spaced-repetition flashcards, Pomodoro reading tracker, or live citation card):

要贡献一个完整的交互式插件模块，请遵循以下步骤：

### Step 1: Register Types & Manifest / 注册类型与清单

1. Add the new literal ID to `ExtensionId` in `src/types/workspace.ts` (keep `(string & {})` for custom IDs).
2. If the plugin needs a dedicated sidebar view, add its route to `NavRoute` in `src/types/workspace.ts`.
3. Add the manifest object to `OFFICIAL_EXTENSIONS` in `src/extensions/registry.ts` with `isOfficial: true` and accurate bilingual fields (`nameZh`, `nameEn`, `descriptionZh`, `descriptionEn`).

### Step 2: Gate Rendering on `enabledExtensions` / 按启用状态渲染

Always check whether the extension is enabled before rendering desk objects, top-bar pills, or background effects:

```tsx
import { useWorkspaceStore } from '../store/useWorkspaceStore';

export function MyPluginWidget() {
  const isEnabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['my-plugin']));
  if (!isEnabled) return null;
  return <div className="lg-clear rounded-2xl p-3">...</div>;
}
```

### Step 3: Follow Liquid Glass & Accessibility Rules (`DESIGN.md`) / 遵循设计系统与无障碍规范

- Use surface tiers: `.lg-clear`, `.lg-frosted`, `.lg-elevated` and semantic z-index tokens (`--z-desk`, `--z-clock`, `--z-sidebar`, `--z-popover`, `--z-modal`, `--z-toast`).
- Apply `tabular-nums` to all timers, counters, dates, and metrics.
- Animate compositor-only properties (`transform`, `opacity`); interaction transitions must be `<= 200ms` with `ease-out`.
- Respect `prefers-reduced-motion`, `reduceMotionOverride`, and `prefers-reduced-transparency`.
- Use semantic HTML (`<button>`, `<a>`, `<input>`), Radix UI primitives (`Dialog`, `AlertDialog`, `Tabs`, `Switch`, `Slider`, `Tooltip`), and localized `aria-label` on icon-only buttons.
- Provide full `zh-CN` and `en-US` translations in `src/i18n/`.

### Step 4: Use `desktopBridge` for Native Operations / 通过 `desktopBridge` 调用原生能力

Never invoke `window.__TAURI_INTERNALS__` directly from UI components. Import `desktopBridge` from `src/platform/desktopBridge.ts`:

```ts
import { desktopBridge } from '../platform/desktopBridge';

// Open validated http/https URL in system browser (or new tab on web)
await desktopBridge.openExternalUrl('https://arxiv.org/list/cs.AI/recent');

// List up to 100 sorted entries in a local study folder
const entries = await desktopBridge.listDirectoryEntries('~/Documents/Study');

// Save a UTF-8 note safely (path-traversal sanitized on Rust side; downloads in browser)
const { savedPath, simulated } = await desktopBridge.saveFileToStudyFolder(
  '~/Documents/Study',
  'reading-notes.md',
  '# Notes\n'
);

// Optional native notification
await desktopBridge.sendNativeNotification('Focus Complete', 'Time for a short break.');
```

#### Tauri v2 IPC Commands Reference / Rust IPC 命令对照表

| JS Call (`desktopBridge`) | Rust Command (`src-tauri/src/lib.rs`) | Security / Validation |
| :--- | :--- | :--- |
| `getPlatformInfo()` | `get_platform_info() -> PlatformInfo` | Read-only OS/arch/version metadata |
| `openExternalUrl(url)` | `open_external_url(url: String)` | Strict `http://` / `https://` scheme + non-empty host + no control/whitespace chars |
| `openLocalPath(path)` | `open_local_path(path: String)` | Expands leading `~/`, rejects NUL bytes, checks existence |
| `launchLocalApp(target)` | `launch_local_app(target: String)` | Rejects empty string & NUL bytes, expands leading `~/` |
| `listDirectoryEntries(path)` | `list_directory_entries(path: String)` | Expands leading `~/`, validates directory, returns up to 100 sorted camelCase entries |
| `saveFileToStudyFolder(...)` | `write_study_note(folder_path, filename, content)` | Expands `~/`, enforces single basename (blocks `/`, `\`, `.`, `..`, control chars), verifies parent directory, writes UTF-8 |

### Step 5: Test & Verify / 测试与验证

Run before opening a pull request:

```bash
pnpm typecheck
pnpm test
pnpm build
# When modifying src-tauri/**
cd src-tauri && cargo check && cargo test
```

PR Checklist / 提交检查清单:
- [ ] Manifest passes schema & unique ID check (no duplicate ID in `OFFICIAL_EXTENSIONS`).
- [ ] Bilingual copy added for both `zh-CN` and `en-US`.
- [ ] Component degrades cleanly when disabled and in web preview (without Tauri runtime).
- [ ] No new inline `eval`, remote script tags, or unvalidated URL opens.
- [ ] Unit tests cover validation, edge cases, and store interactions.
