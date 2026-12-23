# 抖音兴趣卡工程规则（给 Google AI Studio 的精简版）

> 工程根目录：`C:\Users\18958\AppData\Roaming\ClawHiveApp\accounts\acct_53061b2db91155c3\tenants\tnt_daa8c7e0700de6fe\workspace\game-life-card`
> 完整规则文档在该目录下的 `.agents/skills/` 子目录里。

## 0. 工程结构（必须先理解）

```
game-life-card/
├── opencard/              # 卡面工程（小窗口、Taro + Lynx 渲染）
│   └── src/
│       ├── pages/index/   # 卡面入口
│       ├── components/    # 卡面组件
│       └── game/          # 游戏引擎/数据
├── src/                   # 落地页工程（完整小程序、Taro + microapp 渲染）
│   ├── pages/index/       # 落地页入口
│   ├── components/        # 落地页组件
│   ├── game/              # 游戏引擎/数据（和 opencard 同步）
│   └── app.config.ts      # 落地页标题等
├── feed/
│   └── feed-card.json     # 兴趣卡投放配置（PageURL、PlanName、推荐语）
└── package.json
```

**关键**：卡面（opencard）和落地页（src）是**两个独立的 Taro 工程**，代码需要双份同步。

## 1. 平台硬性规则（违反直接审核失败）

### 1.1 禁止项
- **不能调外部接口**（不能用 fetch/axios 调你自己的服务器）
- **不能 iframe**（`<web-view>` 也受限制）
- **资源必须平台转存**：所有图片/音频/视频必须上传到抖音素材库，不能外链
- **CSS 禁止伪类**：`:nth-child`、`:last-child`、`:first-child`、`:not()` 等
- **flex 必须写完整三值**：`flex: 1 1 0%` 而不是 `flex: 1`
- **FMP timing flag 只能出现一次**：全工程 `__lynx_timing_flag="__lynx_timing_actual_fmp"` 只能在一个组件上出现

### 1.2 Taro 组件替换规则（最重要）
| 网页标签 | Taro 组件 |
|----------|-----------|
| `<div>` | `<View>` |
| `<span>` | `<Text>` |
| `<button>` | `<Button>` |
| `<img>` | `<Image>` |
| `<h1>`-`<h6>` | `<Text>` |
| `<p>` | `<Text>` |
| `<input>` | `<Input>` |
| `<a>` | `<Navigator>` |

### 1.3 浏览器 API 替换规则
| Web API | Taro API |
|---------|----------|
| `window.localStorage.getItem(k)` | `Taro.getStorageSync(k)` |
| `window.localStorage.setItem(k,v)` | `Taro.setStorageSync(k,v)` |
| `window.location.href` | `Taro.getLaunchOptionsSync()` |
| `new Audio()` / Web Audio | `Taro.createInnerAudioContext()` |
| `document.querySelector()` | `Taro.createSelectorQuery()` |

### 1.4 图标库
- **不要用 `lucide-react`**（小程序不支持）
- 用 **`@open-dy/lucide-taro`** 替代
- 每个图标必须传 `color="currentColor"` 属性，否则 lint 报错

### 1.5 落地页必须加 `<CustomNavSpace />`
落地页 `src/pages/index/index.tsx` 根元素里**必须无条件**渲染 `<CustomNavSpace />`，否则 lint 报 `pages-must-use-custom-nav-space`。

### 1.6 卡面 (opencard) 特殊限制
- **不能用 Taro 静态 API**：不能 `Taro.getStorageSync()`，必须用 `useCardTaro()` hook 拿到实例
- **不能用 ScrollView**：用 `<View>` + `overflow-y-auto` 代替
- **不能用 Button 的 `type="button"` 属性**
- **不能用 role 属性**

## 2. 落地页 (src) 完整规范

落地页是标准 Taro 小程序工程，但要满足：
- **入口文件**：`src/pages/index/index.tsx`，默认导出函数名为 `Index`
- **配置文件**：`src/pages/index/index.config.ts`（页面标题等）
- **app.config.ts**：小程序全局配置
- **必须遵守 microapp-lynx 规则**（见 `douyin-interest-card-generate/references/microapp/microapp-lynx/`）

