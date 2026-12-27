# Studyfocusdeskskill Extensions Template / 扩展模板

This folder contains a ready-to-import custom extension manifest (`sample-extension.json`) that passes [`validateCustomExtensionManifest`](../src/extensions/registry.ts).

本目录包含一个可直接导入的自定义扩展清单模板（`sample-extension.json`），符合 [`validateCustomExtensionManifest`](../src/extensions/registry.ts) 的全部校验规则。

---

## Quick Start / 快速开始

1. Open **Studyfocusdeskskill** → **Extensions / 扩展中心**.
2. Click **Import Custom Extension JSON / 导入自定义扩展 JSON**.
3. Paste the contents of [`sample-extension.json`](./sample-extension.json) (or customize the fields below) and confirm.
4. Toggle the extension on/off in the Extensions Center — its quick action opens safely via `desktopBridge.openExternalUrl` (restricted to `http://` and `https://`).

---

## Validation Rules / 校验规则

| Field | Required / 必填 | Rule / 规则 |
| :--- | :---: | :--- |
| `id` | Yes | 3–49 chars matching `/^[a-z0-9][a-z0-9-_]{2,48}$/`; must not collide with official IDs (`furniture-studio`, `world-clocks`, `pen-box-studio`, `hydration-guard`, `ambient-soundscape`, `focus-analytics`, `command-palette`). |
| `nameZh` / `nameEn` | At least one | Display name in Chinese / English. Missing side falls back to the provided side. |
| `descriptionZh` / `descriptionEn` | Optional | Short bilingual description shown in Extension Center. |
| `version` | Optional | Semver string; defaults to `"1.0.0"`. |
| `author` | Optional | Author or community handle; defaults to `"Community"`. |
| `slots` | Optional | Array subset of `"desk"`, `"sidebar"`, `"top-bar"`, `"modal"`, `"shortcut"`; defaults to `["sidebar"]`. |
| `permissions` | Optional | String array of declared capability scopes (e.g., `["network:open-external"]`). |
| `quickActionLabelZh` / `quickActionLabelEn` | Optional | Button label for launching the extension's quick action URL. |
| `quickActionUrl` | Optional | Must use `http://` or `https://` scheme; non-HTTP schemes are silently dropped during validation. |

> Note: On import, the registry enforces `category: "custom"`, `icon: "puzzle"`, `defaultEnabled: true`, and `isOfficial: false`.

---

## Another Example: AnkiWeb Flashcards / 示例二：AnkiWeb 闪卡复习

```json
{
  "id": "anki-flashcards-shortcut",
  "nameZh": "Anki 闪卡复习",
  "nameEn": "Anki Flashcards",
  "descriptionZh": "一键打开 AnkiWeb 进行间隔重复记忆复习，搭配专注模式提升背诵效率。",
  "descriptionEn": "Quickly launch AnkiWeb for spaced-repetition flashcard reviews alongside your focus timer.",
  "version": "1.0.0",
  "author": "Community",
  "slots": ["sidebar", "top-bar", "shortcut"],
  "permissions": ["network:open-external"],
  "quickActionLabelZh": "开始复习 Anki 闪卡",
  "quickActionLabelEn": "Start Anki Review",
  "quickActionUrl": "https://ankiweb.net/decks"
}
```

For full documentation on slots, permissions, and contributing native React plugin modules, see [`docs/EXTENSION_SDK.md`](../docs/EXTENSION_SDK.md).

完整槽位、权限说明及原生 React 插件模块贡献指南请阅读 [`docs/EXTENSION_SDK.md`](../docs/EXTENSION_SDK.md)。