## 3. 卡面 (opencard) 完整规范

- **入口**：`opencard/src/pages/index/index.tsx`
- **必须用 `useCardTaro()` hook** 拿到 Taro 实例
- **必须有 FMP timing flag**：根元素加 `__lynx_timing_flag="__lynx_timing_actual_fmp"`
- **必须处理 isLoading 状态**：未拿到 cardData 时显示 loading

## 4. 卡面 ↔ 落地页数据传递

兴趣卡和落地页是两个独立小程序页面，**无法直接通信**。唯一传递方式：
- 通过 `PageURL` 的 query 参数（在 `feed/feed-card.json` 里配置）
- 通过 `Taro.setStorageSync` 在同一小程序内共享（仅限落地页内部）

## 5. 完整规则文档清单（按优先级）

**必读**（核心规则）：
1. `game-life-card/.agents/skills/douyin-interest-card-cli/SKILL.md` — CLI 工具使用
2. `game-life-card/.agents/skills/douyin-interest-card-generate/SKILL.md` — 兴趣卡工程总规范（67KB，最全面）
3. `game-life-card/.agents/skills/douyin-interest-card-generate/references/microapp/microapp-lynx/SKILL.md` — 落地页 Lynx 规范
4. `game-life-card/.agents/skills/douyin-interest-card-generate/references/microapp/microapp-lynx/upstream/references/css_diff.md` — CSS 差异（45KB，写样式前必看）
5. `game-life-card/.agents/skills/douyin-interest-card-generate/references/microapp/microapp-lynx/upstream/references/component_diff.md` — 组件差异
6. `game-life-card/.agents/skills/douyin-interest-card-generate/references/microapp/microapp-lynx/upstream/references/generation-constraints.md` — 生成约束
7. `game-life-card/.agents/skills/douyin-interest-card-design/SKILL.md` — 设计规范
8. `game-life-card/.agents/skills/douyin-interest-card-design/references/layout.md` — 布局规范
9. `game-life-card/.agents/skills/douyin-interest-card-design/references/component.md` — 组件规范
10. `game-life-card/.agents/skills/douyin-interest-card-design/references/system.md` — 系统规范（19KB）

**查阅**（具体能力/API）：
- `douyin-interest-card-capability/references/microapp/api/` — 落地页可用 API（200+ 个）
- `douyin-interest-card-capability/references/opencard/api/` — 卡面可用 API
- `douyin-interest-card-capability/references/microapp/component/` — 落地页可用组件
- `douyin-interest-card-capability/references/opencard/component/` — 卡面可用组件

**参考**（游戏开发）：
- `douyin-interest-card-game-remix/SKILL.md` — 游戏移植流程
- `douyin-interest-card-game-remix/platforms/interest-card/` — 兴趣卡平台适配
- `douyin-interest-card-game-remix/design-adaption/card.md` — 卡面设计适配（14KB）

## 6. 验证命令

在工程根目录跑：
```bash
# 推送代码（同步到云端）
npx @open-dy/interest-card-cli@beta push

# 验证（lint + build + 检查）
npx @open-dy/interest-card-cli@beta verify

# 真机预览（生成二维码）
npx @open-dy/interest-card-cli@beta preview
```

## 7. 已知坑（我这边踩过的）

1. **verify 沙箱缓存 bug**：有时候 push 成功了但 verify 还报旧代码错误。可以用 `pull --force` 拉云端代码到临时目录对比，确认 push 是否真的同步了。
2. **lucide-react 不可用**：必须替换成 `@open-dy/lucide-taro` 或直接 emoji。
3. **Button 不能用 `type="button"`**：这是 HTML 写法，Taro 不支持。
4. **View 不能用 onScroll**：要用 ScrollView（但 opencard 里没有 ScrollView，用 overflow-y-auto）。
5. **jsx-no-leaked-render**：`{num && <X />}` 在 num=0 时会渲染 0，要改成 `{num ? <X /> : null}`。
6. **text-[Npx] 任意字号**：Tailwind 任意值在某些 lint 规则下报错，用标准字号（text-xs/sm/base/lg/xl/2xl/3xl）。
