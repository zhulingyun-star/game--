# 抖音兴趣卡完整规则文档合集

> 用于 Google AI Studio 参考。工程根目录：`game-life-card/`

---

## [缺失] douyin-interest-card-cli/SKILL.md

## 文件: douyin-interest-card-generate/SKILL.md

---
name: douyin-interest-card-generate
metadata:
  version: "1.0.0"
description: 当用户要求生成、改造或优化抖音兴趣卡及其落地页、默认直接生成个人页作品、将已有兴趣卡升级为个人页作品，或继续开发个人页作品时使用（Taro + React + NestJS 实现、数据协议、网络收敛、运行校验）；默认走普通兴趣卡流程，仅当用户在本轮 query 中明确要求用 SAR 引擎或 SAR 制作或修改游戏时，才启用 SAR 游戏集成与卡内试玩。界面视觉、布局、样式/CSS 效果以目标工程 DESIGN.md（douyin-interest-card-design 产出）为准，本 skill 不维护视觉规范。由 interest-card-cli 安装到本地工程时，执行约束以 douyin-interest-card-cli 为准。仅用于含 .dycard/project.json 的抖音兴趣卡工程。
---

# Interest Card Generate Skill

## CLI 本地模式

由 `interest-card-cli` 安装、且当前目录存在 `.dycard/project.json` 时，先读 `douyin-interest-card-cli`。那份文件里的本地执行规则优先于下文的沙盒路径和命令：

- `/workspace/project/card-app` 就是含 `.dycard/` 的当前目录。
- 不要在本机或沙箱 shell 里执行 `init.sh`、`pnpm install`、`pnpm dev`、`pnpm lint`、`pnpm verify`、`pnpm check-runtime-errors`。
- 下文所有 `pnpm verify` 都换成：先 `interest-card-cli push --message "<改动摘要>" --json`，再 `interest-card-cli verify --json`（静态阶段）；要求完整校验或预览仍异常时用 `interest-card-cli verify --full --json`。
- 下文的浏览器验收、截图、点击和页面状态读取都用 `douyin-interest-card-browser`（命令 `interest-card-cli browser <动词>`，截图自动下载到本地）。整张卡 `browser open --shot card`，只要卡面 `browser shot --area face`，落地页 `browser open --page landing --shot landing`（整页长图 `browser shot --full`）；只要一张图时用 `browser snap`（如 `browser snap --click text:开始 --wait stable --name after`），它会自己打开和关闭浏览器。
- 下文的 `pnpm add` / `pnpm --dir opencard add` 换成 `interest-card-cli deps add <包> [--target opencard|server] --json`；重启开发服务换成 `interest-card-cli dev restart --json`。
- 服务端与非服务端、开放域与封闭域切换前，按 `references/common/server-artifacts.md` 核对当前已交付模板、工程 CLI 依赖及实际启动/校验/打包入口。受保护的模板脚本需更新时，停止并报告受阻的脚本和版本，等待受控模板升级后再 `pull`，不得本地修改后强行 `push`。平台 Skill 发布或重新对话不会更新本机内置 Skill 与浏览器 runtime；它们随用户 CLI 升级和 Skill 刷新交付。
- 下文读取 `/workspace/tmp/microapp-logs/dev.log` 或 `[error]` 行的步骤，换成 `interest-card-cli logs --errors --json`（完整日志去掉 `--errors`）。
- 下文执行 `interest-card-cover` 封面 Skill 的步骤本地直接用 `interest-card-cli cover` 闭环完成（优先本地模型生图 + `cover anchor / outpaint-guide / inspect-candidate / save`；无本地生图能力时降级 `cover generate --sandbox` 或 `cover fallback-screenshot`），详见 `douyin-interest-card-cli`「个人页作品」与 `references/publish.md`。
- 核对 `dist*`、`.wasm` 时执行 `interest-card-cli status --runtime --json`，查看 `artifacts` 的目录、文件数和哈希。未列出的文件内容标为待确认。
- 空白工程用 `interest-card-cli create --blank`，续查用 `create status --project <id>`。背景图用 `asset card-background`，基础信息用 `publish config --icon <url> --search-alias <别名> --search-tag <标签>`。配乐和生图按入口 Skill 的 `references/media-fallback.md` 执行。
- 域名、隐私、云环境、数据库和分享链接分别用 `capability domain`、`capability privacy`、`capability cloud`、`capability db`、`capability share-link`。发布前用 `interest-card-cli precheck --json`。
- 用 `interest-card-cli status --runtime --json` 的 `deployPolicy` 核对沙箱 `INTEREST_CARD_DEPLOY_MODE`，用 `interest-card-cli capability cloud status --json` 查云环境。忽略下文本机 `printf` 的空值，不要据此按 `vefaas` 实现业务服务端。纯前端、随包数据或前端云数据库按实际实现写 `server_deploy_mode: none`。模型生成、服务端 OpenAPI、MySQL 等需先确认策略允许，策略为 `none` 时说明限制，信息缺失时标为待确认。最后用 `interest-card-cli verify` 校验。

**运行环境先确认**：涉及环境分流、数据库资源选择、预览或部署问题时，先读 [运行环境与识别](references/common/runtime-environments.md)，统一区分沙盒、抖音云非线上、抖音云线上，并按其中的边界识别审核环境；不要仅用 `APP_ENV` 或当前 Agent 沙盒环境推断发布后环境。

**客户端云数据库实现与验收**：写 SDK 代码前，按上述 reference「客户端环境选择实现」落实入口判断，再按 [云数据库规范](references/common/cloud-database.md#客户端登录与错误状态) 实现分端登录与错误状态。卡面与落地页分别核对实际请求的 envID；`verify`、页面打开或错误态用例通过不代表真实数据库业务通过，按该文档「客户端业务验收」记录结果。

**SAR 触发条件（新建和续改）**：只有用户在本轮 query 中明确要求用 `SAR 引擎` 或 `SAR` 制作或修改游戏时，才进入 SAR 流程。引擎名不区分大小写，例如“用 Sar引擎做个塔防游戏”“用 sar 做一个 3D 跑酷游戏”。仅询问、引用或否定使用 SAR 都不触发。

其余需求走普通兴趣卡流程，不加载 `sar-2d-game` 或 `sar-3d-game`，不执行 SAR 初始化或联合构建，也不适用 SAR 专属豁免。不能根据玩法、2D/3D、卡内试玩、历史对话或已有 `sar_game/` 工程推断用户指定了 SAR。例如“做一个塔防游戏”“加个卡内试玩”“做个消除游戏，不要用 SAR”均按普通兴趣卡实现，按需读取下表的 Canvas 2D 或 3D 规范。

**无服务端模式与前端云数据库**：`none` 允许 `createCloud` 初始化客户端对象，不等于创建云环境或申请业务 ServiceID。小程序落地页已有官方 `tt.login` → `tt.createCloud({ envID })` → `await cloud.database()` 直连方案；涉及云数据库选型时先读 `${SKILL_DIR}/references/common/cloud-database.md`「小程序客户端数据库入口」与「前端直连与服务端必要性」，不能仅因本地类型或索引缺方法就判定不支持。OpenCard 使用当前卡片实例的 `taro.createCloud(...)`，其数据库方法及 H5 支持分别核实，不套用小程序结论。

**先实际读取部署预期**：新建或修改业务时，先执行 `printf 'INTEREST_CARD_DEPLOY_MODE=%s\n' "${INTEREST_CARD_DEPLOY_MODE-}"`，再进入下面的服务端判断。不能只读取 `APP_ID`、`DATABASE_TYPE` 或 ServiceID 后推断模式，也不能未执行读取就当作缺失；只有实际读取为空才按旧工程 `vefaas` 兼容。`none` 与明确要求真实 AI、MySQL 等服务端职责冲突时，先说明当前不支持并结束该需求，不初始化工程、开库、探测模型权限或生成替代业务。

**平台部署预期与工程实际实现**：业务生产前读取 `INTEREST_CARD_DEPLOY_MODE`（缺失按 `vefaas`），按 `references/common/server-requirements.md` 判断。`none` 允许纯前端、随包数据及合规的前端云数据库调用；需要模型生成、服务端 OpenAPI、MySQL、外网代理、定时任务或可信计算时说明当前不支持，不生成业务服务端或申请 ServiceID。已有工程先完成实际代码迁移，保留 UI、身份与数据；不能只翻 Empty 标记。`card-routing.json.server_deploy_mode` 声明工程实际实现，发布前 verify 检查，平台允许 `vefaas` 的工程也可实际采用 `none`。仅支持 `none` / `vefaas`，其他模式报配置或版本异常，不生成替代实现。

**能力限制先于专项实现与验收**：按 [硬约束与阻断](references/common/server-requirements.md#兴趣卡硬约束与阻断) 处理云数据库、排行榜及存量后端的冲突。`none` 下无法完整迁移时只保留现场并报告阻断，不继续实现受限后端；verify 或 Compress 成功不表示完整业务可交付。

**无服务端响应协议**：按 `references/common/server-artifacts.md` 与 `references/common/card-data-model.md` 对齐网关 / FaaS 的 `{"success":true,"data":"{\"__noServer\":true}"}`。严格识别 `data` 解析后顶层 `__noServer === true`，保留有效 `stateData` 优先级，停止业务接口兜底；可用随包内容继续渲染，否则展示 Empty。旧 `{}` 沿用原兜底，续改旧卡需局部同步解析器、数据源及页面状态。

**服务端切换**：已有工程按 `server-artifacts.md` 由 Agent 局部同步解析器、数据源、业务模块、必要工程入口和实际 CLI 依赖，再声明配置、重启并验收；不要求重新安装。保留两域默认 `/api/dy_card/data` 接口及模块，Empty 按实际业务依赖判断。完成 [模板与实际版本核对](references/common/server-artifacts.md#切换前核对模板与实际执行版本)，保留 UI、身份及仍需的业务；CLI 本地受保护脚本交平台修复后拉取。

**预检、发布与排障**：用户要求预检、发布/重新发布、提交审核或排查已有问题时，先加载 `microapp-debug-pipeline` Skill，按其实际绝对路径读取并分流；缺失时停止依赖该 Skill 的操作并报告阻塞。发布预检由 CLI `precheck` 运行完整项目 `pnpm verify` 并完成 Agent 检查，普通开发校验不自动获得发布标记，也不把项目 `scripts.verify` 改成 `precheck`。


**仅基础信息任务优先**：用户只要求补齐或修改名称、图标、简介、搜索别名、搜索标签（包括附截图说“补齐这些信息”）时，直接读取 `${SKILL_DIR}/references/microapp/microapp.md`「基础信息」，执行读取、非空字段保存和回读确认。本分支优先于后续生产路由、工程准备、校验与交付检查，只执行本轮资料相关检查；不重做玩法规划、不初始化工程、不改业务代码，不额外配置隐私或类目，也不为此生成代码提交。同时有业务修改需求时，继续原任务并在交付前完成资料处理。仅生成图标或在回复中列出资料，不算已保存。

**持续渲染补充约束**：仅在目标允许 Canvas 时执行。涉及渲染生命周期或后台绘制时，写代码前读取 `${SKILL_DIR}/references/common/canvas-2d.md` 第 4 节及其“Timer 渲染与异步恢复约束”，按资源清单修复并执行调度器、页面两层行为验收，适用项通过后交付。
交付渲染生命周期改动前，重新读取上述补充末尾的“导出前最后一轮检查”，执行各适用行为断言并修复失败项。
匹配 `createCardRenderScheduler` 或 V553 指尖谜题源码时，按 Canvas 第 4 节执行随包行为验收脚本；根据实际失败修复并复跑后交付。

**主应用页面生成**：本包执行上游主 Prompt 已绑定的页面生成入口。新工程遵守服务端生成策略；已有工程沿用实际 renderer，灰度配置变化不触发迁移。纯文案续改沿用原豁免。仅 Widget 或独立 H5 沿用各自流程。SAR 游戏制作遵循游戏 Skill，落地页按主应用策略选包，业务是否需要服务端不影响选型。

**判定先于一般需求澄清**：先用已有信息匹配 OpenAPI、判定服务域和工程状态；已有工程需要取消冲突能力或关闭账号数据能力时，先发起确认，再问玩法、页面或交互细节；无冲突首次开启直接实施。只有缺失信息会改变数据主体、API 匹配或服务域时，才先问一个最小必要问题；证据不足时保持工程现状，不默认开放域。

**封闭域读库入口**：统一按 `${SKILL_DIR}/references/common/closed-domain-readonly-db.md` 的存储分流执行。本 Skill 下文 `queryClosedDomainReadOnly()` 仅适用于 MySQL；云数据库使用该规则引用的封闭域 SDK 入口，保持只读。

**实现前 API 判定**：初始化或写业务代码前先加载 `douyin-interest-card-capability/SKILL.md`，按其流程阅读能力索引和选中的 OpenAPI 详情，再按数据主体、用途和返回字段匹配 API。将匹配事实交给 `server-requirements.md` 统一判断必要性，仍需服务时再进入 `${SKILL_DIR}/references/common/private-data-intent-routing.md` 确认服务域与 action；无需业务服务时不进入默认开放域初始化。不要求用户点名 API/封闭域，不用固定名单或关键词，命中封闭域用途按路由实施，不另行请求封闭域 OpenAPI 使用确认。能力 Skill、索引或命中详情缺失/为空就停止，不以 `card-routing.json`、`.env`、历史记忆、默认开放域或已迁除的本地 OpenAPI 文件替代，无匹配也记录。年龄、性别等字段名本身不决定来源或服务域；结合用户说明、业务场景及工程数据流区分平台用户上下文、表单输入和已有业务数据。来源不明且影响 API / 服务域时先做最小澄清，不默认平台取数，也不擅自改成手填。同一新项目若已匹配封闭域高敏 API，又明确要求初始化商品目录等非卡片业务库，按该 API 判定封闭域并执行 `initialize_closed`，商品目录在开放域初始化和写库、封闭域卡仅用 `queryClosedDomainReadOnly()` 读取最小结果，不能把用户属性改成普通参数或因商品库写入把卡片判为开放域；只有多个主体或口径的差异会改变 API / 服务域判定时，才先用业务语言澄清并保持现状。首次写文件前完成：`数据主体与用途 → API 匹配或无匹配 → 服务端必要性 → 授权/服务域 → 工程状态 → action`。已加载且内容仍可用时复用，缺失或有更新时补读。

**封闭域 OpenAPI 使用**：封闭域 OpenAPI 不再增加 Agent 侧使用确认：首次接入和后续新增能力均不调用 `ask_user_question` 询问是否允许使用，不等待或生成项目级 `accepted` 结果；按当前 OpenAPI 原子详情 的服务域与接口要求直接实现。OAuth、平台权限与运行时鉴权仍按接口文档执行。

**SDK 文档**：普通小程序和兴趣卡落地页查 `${SKILL_DIR}/sdk-docs/taro/llms.txt`，OpenCard 查 `${SKILL_DIR}/sdk-docs/opencard/llms.txt`；按 `${SKILL_DIR}/references/common/fullstack.md`「SDK 文档查阅」先核对当前工程依赖与 `sdk-docs/versions.json`，再沿索引只读本轮所需 API。文档随 Skill 构建刷新并交付；SDK 升级或版本不一致时重新核对实际包的公开导出与类型，避免沿用旧契约。信息足够就实现，类型和源码仅用于补缺或排错。

**依赖升级依据**：`@open-dy/vibecoding-cli`、`@open-dy/vibecoding-sdk-taro`、`@open-dy/vibecoding-sdk-opencard` 及 `@open-dy/opencard-taro` 按当前 Skill 的 `${SKILL_DIR}/templates/taro/`、`${SKILL_DIR}/templates/fragments/opencard/` 代码实现和完整依赖声明升级。先读取模板再比较现有工程，按 `${SKILL_DIR}/references/common/fullstack.md`「依赖更新」局部合并所需变化；除用户明确指定其他版本目标外，不查询远端最新版本，不使用 `@latest` 或 `update --latest`，不以安装最新版代替模板接入。

**已有工程续改优先**：任何初始化或补装之前先判断目标工程是否已有项目文件。已有工程先读 `${SKILL_DIR}/references/common/legacy-project-compatibility.md`，只为本轮明确需要的升级或新能力做最小改动；缺少 `card-routing.json`、SDK 或 OpenCard 不能触发初始化，也不能据此推断服务域。原工程没有封闭域能力而本轮需要时，按该 reference 完成服务、路由、启动和打包接入后再实现高敏调用；不能只在原 `server/` 加接口。

**业务生产前置判断**：入口分流后，新建、业务续改或优化写码，在初始化、开库及首次业务写入前读取 `${SKILL_DIR}/references/common/server-requirements.md`。先读取需求、能力详情和旧工程证据，统一判断全项目服务端必要性；仍需服务时再进入 `private-data-intent-routing.md` 处理服务域与冲突，之后按 `server-artifacts.md` 实施。无需服务时不走默认开放域初始化，旧项目按结论直接原地迁移；未知时继续调查并保留现状。专项规则补充事实后回到同一判断，不重复独立判定。仅资料、咨询、只读或已委托排障/发布的任务沿用前面的专用入口。

**数据库写操作前置检查**：先确认存库需求与 `DATABASE_TYPE`；`cloud_database` 按 `${SKILL_DIR}/references/common/cloud-database.md` 执行。已有明确存库需求时，MySQL 编写或修改 DDL / DML、迁移 / seed / ORM 写入代码，云数据库编写依赖 collection 的代码、调用 DEV 写工具或编写 `cloud-database/` 声明，以及 agent 执行这些写操作（含会迁库的 init / verify 与失败重试）之前，先读 `${SKILL_DIR}/references/common/database-preflight.md`，发现并实际调用项目数据库只读查询工具（MySQL 只传 SQL、不带 `CloudDatabaseQuery`，云数据库传 `CloudDatabaseQuery`）；有工具搜索能力时先搜索再判断工具缺失。根据 DEV / PROD 各自的结构、索引和目标数据证据决定代码、SQL 与声明；DEV 开通后暂不可见、首次发布前 PROD 尚未创建按该 reference 的生命周期分支处理，后者不阻塞生成或 DEV 预检通过后的验收；其他工具不可用或失败按该 reference 记录未知、保留初始化与声明，并在条件恢复后补查。此检查发生在开发阶段，不加入服务启动或业务请求。

## 定位

本 skill 服务**兴趣卡**产品线。完整产物由两部分构成，**一体不可拆分**：

| 产品术语（对外/编排） | 内部实现（目录/技术名，可写代码） |
| --- | --- |
| **兴趣卡** | `opencard/` 子应用（自定义 widget 渲染）+ 根目录 `feed/feed-card.json` |
| **兴趣卡落地页** | 工程主应用 `src/`（Taro 页面）+ 共享 `server/` |

- 本 `SKILL.md` 只承载产品入口、路径约定、场景路由和通用约束。
- 目标工程根固定为 **`/workspace/project/card-app`**（不是 `microapp`）。
- 具体目录、命令、端口、初始化与实现细则通过 `references/` 渐进式披露。
- 面向用户的输出只用「兴趣卡」「兴趣卡落地页」；`opencard`、`feed-card.json`、`dy_card` 等仅供 Agent 内部执行。

**资源与版本一致性**：具体初始化、补装和校验命令以本 Skill 的对应 reference 为准。经路径核对仍缺少必读规则，或脚本不支持文档中的参数时，停止依赖该能力的操作并报告具体不匹配；不得删掉服务域参数、跳过必读规则或改用默认服务域继续。

## 路径约定

- 先解析本文件的绝对路径，再把所在目录记为 `SKILL_DIR`。
- 打开、检索或执行本 skill 内资源时，一律使用绝对路径，例如 `${SKILL_DIR}/references/microapp/microapp.md`。
- 再定位已加载的 `douyin-interest-card-capability/SKILL.md`，把其所在绝对目录记为 `CAPABILITY_SKILL_DIR`。标准安装结构下它与本 Skill 同级，可从 `SKILL_DIR` 的父目录解析；必须以实际加载文件为准，不能用当前工作目录拼路径。
- 客户端 API、组件、服务端 OpenAPI 的索引、原子详情和公共调用规则从 `${CAPABILITY_SKILL_DIR}` 读取；不能把 `CAPABILITY_SKILL_DIR` 复用为 `SKILL_DIR`，也不能回退到已迁除的本地能力索引。OpenCard 小程序跳转的预加载生成规则读取本 Skill 的 `references/opencard/api.md`。
- 若能力 Skill 未加载，或其 `SKILL.md`、索引、命中详情缺失/为空，停止依赖该能力的实现并报告缺少的 Skill 或文件。
- 不要只写 `SKILL.md`、`references/...`、`templates/...` 这类相对路径，工作目录变化时容易读错文件。
- 文件找不到时，从当前 Skill 清单或加载结果重新确认所属 Skill 的实际根目录与当前入口，恢复后重读；仍缺失再报告，不向用户索取内部文件。
- 业务代码只写入已初始化的目标项目；除非用户明确要求修改 skill 或模板，否则不要改 `SKILL_DIR` 下的 `templates/`、`references/` 或脚本。

### 工程根（硬约束）

| 变量 | 路径 |
| --- | --- |
| `APP_ROOT` | `/workspace/project/card-app` |
| `FRONTEND_SRC` | `/workspace/project/card-app/src`（兴趣卡落地页） |
| `SERVER_ROOT` | `/workspace/project/card-app/server` |
| `OPENCARD_ROOT` | `/workspace/project/card-app/opencard`（兴趣卡） |
| `RUNTIME_URL` | `http://localhost:10086/` |

**禁止**写入 `/workspace/project/microapp` 或其它未约定根目录。场景扩展目录由对应路由规定。

## 公共资源

| 资源 | 用途 | 读取/执行时机 |
| --- | --- | --- |
| `${SKILL_DIR}/init.sh` | 初始化 `card-app` 基础模板，并可注入兴趣卡（`opencard/`） | 只按已加载 reference 的命令执行 |
| `${SKILL_DIR}/scripts/install-opencard.sh` | 给兼容的 `card-app` 安装兴趣卡子应用（`opencard/`） | 仅当本轮确需 OpenCard 且工程符合脚本声明的模板前提时执行；旧结构先读兼容 reference |
| `${SKILL_DIR}/templates/taro/` | 兴趣卡落地页基础 Taro + NestJS 模板 | 修改模板或排查初始化问题时查看 |
| `${SKILL_DIR}/templates/fragments/opencard/` | 兴趣卡子应用片段模板（目录名 `opencard/`） | 修改/排查兴趣卡模板时查看 |
| `${SKILL_DIR}/references/common/fullstack.md` | 兴趣卡与落地页共用的前端、服务端、工具调用、UI/UX、校验约束 | 读取具体场景 reference 后必读 |
| `${SKILL_DIR}/references/common/runtime-environments.md` | 三类运行环境、服务端变量判定、前端入口、审核识别及数据库资源边界 | 涉及环境分流、数据库资源选择、预览或部署问题时必读 |
| `${SKILL_DIR}/references/common/server-requirements.md` | 唯一服务端必要性前置判断、全项目证据、存量当前到目标映射与专项结论更新 | 业务生产任务在初始化、开库及写码前必读，先形成必要性结论再处理服务域与冲突 |
| `${SKILL_DIR}/references/common/server-artifacts.md` | 按前置结论执行代码迁移、服务端声明、骨架与产物验收 | 前置判断及所需服务域/冲突处理完成后读取；实现后复核声明与验收 |
| `${SKILL_DIR}/references/common/database-preflight.md` | MySQL 与云数据库写前的 DEV/PROD 只读预检：工具发现、查询参数、证据记录与双环境逐项判断 | 已确认存库需求，且本轮涉及数据库接口、MySQL DDL / DML / 迁库 / seed / 导入，或云数据库 collection / 索引 / 文档写入与 `cloud-database/` 声明及其失败重试前必读 |
| `${SKILL_DIR}/references/common/database-initialization.md` | MySQL 异步迁库、大 SQL 分批与接口依赖就绪 | `DATABASE_TYPE=mysql` 且本轮涉及数据库接口，或编写/执行 MySQL DDL、DML、迁库、seed、导入及失败重试前必读 |
| `${SKILL_DIR}/references/common/closed-domain-readonly-db.md` | 封闭域只读 DB 的环境分流、SQL 限制、代理协议与 verify 约束 | 只有封闭域服务需要读 DB 时读取 |
| `${SKILL_DIR}/references/common/cloud-database.md` | 小程序客户端数据库入口、分端支持与类型缺失判断、云数据库初始化与 PROD 声明、服务端 SDK 合同 | 判断云数据库能否由前端直连时先读客户端章节；`DATABASE_TYPE=cloud_database` 且已确认存库需求，或涉及已有云数据库操作时按全文流程执行 |
| `${SKILL_DIR}/references/common/database-tools.md` | 数据库类型识别、用户说明口径、初始化与项目数据库工具调用 | 识别或说明数据库类型、数据库开通或项目数据库工具调用前必读 |
| `${SKILL_DIR}/references/common/code-quality.md` | 线上 badcase 共性稳定性规则（可选） | 用户要求依据线上 badcase/周报做稳定性检查或预防同类问题时读取；普通生成沿原流程 |
| `${SKILL_DIR}/references/common/business-experience.md` | 业务实现经验与交互验收要点 | 按图片、截图或设计稿还原时，在需求拆解与设计前必读「图片还原要覆盖可识别的交互」；涉及筛选联动、数据数量、重复内容布局、AI 生图、Agent/workflow 结果解析或接口/数据库结果验收时必读对应条目 |
| `${SKILL_DIR}/references/common/leaderboard.md` | 兴趣卡与落地页通用排行榜规范（仅开放域支持、四榜周期、前 100 名展示、按 `DATABASE_TYPE` 建模、卡片同风默认头像池、落地页自动授权弹窗最多 2 次与禁手改名片） | 需求提及排行榜、榜单、积分榜、排名、荣誉榜、冲榜或我的名次时必读 |
| `${SKILL_DIR}/sdk-docs/{taro,opencard}/llms.txt` | SDK 业务 API 的 AI 索引、签名、配置字段和示例 | 按 `fullstack.md`「SDK 文档查阅」从索引定位所需 API；没有详细文档时只补查对应公开导出与类型 |
| `douyin-interest-card-capability`：`${CAPABILITY_SKILL_DIR}/SKILL.md` | 兴趣卡落地页和卡片的客户端 API、组件、服务端 OpenAPI 能力索引与原子详情 | 生成或审查任何平台能力前先加载；按用途阅读能力索引，再读取选中项的详情 |
| `${CAPABILITY_SKILL_DIR}/references/common/openapi/guide.md` | OpenAPI 公共 SDK、授权与 token 管理规则 | 命中 OpenAPI 且原子详情要求读取公共规则时读取 |
| `${SKILL_DIR}/references/common/private-data-intent-routing.md` | 兴趣卡开放域 / 封闭域意图识别、迁移和路由一致性 | 每次生成或改造兴趣卡时，在初始化和写代码前必读 |
| `${SKILL_DIR}/references/common/legacy-project-compatibility.md` | 历史工程续改的只读检查、最小升级、冲突停止条件与状态交接门槛 | 目标工程已存在，且本轮需要续改或判断是否升级时必读 |
| `${SKILL_DIR}/references/common/privacy-service-consent.md` | 封闭域 OpenAPI 调用边界（不增加 Agent 确认） | 准备生成实际高敏 OpenAPI 调用时必读 |
| `${SKILL_DIR}/references/common/card-data-model.md` | **仅兴趣卡**（`opencard/`）的 CardDataModel、dy_card/data、读写分离 | 兴趣卡涉及服务端接口时必读 |
| `${SKILL_DIR}/references/common/first-screen.md` | 首屏资源预加载与真实可交互时间（Actual TTI） | 生成或修改主应用、兴趣卡首屏时必读。按实际资源配置主应用 `preloadDataList`，按各页面真实就绪时机接入 `__lynx_timing_actual_tti`，两者独立判断 |
| `${SKILL_DIR}/references/common/canvas-2d.md` | Canvas 2D、小游戏、逐帧动画等规范 | 仅需求命中 Canvas/游戏/动画且没有 Three.js / WebGL / 3D 信号时读取 |
| `${SKILL_DIR}/references/common/canvas-3d.md` | 兴趣卡与落地页的 Three.js `0.160.1`、Canvas V2 WebGL、Canvas 首帧常驻、模型资源与生命周期规范 | 需求命中 Three.js、Canvas 3D、WebGL 3D、OrbitControls、GLTF/GLB、3D 模型展示或拾取时必读；Lynx 落地页按本轮入口完成 Canvas 配置与初始化 |
| `${SKILL_DIR}/references/microapp/microapp.md` | 兴趣卡落地页入口、适用边界、初始化、命令、主应用实现规范 | 所有场景必读；兴趣卡 UI 不得写在主应用 `src/` |
| `${SKILL_DIR}/references/microapp/audit-compliance.md` | 兴趣卡审核规则与合格/不合格示例 | 首次生产时读取，作为生产要求，不据此验收；用户要求检查时再按指定范围核对 |
| `${SKILL_DIR}/references/microapp/miniapp-open-card.md` | 宿主实际内嵌 `MiniappOpenCard` 的组件、数据隔离与配置约束 | 用户要求内嵌，或封闭域结果需在落地页呈现时必读 |
| `${SKILL_DIR}/references/opencard/opencard.md` | 兴趣卡（`opencard/`）路径、安装、执行、源码范围与校验规范 | 兴趣卡场景必读 |
| `${SKILL_DIR}/references/opencard/closed-domain-card.md` | 封闭域兴趣卡的模式、Schema、服务端与验收 | `private-data-intent-routing.md` 判为封闭域，或用户明确要求封闭域时必读 |
| `${SKILL_DIR}/references/opencard/feed-card-shell.md` | 兴趣卡外壳 `feed/feed-card.json` 流程、素材与 `BgmConfig` 播放策略 | 兴趣卡场景必读；改自动播放、进落地页的播放行为或背景音乐压低音量时必读 |
| `${SKILL_DIR}/references/opencard/bgm-catalog.json` | 兴趣卡 BGM 曲库兜底（按 `summary`/`tags` 匹配；全部条目可作循环 BGM） | 用户明确要求曲库/默认音乐，或生成失败需要兜底时必读 |
| `${SKILL_DIR}/references/opencard/bgm-pe.md` | 调 `mm_tool_music_*` 前的 PE 编译规范（风格/BPM/循环禁令；无人声用 `is_instrumental`） | 写 `BgMusicUrl` 默认优先读取；仅显式曲库/默认音乐或失败兜底路径可不读 |
| `${SKILL_DIR}/references/opencard/taro-dsl.md` | 兴趣卡 Taro DSL / TSX 输出层约束 | 生成或审查兴趣卡页面/组件/TSX 时读取 |
| `${SKILL_DIR}/references/opencard/components.md` | 兴趣卡组件白名单与属性边界 | 涉及组件导入、图片资源、Canvas 时读取 |
| `${CAPABILITY_SKILL_DIR}/references/opencard/runtime.md` | 兴趣卡 Taro 运行时调用约束与 `useCardTaro` | 涉及 API / useCardTaro 时读取，并继续检索对应 API 原子详情 |
| `${SKILL_DIR}/references/opencard/api.md` | OpenCard 小程序跳转预加载规则 | 页面存在实际小程序跳转时读取“小程序跳转预加载”章节；无跳转不生成 `preloadMiniApp`，主应用首屏资源另行判断 |
| 目标工程 `DESIGN.md` | 视觉/布局的唯一来源（douyin-interest-card-design 产出；含选中 Layout / Component 参考、适配方案与 Taro 参考路径） | 实现 `opencard/src` UI 前必读；没有则先走 douyin-interest-card-design |
| `${SKILL_DIR}/references/opencard/rendering.md` | 兴趣卡 Lynx CSS **能力表**（某属性是否可用），不是视觉规范 | 实现或改写参考 CSS 前读取 |

## 场景路由

本产品线**只有一条生产链路**：兴趣卡 + 兴趣卡落地页。不弹形态选择，不生产「仅卡」或「仅落地页」，不做数据型独立分支。

**硬约束（reference 读取）**：

下列服务域流程只消费 `server-requirements.md` 的已确认结论：无需业务服务时按 `server-artifacts.md` 实施，不进入默认开放域初始化；仍需服务时再处理服务域与冲突，未知时继续调查并保留现状。

1. 必须先读 `${SKILL_DIR}/references/microapp/microapp.md`，确认落地页入口、`APP_ROOT=/workspace/project/card-app`、初始化边界。
2. 必须继续读 `${SKILL_DIR}/references/opencard/opencard.md`；主应用规则不得外溢到 `opencard/`，除非 opencard reference 明确要求复用。
3. 写任何兴趣卡代码前须确认已存在 `opencard/`。新工程按 reference 初始化；已有工程缺少 `opencard/` 时先读兼容 reference，只有确认本轮需要且脚本前提满足后才补装，不能覆盖或重建旧工程。
4. **兴趣卡视觉/布局**：以目标工程 `DESIGN.md` 为准（由 douyin-interest-card-design 产出）。没有则先产出，再按文档实现 `opencard/src` UI。本 skill 不维护 token、widget 视觉 CSS。Layout / Component 仍是参考，不是固定模板；命中时必须按 DESIGN.md 路径实际读取 `example.tsx` / `example.css`，再结合当前业务适配。实现或改写参考 CSS 前读 `rendering.md`。
5. 兴趣卡 UI **只写** `opencard/src/`；兴趣卡落地页写主应用 `src/` + 共享 `server/`。
6. **先判服务域，再初始化或写码**：读取 OpenAPI 原子详情 与 `private-data-intent-routing.md`，将数据需求匹配到具体能力；命中封闭域高敏方法时，兴趣卡 CardData 和 `/api/dy_card/data` 路由到 `closed-domain-server/`。已有工程先判定当前服务域；缺少 `card-routing.json` 时不得推断服务域。已有开放域工程首次接入封闭域能力，且三项依赖事实均为 false 时，直接执行 `migrate_open_to_closed`，不调用 `ask_user_question`；存在外网 / 写库冲突且用户尚未作出选择时，先询问是否取消全部冲突能力，用户明确确认后才迁移。用户已拒绝或只同意取消部分冲突能力时，保留现状并结束本轮，不再追问剩余能力。封闭域转开放域仍须先确认取消相关账号数据能力。 需要确认时直接调用工具，不能只在正文模拟问题和选项；确认前保持工程不变。问询使用 reference 中的短模板，问题不超过两句；取消选项只写需取消的具体能力，另一项保留现状并停止本轮，正文及问询均不重新命名或描述替换卡片；使用业务语言，不向用户暴露服务域名称、内部 action 或工程路径。新项目初始化不属于域切换。封闭域卡只通过 `queryClosedDomainReadOnly()` 读取开放域业务数据；OAuth 授权不等于服务域确认。不得展示卡型选择或凭关键词猜测服务域。
7. 封闭域 OpenAPI 按 `privacy-service-consent.md` 的调用边界直接实现，不增加使用确认；已判定迁移时立即同步静态模式、CardData、路由和接口目录，迁移后重新读取并核对。用户已明确拒绝相关数据使用时停止该能力，不以公开数据伪装替代。混合新项目中，商品目录等非卡片业务在开放域初始化和写库，封闭域卡仅读取最小结果。
8. 用户要求内嵌，或经 OpenAPI 判定的封闭域结果及其派生 UI 需在落地页呈现时，读取 `miniapp-open-card.md` 并由宿主渲染容器；请求、处理和 UI 留在 `opencard/`，不得转运到普通 `src/` 或 `server/`。仅在 Feed 卡内使用封闭域能力时不额外内嵌。承载当前卡片须使用非空 `OPEN_CARD_ID` 和 `appId={OPEN_CARD_ID}`；不得以平台判断控制组件展示。

**仅本轮命中封闭域能力且历史工程缺少对应服务时**：按 OpenAPI 原子详情 与 `private-data-intent-routing.md` 完成服务域判定及必要的冲突确认后，先按 `${SKILL_DIR}/references/common/legacy-project-compatibility.md` 从当前 Skill 的 `templates/taro/closed-domain-server/` 引入独立的 `${APP_ROOT}/closed-domain-server/`，接入 workspace、启动、构建与 pack，再迁移卡片接口。`install-opencard.sh` 不会创建该服务；已有目录只合并缺失能力，不覆盖用户实现。服务未运行或未生成独立服务包，都不能视为迁移完成。 若迁移后需由宿主内嵌卡片，还须按该 reference「历史项目的内嵌卡预览兼容检查」核对 CLI / 自有启动器与实际 runner 的参数传递及宿主预览；仅升级 runner 不算完成接入。 未命中封闭域能力时，不因缺少 `closed-domain-server/` 补建服务或迁移接口。

| 场景 | 触发词/信号 | 必读 reference |
| --- | --- | --- |
| 新建个人页作品（外场默认） | 外场首次创作 / 新建项目（默认直接按个人页作品生成，无需用户显式指定“个人页作品”）；或用户明确要求新建个人页作品 | 先读取 `${SKILL_DIR}/references/common/post-card-differences.md`，初始化后直接按个人页作品规范实现并准备 BGM |
| 已有个人页作品续改 | `config/card-routing.json` 中 `cardType=post`（含默认新建或已升级的作品） | 先读取 `${SKILL_DIR}/references/common/post-card-differences.md` |
| 存量兴趣卡升级为个人页作品 | 用户明确要求将现有兴趣卡升级为个人页作品，如“升级为个人页作品” | 先重新读取 `${SKILL_DIR}/references/common/upgrade-to-post.md` |
| 兴趣卡 + 兴趣卡落地页（默认） | 兴趣卡、兴趣卡落地页、生成卡、卡片主题/样式/场景；以及历史同义：Feed 卡、自定义 Feed 卡、opencard、用户异形卡、小花卡 | 首次生产时先读 `audit-compliance.md`，再读 `microapp.md`、`opencard.md`、`fullstack.md`；涉及服务端接口再读 `card-data-model.md`；页面/组件/TSX 读 `taro-dsl.md`；组件属性/图片资源/Canvas 读 `components.md`；API/`useCardTaro` 读 `api.md`；视觉/布局/CSS 效果读 `DESIGN.md`；Lynx 属性能力读 `rendering.md` |
| 兴趣卡落地页改造（工程已含 opencard） | 改落地页、加页面/接口、扩展功能；只修改本轮涉及的部分，保留未涉及的卡片业务 | 先读 `microapp.md` + `fullstack.md`；若同步改卡再读 opencard 系列 |
| OpenCard 状态共享 / 落地页交接（仅封闭域） | OpenCard 使用封闭域模式，且需求明确要求 Feed 跳转后，由落地页内嵌卡保留并恢复用户在 Feed 中产生的交互状态 | 读取 `${SKILL_DIR}/references/opencard/state-sync.md`；内嵌方式读取 `${SKILL_DIR}/references/microapp/miniapp-open-card.md`。 |
| Canvas/小游戏/持续动画 | Canvas、画布、游戏、粒子、`requestAnimationFrame`，且没有 Three.js / WebGL / 3D 信号 | 先读所属场景 reference 和 fullstack；普通 2D 绘制再读 `canvas-2d.md`，SAR 引擎不直接套用普通 2D 游戏工具 |
| Three.js / Canvas 3D / WebGL | Three.js、threejs、Canvas 3D、WebGL 3D、OrbitControls、GLTF、GLB、3D 模型、3D 拾取 | 先读所属场景 reference 和 fullstack，再读 `canvas-3d.md`；兴趣卡侧还须读 `components.md`、`api.md`、`taro-dsl.md`、`rendering.md`；同一需求另含独立 2D 绘制时才同时读 `canvas-2d.md` |
| SAR 游戏制作 / 卡内试玩（sar_game） | 仅当本轮 query 明确指定用 SAR 引擎或 SAR 制作或修改游戏 | 先读 [SAR 总入口](references/sar/sargame.md)，2D 加载 `sar-2d-game`，3D 加载 `sar-3d-game` 的制作规范；按总入口的[音频接入与验收](references/sar/sargame.md#背景音乐与其他音频资源)在两端接入循环 BGM 与玩法音效，联合构建关闭 Feed BGM；按端读取[落地页接入](references/sar/docs/fullapp/integration.md)或[卡内试玩接入](references/sar/docs/card/integration.md)；卡端新建或修改隐藏恢复、加载、输入时读取[生命周期](references/sar/docs/card/lifecycle.md)，长按按卡内接入执行；卡端源码索引仅在定制或报错时读取，构建与交付按总入口执行 |
| 排行榜 / 积分榜 / 荣誉榜 | 排行榜、榜单、积分榜、荣誉榜、排名、冲榜、我的名次、Top 榜 | 先按 `private-data-intent-routing.md` 完成写库依赖与服务域判定（仅开放域支持排行榜，封闭域不支持），再读 `${SKILL_DIR}/references/common/leaderboard.md`、`card-data-model.md`、`database-tools.md`（按 `DATABASE_TYPE` 继续读 `database-initialization.md` + `database_specification.md` 或 `cloud-database.md`）；涉及落地页授权同步核对 `microapp.md`「隐私协议」 |

触发词归一化：忽略大小写、空格和中英文间隔。历史说法「自定义 Feed 卡 / Feed 卡 / 小程序落地页」在本 skill 内一律映射为「兴趣卡 / 兴趣卡落地页」，**不向用户询问 Feed 卡类型**。

`custom_schema` 是已废弃的输入别名：在意图识别或只读决策阶段，只能归一为**固定 OpenCard**；不得把它解释为 JSON Schema、Feed 卡类型或模板契约，也不得因这个词提及、读取或生成 `feed/feed-card.json`、`feed/custom-card-schema.json`、`TemplateType`、`TemplateStyleType` 或 `custom_component`。后续已经进入常规兴趣卡实现时，是否生成卡片外壳文件只由默认产品链路决定，不是由该历史别名触发。

OAuth 的能力解释、授权与实际实现按 `private-data-intent-routing.md`「OAuth 判定与任务范围」处理；不因接口需要 OAuth 就判为封闭域，也不限制用户回复为固定句式。

服务域分析属于内部决策。等待切换确认时，正文与 `ask_user_question` 都只展示简短业务问题、影响与继续/停止选项，不展示内部服务域名称、action、接口 key、配置路径或迁移方案；不要先输出技术分析再询问。尚未回答时等待，拒绝或含糊时保留现状并结束本轮。确认后的实际实施保留既有 UI，局部合并卡片配置、路由和相关接口，再执行 `build:pack`、核对产物并运行 `pnpm verify`；未运行时如实说明。

## 标准工作流

以下是普通业务流程；SAR 游戏按场景路由的总入口执行，宿主服务域、数据安全与卡片公共约束仍适用。

**服务端判断与产物**：按 `server-requirements.md` 先形成必要性结论，仍需服务时完成 `private-data-intent-routing.md` 的服务域与冲突处理，再按 `server-artifacts.md` 初始化或原地迁移。实现后、验证和打包前按后者复核代码、路由及逐域 Empty 声明；业务依赖变化时先更新前置结论。

**服务端声明一致性**：按 `references/common/server-artifacts.md` 分别声明服务域与部署方式。`cardData.serviceDomain` 始终为 `open` 或 `closed`，供前端能力、数据库和构建使用；无服务端仍保留该字段，只将 `server_deploy_mode` 设为 `none`、两域 Empty 设为 `true`、业务路由设为空。verify 按 Empty 跳过业务服务探测，仍检查真实业务注册和请求；不得把服务域改成 `none` 或仅翻标记绕过校验。

**使用边界**：`pnpm verify` 检查工程能否构建、服务与基础运行是否正常；E2E 检查真实交互、跳转和业务结果，关键截图另做视觉复核，三者不能互相替代。verify 按编排 prompt 的触发规则执行，不重复拆跑内部检查。

**生成与续改 E2E 门禁**：首轮同步创建主路径用例，在 verify 后完成无图功能检查和关键图复核。非首轮只维护并运行受影响 Case：预期变化同步改脚本，新增行为或缺陷修复补最小用例，可见变化再复核同范围关键图；影响不明时才全量，无预览影响可跳过并说明依据。具体流程按同级 `douyin-interest-card-browser/references/e2e.md`，不得用手动 CLI 代替可重跑用例。

PCSDK 功能排障先区分工具未派发与业务未完成；按 browser Skill 在复现前准备 network/日志 cursor，保留失败证据与缺失标记，再交 Debug 流程定位 handler、请求和状态，不事后补监听或盲目重放。

1. 解析 `SKILL_DIR`，先按入口分流，再读 `microapp.md` 与 `server-requirements.md`；按其顺序读取需求、能力详情及已有工程证据，形成必要性结论，仍需服务时再处理 `private-data-intent-routing.md` 的服务域与冲突。之后读 `opencard.md`、`server-artifacts.md` 与其它必要 reference；首次生产时同时读 `audit-compliance.md`，作为生产要求，不据此验收。读取与前置决策完成前不要初始化、开库或写业务代码。
2. 从 reference 取得目标根目录（**必须为** `/workspace/project/card-app`）、源码目录、真实服务域、初始化/补装、启动/构建/lint 与校验 URL；从 common 取得前后端与校验约束。
3. 若目标项目不存在：按服务域执行 `bash "${SKILL_DIR}/init.sh" /workspace/project/card-app --with opencard --opencard-service-domain <open|closed|none>`。若已存在：先按 `legacy-project-compatibility.md` 检查工程；缺 `opencard/` 且确认符合最新模板前提时执行补装。已存在 `opencard/` 时按 `server-artifacts.md` 局部续改；服务依赖或服务域变化由 Agent 同步相关代码、入口和实际依赖，保留默认接口、UI 与身份。**禁止** re-init 覆盖已有业务代码。
4. 实现前探查真实文件：`package.json`、workspace、源码目录、配置、组件、网络层、服务端模块。读取片段不代表完整文件；修改前按 `fullstack.md`「工具调用策略」核对首行与读取范围，禁止按截断片段整文件覆盖或补重复 import。
5. 业务数据流：按 `server-requirements.md` 的必要性结论选择真实随包内容、前端计算、前端直连云数据库或服务端实现，不用本地常量冒充实时数据或接口结果。何时设计 DB、是否开通以编排 prompt 的存库需求判定为准，不要自行推断。确认涉及数据库后，在编写/执行 DDL、DML 或云数据库写入、声明前先完成本 Skill 的“数据库写操作前置检查”，不能等到 SQL 或声明写完、写入失败后才查询。兴趣卡服务端 → 先读 `card-data-model.md`，定 `types.ts`，再实现 `/api/dy_card/data` 与 `resolveCardData()`。需要服务端的落地页业务 → 按 `fullstack.md` 先验收 server，再写前端；前端直连分支验收实际 SDK 读写。
6. 若用户指定飞书文档/表格/Base/云盘/在线文件作数据源并要求导入落库：必须真实访问解析后再写库；飞书文档用文档类工具、表格用表格类工具。读取失败则暂停并说明，禁止用 mock 冒充。
7. 视觉/布局/样式 CSS 以实现侧 **`DESIGN.md`** 为准（douyin-interest-card-design 产出）。读取 Layout / Components、参考资产路径、各状态信息组织、Header / Footer 决策和适配方案；实际读取选中的 `example.tsx` / `example.css` 后按业务适配，不整份复制。Widget 只负责宿主 Feed 卡内的自定义区域；宿主展示业务标题，并根据 `feed/feed-card.json` 的 `Button`、`ContentInfoList[0].PageIndex` 和 `ContentInfoList[0].PageURL` 提供进入落地页的入口。宿主元素不属于 Widget DOM，卡内不重复业务标题，默认不重复同语义入口。只有用户明确要求，或 `DESIGN.md` 记录已确认玩法需要在特定卡内状态提供落地页入口时，才实现真实跳转，目标须为本次工程中已存在的页面。保留模板的 `.widget-root` / `.widget-body` / FMP 和可选 Header、Footer 的同级关系；修改 `app.css` / `index.css` 前读取完整文件，优先局部修改，不能覆盖壳层，也不新建 `layout.css`。视觉值按 `DESIGN.md`，实现 CSS 先用 `rendering.md` 过滤 Lynx 能力。没有 `DESIGN.md` 时先走 douyin-interest-card-design。涉及排行榜时，`DESIGN.md` 须明确双端承载（卡内无滚动离散翻页 + 落地页结算前 3 摘要与完整前 100 名）并按本卡视觉风格规划 3～4 张 `1:1` 默认头像物料。
8. 首次有实际内容后，或用户明确要求补齐/修改基础信息时，按 `microapp.md`「基础信息」执行 `microapp_get_data_info → 构造非空 MicroAppInfo 补丁 → microapp_save_data_info → 同 AppID 回读确认`。只补空项或用户指定的修改项；已有字段齐全且未要求修改时跳过保存。禁止空对象保存，未回读确认不得宣称已补齐；搜索别名/搜索标签与隐私协议细则见同文件。
   本轮通过 `microapp_add_user_privacy_setting` 新增隐私项后，AI 在验证命中 JSAPI 前必须自行刷新右侧兴趣卡落地页模拟器；刷新后仍加载旧配置时再自行重启模拟器，等待页面就绪后重试原操作并核对实际结果。不能把刷新或重启转交用户，也不能用代码热更新、重新构建或等待代替模拟器页面重载；浏览器工具不可用时明确记录未验证，不得宣称隐私配置已在预览中生效。
9. 普通业务全部代码完成后执行 `pnpm verify`（见 `fullstack.md`）；纯文案替换的校验规则见编排 prompt。阻塞时说明失败阶段与未验证项。需要操作兴趣卡 Feed / PCSDK 落地预览时，读取同级 `douyin-interest-card-browser/SKILL.md`：可重跑的业务路径优先按下一项维护并执行项目 E2E；`pcsdk.mjs` 仅补充用于写用例前探索、一次性诊断、E2E 尚未封装的底层能力和未知结果对账，不手写 frame/CDP 探针，也不以手动 CLI 代替首次交付主路径。两种入口都不替代项目 verify。按其结果验收规则区分动作执行与业务通过；控件漏识别或结果未核对时保留未验证项，不总结为全部正常。
   Canvas 点触使用共享 CLI 的画布 ID 与相对坐标；长过程用条件等待，失败先读回执中的最后观测，不自建坐标脚本或固定 sleep 链。
   首次生成可运行内容后，按 `douyin-interest-card-browser/references/e2e.md` 仅在工程没有 PCSDK 套件时安装 `test/e2e/`。已有套件直接按项目代码维护，不再安装、升级或检查版本；非首轮只维护并无图运行受影响 Case，可见变化再复核同范围关键图，测试脚本有变化才做对应测试 `--check`，影响不明时才全量。未覆盖或未读图不得标为通过。
   命令以项目内指南、`--help` 和实际导出为准，缺少本轮必要能力才局部补齐；仅非首轮确认无可见变化时可用本地支持的 `--visual not-required` 并说明依据，首次交付、可见变化或影响不明保持默认视觉门禁。共享改动补相邻主路径，报告未加载和未覆盖范围。
   需要视觉验收时，等本批测试与截图完成后，并行读原图，分别给出结论，再批量登记；视觉复跑缺少原报告要求的图时仍未完成，超时取消 CLI 后仍须先对账，不自动重放；细则见项目 `E2E_GUIDE.md`，未读图不能标通过。

推荐顺序：**初始化（默认个人页作品） → 兴趣卡 → 兴趣卡落地页 → 基础信息（含 searchAlias/searchTag）/隐私协议 → 校验 → 截图检查 → 封面判断与按需制作（新建默认执行；存量仅 post）→ 交付**。

用户指定的触发点与结果优先于设计参考；默认玩法只补当前需求未指定的部分，不套用到独立需求。解析态按 `DESIGN.md` 替换或精简选项，避免与题图、题干、解析、操作堆叠。兴趣卡跳转目标必须是本次落地页工程中已存在的页面路径。

## 截图检查

**SAR 游戏例外**：通用截图流程可省略，仍按 [SAR 总入口](references/sar/sargame.md) 完成代码校验、联合构建、产物同步和本轮适用的[音频验收](references/sar/sargame.md#音频验收)。新接入 SAR 卡内试玩画布，或涉及卡内画布尺寸、留白、裁切、点击偏移时，执行[卡内画布尺寸排查与验收](references/sar/sargame.md#卡内画布尺寸排查与验收)。以下通用截图要求适用于普通业务。

代码校验完成后，按 `douyin-interest-card-browser` 维护并运行项目 E2E，完成无图功能检查和本轮关键图目检。兴趣卡使用默认 feed 场景。可重跑路径仍以项目 E2E 为准，临时探索和诊断才使用共享 `pcsdk.mjs`。

个人页作品（`cardType=post`）使用 `--preview-scene post` 指定宿主预览场景。个人页作品按“交付前检查”判断是否需要更新封面；需要时执行 `interest-card-cover` Skill。

## 通用约束

- 生成 `MiniappOpenCard` 时必须显式传 `initData` 普通对象；没有初始化数据写 `initData={{}}`，不得省略或传 JSON 字符串、数组、`null`、`undefined`。详细参数约束见 `references/microapp/miniapp-open-card.md`。
- 封闭域 Feed 点击后需在详情页展示卡片结果时，默认在宿主 detail 页用 `MiniappOpenCard` 承接，不建议放在首页 index；用户明确要求首页内嵌时按其需求实现。宿主跳转路由与卡内 `path` 的区分见同一 reference。

- 宿主 `card-app/` 使用 `pnpm` 管理依赖和执行脚本。
- 除抖音 AI 平台的 api-key 外，不要硬编码密钥、数据库凭据、完整域名或 `localhost` 到业务代码。
- 默认交付可运行产物。仅当用户明确表达只看视觉效果、静态设计或无需真实功能时，才允许纯视觉稿中的控件仅作展示；用户明确要求可交互原型、暂不接后端或使用示例数据时，可以使用本地数据，但交互与状态变化仍须可用。只说“先做一版”或“初版”不代表允许假交互。
- 可运行产物中，用户操作、状态变化、数据展示和最终结果须前后一致；所有表现为可操作的控件都须具有与其语义一致的行为和可见反馈。具体实现规则见 `references/common/fullstack.md`「UI/UX」。
- 是否开库以编排 prompt 的存库需求判定为准。待办 / 打卡 / 连击玩法或用户选择助手推荐方案，不等于要求数据库持久化；无存库需求时不新增存储实现、不调开通工具。存库需求沿用当前工程中用户此前已明确且未撤销的要求，不因本轮只回答玩法选择而清空；助手自行建议不算授权。有存库需求时必须先读取 `DATABASE_TYPE`：`mysql` 按 `fullstack.md` 执行 MySQL 流程，`cloud_database` 必须读取 `cloud-database.md`，禁止同时生成两套存储。`{{HasCalledDatabaseInitTool}}` 为 `false` 且需要首次开通时，按 `database-tools.md` 选择支持当前类型的初始化工具并显式传对应参数，再写相关实现；不得先写存储代码再补判定。
- 涉及数据库识别或向用户说明时，先读 `${SKILL_DIR}/references/common/database-tools.md`，核实当前项目实际 `DATABASE_TYPE`，按其引用的类型映射说明关系型 MySQL 或文档型云数据库；类型未确认时不猜测。工具名、脚本名、云托管与用户措辞都不构成类型依据；初始化与操作统一按该文档执行。
- 排行榜仅开放域支持（封闭域因无法写业务数据库不支持排行榜）：当用户明确要求排行榜 / 跨用户排名（而非仅点选助手推荐的玩法候选文案）时，属于真实持久化写库需求（`hasOpenDatabaseWriteDependency = true`），默认走开放域 `server/` 并按 `DATABASE_TYPE` 开通对应存储，严禁用本地 `Storage` 或内存假数据冒充多人榜单；与封闭域高敏账号数据能力同卡出现时一律按 `private-data-intent-routing.md` 先执行冲突问询。
- 外部数据源初始化 DB 时，先完成真实读取、解析和映射，再按 `DATABASE_TYPE` 落库：MySQL 的 `dev` 可在预检后通过 SQL 写入、`prod` 沉淀幂等 SQL / seed；云数据库的 `dev` 在预检后使用 `cloud-database.md` 指定的项目数据库工具、`prod` 按 PROD 预检结果生成 `cloud-database/seeds/` 声明。两类 `prod` 都禁止 Agent 直连写库。
- 第三方导入（含类型）、图标名、组件导出、Hook 必须核对实际 `export`；内部声明不等于公开导出，缺失时修调用侧，不修改依赖包补导出。细则见 `fullstack.md`「工具调用策略」。
- 当前 SDK 化 Taro 落地页模板使用独立包 `@open-dy/lucide-taro`，面向模型可按 `lucide-react` 的图标名和组件 API 理解；Taro 业务代码统一从 `@open-dy/lucide-taro` 导入，不要生成 `lucide-react`。OpenCard 不安装或使用该图标包。
- 优先复用模板已有组件、网络层、工具函数和服务端封装。
- 前端调用服务端接口必须兼容超时、网络异常、HTTP 错误和业务失败，提供可恢复的反馈并保留用户输入与已有有效数据，避免白屏、无限 Loading 或假成功；实现细则见 `references/common/fullstack.md`「服务端接口异常与前端体验」。
- 落地页默认使用 Taro 标准组件；兴趣卡（`opencard/`）默认无页面跳转和 TabBar。
- **禁止**在业务代码中编写 H5 / Web 端兼容分支：不要 `Taro.getEnv() === WEB` 双端降级、不要为 Camera/Map/Video 等写 H5 占位、不要按浏览器 DOM 思路实现。业务按抖音端（TT / OpenCard）语义编写；预览链路由模板内置能力承接，Agent 不得改写。
- 兴趣卡视觉/布局按 `DESIGN.md`，各状态无重叠、无裁边。禁止 CSS `@media` 和纵向滚动；空间不足时删减内容，不用覆盖或裁切硬塞。使用纵向 Flex 时先明确高度来源和余高去向，不让无关的同级区域同时增长；可选 Header / Footer 在当前状态无内容时不渲染。
- MySQL 与云数据库改动都按入口的“数据库写操作前置检查”执行，在计划中单列 DEV 与 PROD 只读预检；写 SQL、调用 DEV 写工具、编写声明或执行写操作前记录 `APP_ENV`、`EnvType`、`ProjectId = APP_KEY`、查询结果与代码/SQL/声明决策。MySQL 只有两侧预检均成功且同一表/列/索引/业务键数据均存在并符合目标，才考虑省略该项重复初始化；任一侧缺失、不符或未知都不能据此跳过，发布必须保留完整迁移链路。云数据库按 DEV 证据决定是否省略 DEV 工具写入，PROD 声明始终补齐代码依赖的集合与索引，数据操作按 PROD 证据与用户意图生成。
- 启动服务不得等待 SQL；迁库在独立 worker 异步执行，无关建表/写入/超大导入不阻塞服务与无依赖接口。依赖未完成/失败的 503 必须穿透 service/controller/响应包装层，包括卡片数据接口；禁止改成 HTTP 200、`success: true` 或默认演示数据。显式 `pnpm init-mysql-db` / `pnpm verify` 仍等待迁库结果，不能为通过验收吞掉错误。
- 已按编排 prompt 确认数据库需求并处理开通动作后，允许先完成不依赖真实连接的代码；外部服务也可先完成此类代码。仅 MySQL 使用 `pnpm init-mysql-db`；云数据库按 `cloud-database.md` 执行 DEV 工具初始化和 PROD 声明校验。
- 若用户 query 想要 AI 功能但未指明接入方式，优先调用 `ai-platform-llm-skill`。

- OpenAPI：准备调用抖音 OpenAPI 时必须先读 `${CAPABILITY_SKILL_DIR}/references/common/openapi/guide.md`；通过 `@open-dy/ai_coding_sdk/openapi` 使用，禁止生成项目内 `server/src/lib/openapi.ts`。
- 服务端涉及数据库或系统命令时，必须严格遵守 `${SKILL_DIR}/references/common/fullstack.md` 中的“SQL / 命令注入防护”；禁止通过拼接 SQL、`exec` / `execSync` / `sh -c` 等方式让前端可控输入直达数据库或 shell。
- 生成代码保持模块化；业务接口不要堆在模板示例入口。
- 仅开发/预览控制台噪声且不影响业务时忽略，不改工程绕开。

## 交付前检查

- 外场新建工程默认已是 `cardType=post` 个人页作品；个人页作品的新建、升级和续改均已按 `${SKILL_DIR}/references/common/post-card-differences.md` 实施，并核对 `feed/feed-card.json` 顶层的 `BgMusicUrl`。缺失或不合规时按作品差异规范补齐并通过 Feed 校验，即使本轮未改卡片 UI 也要检查。

**个人页作品封面收口（新建外场项目及 `cardType=post` 的代码生产或修改任务）**：按原流程完成本轮校验后，先处理封面，再调用 `done`。新建当轮及升级当轮均须执行 `interest-card-cover` Skill 制作、看图并保存封面；已有 `post` 工程续改时按以下步骤判断：

1. 结合本轮改动，判断现有封面是否仍准确呈现作品的标题、主体内容、背景和入口。不能仅因已有封面就跳过判断；无法判断时先查看已有封面。
2. 没有封面，或本轮改动影响封面呈现时，读取并执行 `interest-card-cover` Skill，按其流程制作、看图并保存；用户明确要求更新封面时也执行。
3. 确认现有封面不受本轮改动影响时，保留已有封面，不重复制作。
4. 制作失败或 Skill 缺失时，沿用封面 Skill 的执行预算和失败处理，说明封面未更新及原因，继续交付代码与预览。

- SAR 游戏按[音频验收](references/sar/sargame.md#音频验收)核对循环 BGM、玩法音效和切换生命周期。首轮或共享音频变更检查两端，单端变更检查受影响的一端。记录实测结果和未验证项。
- 改动首屏时，按 `${SKILL_DIR}/references/common/first-screen.md` 核对预加载清单与实际消费 URL、失败回退，以及遮罩撤下和主交互就绪后的 TTI 上报。
- 涉及持续渲染循环时：按 `${SKILL_DIR}/references/common/canvas-2d.md` 第 4 节核对引擎 pause/resume、隐藏停止、显示恢复与切换幂等；保留原有状态，不影响非渲染任务。
- 工程根为 `/workspace/project/card-app`，未误写 `microapp`。
- 本轮涉及前端服务端接口调用时，按 `fullstack.md`「服务端接口异常与前端体验」核对超时、网络异常、HTTP/业务失败及重试恢复，确认加载状态会结束、用户输入不会丢失，未验证项如实说明。
- 已读并遵循 `microapp.md`、OpenAPI 原子详情、`private-data-intent-routing.md`、`opencard.md` 等命中 reference。
- 用户提到场景启用中的抖音侧边栏、抖音 Feed、抖音搜索时，这三项都是这张兴趣卡本身，按兴趣卡和落地页处理。驳回原因看不清时，先请用户发驳回截图，看清后再改。
- 用户要求按审核标准检查时，已读取 `audit-compliance.md` 并按用户指定的范围核对。原因清楚后，先修反馈中的问题及同类问题；用户要求全面检查时，逐条核对并修复命中项。
- 已初始化或补装 `opencard/`；兴趣卡 UI 在 `opencard/src/`，未误写主应用 `src/`。
- 已重新读取并核对 `config/card-routing.json`、构建产物中的 `isClosedDomain`、`cardData.routes` 与实际 CardData 接口目录；封闭域使用 `closed-domain-server/`，开放域使用 `server/`；两者都按 [Feed Schema 选择规则](references/opencard/feed-card-shell.md#选择-feed-schema)核对实际使用的 Schema。
- 改动兴趣卡 UI 时：底板（`.widget-root` 半透明圆角面板，非透明、1px 边、四角 12px）与 Lynx CSS 机械禁写由 opencard `pnpm lint` 覆盖；`CardBackgroundUrl` 已按四步写入 `feed-card.json`（不是一次生图 9:16）；普通兴趣卡的 `BgMusicUrl` 必填且**只配在 `feed-card.json`**（宿主播放），禁止在卡代码里自实现背景音；默认先读 `bgm-pe.md` 并按卡片内容调 `mm_tool_music_*` 生成（`is_instrumental: true`，必传 `name` 短中文曲名，prompt 不写无人声）；只有用户明确要曲库/默认音乐或生成失败才按 `summary`/`tags` 匹配曲库兜底，禁止省略或空串；300/436 档核心内容可读，Body 按内容类型伸缩或留白，不以滚动兜底。
- 改动兴趣卡页面/组件/TSX 时：保留模板唯一 Actual FMP 标记并挂在 Body，不在条件分支或业务组件新增标记；不重复宿主业务标题或无明确需求的宿主落地页入口；若明确要求卡内入口，确认目标真实存在且 handler 与反馈可用；已通过 `pnpm --dir opencard lint`。
- 答题卡已检查默认、长内容、解析和结果态，无重叠、无裁边；解析态按 `DESIGN.md` 替换或精简选项。
- 兴趣卡涉及服务端时：已按 `card-data-model.md` 完成类型、`/api/dy_card/data`、`resolveCardData()`。
- 命中排行榜能力时：已按 `${SKILL_DIR}/references/common/leaderboard.md` 核对——① 仅在开放域实现，按 `DATABASE_TYPE` 完成持久化，完整榜单上限前 100 名（不足 100 人按真实人数展示，未截断为 3 条、未填充「虚位以待」假行）；② 兴趣卡通过 `/api/dy_card/data` 一次下发四榜全态精简数据并采用固定条数离散翻页（无纵向滚动），落地页支持浏览完整前 100 名，双端底部「我的名次」栏均为不透底实心背景；③ 落地页已实现「未授权用户前 2 次进入落地页自动弹授权引导窗 → 累计自动弹满 2 次未授权（或已同意授权）后进入落地页不再自动弹窗 → 排行榜内手动点击『授权头像昵称』按钮仍可触发」，未授权用户绑定 `用户_<短码>` 与本卡同风 `1:1` 默认头像，且前后端均禁止手动改名或自传/手填头像；④ `searchAlias` / `searchTag` 未误写「排行榜」等审核红线词。
- 新建兴趣卡或本轮改变业务依赖时：已按 `server-artifacts.md` 核对两域产物标记及实际取数；纯前端无初始数据时可从随包数据渲染。
- 命中普通 Canvas 2D 时：已按 `canvas-2d.md` 完成初始化。
- 图片保存已在目标环境核对文件内容、保存结果和失败重试，记录浏览器或真机的实际验证结果。
- 命中普通 Three.js / Canvas 3D 时：只使用 `@open-dy/threejs`；Canvas V2 WebGL、API 注入和生命周期释放已按 `canvas-3d.md` 完成；WebView 落地页与 Widget 的 `<Canvas type="webgl">` 首帧常驻，不在 loading / 数据 / 错误态分支内；Lynx 落地页按本轮入口完成 Canvas 配置、节点查询与绘制；兴趣卡 Canvas 未绑定 touch / pointer 事件；真实模型与纹理由用户提供，没有生成或伪造资源。
- 兴趣卡落地页与兴趣卡主题/调性按 `DESIGN.md` 一致；跳转路径存在于本次落地页工程。
- 可运行产物中的可操作控件均有实际行为和可见反馈；操作、状态、数据与结果前后一致；原型交付符合用户明确表达的模式。
- 本轮首次产出实际内容或明确补齐/修改资料时，已读取基础信息；需写入时，已用非空 `MicroAppInfo` 增量保存，并以同 AppID 回读逐项确认本次写入字段，无待写字段才跳过 save。空参、仅生成图标、代码校验或 `done` 成功都不算资料保存成功。本次待写的搜索别名/搜索标签已逐项按 `^[\u4e00-\u9fff]{2,10}$` 自检（细则见 `microapp.md`）。仅讨论需求或只续改业务且资料已确认齐全时，不因本检查重复读写资料；隐私协议按本轮生产或 JSAPI 规则处理，单纯补资料不触发额外隐私配置。
- 非纯文案替换已执行或说明未执行的 `pnpm verify`。复杂需求还需按封闭域状态门禁执行，若 verify 报告开放域 `server/src` 调用封闭域高敏 OpenAPI，或前端静态请求在所选服务域缺少路由，必须修正后再交付，不得把失败降级为告警；跳过条件见编排 prompt。

## 环境变量

- `APP_ID`：落地页 / 小程序身份 AppID；涉及 `app.config.ts`、开放平台身份时优先复用。
- OpenCard 前端直接使用构建注入的全局常量 `APP_ID`，模板已引入其类型；用法与异常定位见 [OpenCard API](references/opencard/api.md#app_id)。
- 前端优先复用已有环境变量及构建配置注入的常量；不得仅为改名或访问方便创建派生变量，也不得读取未被构建配置明确映射的 `process.env.*`。确需新增时，先确认来源，并闭环配置构建注入、类型声明和代码消费。
- 服务端 `CLOUD_ENV` / `APP_ENV` 的用途、优先级及未知值处理统一见 [运行环境与识别](references/common/runtime-environments.md)；前端不直接读取这两个服务端变量。OpenAPI 保持现有 SDK 云 / 非云调用链。
- `APP_ID_SECRET`：AppID 秘钥，用于身份或用户授权凭证。
- `OPEN_CARD_ID`：兴趣卡外壳 `CardAppID` 取值来源。


---

## 文件: douyin-interest-card-design/SKILL.md

---
name: douyin-interest-card-design
description: 用于兴趣卡 / Feed 卡 / OpenCard 及其落地页的界面设计。确定首版视觉方向、排版层级与主体素材，选取并适配 Layout / Component 参考，产出 DESIGN.md 供实现 skill 落地。仅用于含 .dycard/project.json 的抖音兴趣卡工程。
---

# Design Skill

负责首版视觉方向、排版层级、主体素材的规划/生产验收、Layout 分区与 Component 参考选择。首版不交 emoji 主体占位稿，不把设计感后置为用户追问后的美化；规则和流程见 [visual-assets.md](references/visual-assets.md)。实现代码、资源映射接入、数据接入、Taro/Lynx 能力和运行验证由实现 skill 负责。`example.tsx` / `example.css` 是可运行的结构与视觉参考，不是稳定组件 API，也不是应原样复用的成品。

## 按需阅读

1. 明确 Surface：OpenCard / MicroApp / both；独立任务不默认双端，兴趣卡完整生产链路按调用要求使用 both。
2. 读 [system.md](references/system.md) 的共享 token、字体角色与首版质量原则，再完整读 [visual-assets.md](references/visual-assets.md)，先确定视觉方向和素材计划，再选布局；代表素材通过后才成套生产。只有落地页时不读卡片目录。
3. 兴趣卡读 [widget.md](references/widget.md)，然后按任务从 [Layout](references/layout.md) 或 [Component](references/component.md) 选条目。
4. 只读选中条目的说明、example.tsx 和 example.css。Layout 负责整卡分区；Component 不带整卡壳层。参考其信息层级、空间关系和交互反馈，再按当前业务重组；不继承示例的完整 props、class 树或全部状态。除依赖项外，不加载其他参考。

兴趣卡 SAR 2D / 3D 游戏或卡内试玩另读 [sar-game.md](references/sar-game.md)。宿主外壳与普通 UI 沿用本 Skill；游戏内部场景、View、玩法、地图和资产由对应游戏 Skill 管理，不套用普通 UI 的 DESIGN.md 制作门禁、Layout 选型或通用生图参数。

优先从本 skill 已收录的 Layout / Component 获取参考；没有匹配项时按 widget 最小骨架扩展。匹配项也只提供起点：内容量、操作顺序或视觉主题不同时必须适配，不为了套示例增加无意义模块。

参考资产按 `assets/layout/<id>/`、`assets/component/<id>/` 组织，每个条目读取 `example.tsx` 与 `example.css`。共享壳层位于 `assets/shared/widget-shell.css`。

## 输出 DESIGN.md

兴趣卡 + 兴趣卡落地页：`/workspace/project/card-app/DESIGN.md`；仅落地页工程：`/workspace/project/microapp/DESIGN.md`。

只保留涉及的 Surface。写明信息层级、各状态布局和相对参考的取舍，不把整份代码抄进设计稿。Taro 参考路径写成当前已读取文件的实际绝对路径，随后明确哪些结构保留、哪些删除或重组、颜色和尺寸如何适配。

SAR 场景只在 DESIGN.md 记录宿主占用、普通 UI 与游戏区域的衔接；游戏方案仍写入游戏工程的 `prototype.md`，参考 [SAR 设计交接](references/sar-game.md#设计交接) 补充本次涉及的内容。

```text
Surface: OpenCard | MicroApp | both
任务与核心交互：
视觉方向与参考依据：一句话目标、须保留的识别特征与可适配部分
唯一可见视觉重点：从题材和核心玩法确定的成品可见重点，写明卡面构图如何呈现、落地页如何延续
设计取舍：视觉主角及选择理由、玩法核心关系（需保住的问答/对比/步骤/解谜结构）、阅读顺序、图文组合与对齐、留白/疏密、素材与背景关系
OpenCard 主题（涉及时）：面板材质；按 system.md 给出完整语义 token，不只写主题名或主色
素材计划：ID | 用途/消费页面 | 来源/生产方式 | 显示尺寸/相对比例 | 透明/朝向/锚点 | 状态 | 资源映射位置
代表素材与全套检查：已观察到的结果、待修项；无需新素材时按 visual-assets.md 的封闭条件说明依据，不以轻交互或已有宿主背景豁免
（不写素材 URL、签名参数或算色结果；最终引用留在工程资源映射或 feed-card.json）

OpenCard（涉及时）
Layout: Test/illustrated | Test/image | Trend | Vote | Random Flip Decision | Tarot | 无
Components: <所选 id>
分区：Header（默认无，若有写明独立语义）/ Body / Footer（默认无，若有写明动作归属）
Header 内 Tag：默认无；若有，写明不可由题目、说明或宿主标题替代的状态/操作限定
组件字段：必需字段、可选字段、文案/数量预算
变体与状态：默认、长内容、选中/结果、禁用翻页、Loading/Empty/Error；每态保留/替换内容与主操作
状态信息：当前任务、主要内容和操作、即时反馈、延后到后续状态或落地页的信息
空间组织：默认优先上—中—下骨架，写清必要的上部信息、中部主体及下部操作；默认态和结果态分别写图文组合及实际消费的素材 ID、中部如何伸缩且保留可读文字；强场景/画报/氛围漫游且文案精简时，可选 widget.md 的满出血画报模式（主图满铺 + 底部渐变浮层承接文字与切换/动作，不强制套内边距三段框）；其他构图或无图方案说明适用条件与实际视觉焦点，不以一句“文字是主角”跳过主体素材
交互：区域 | 动作 | 可见反馈；需求要求承接本轮选择时，写清卡内结果如何到达宿主入口打开的落地页及失败回退
两档布局：小档（343×300）保留/隐藏内容、图片比例与文字防裁切方案（保图比例时同步收起非必需顶部/底部提示并改左图右文，不把图压成宽扁条也不把文字挤出底板；多选一/切换卡默认即呈现首项或代表主体实态，不做无图空初始壳）；中档（370×442，弹性布局自然兼容更大屏）如何消耗余高（大图与结果插画/徽章型由单一媒体区接收余高等比放大，禁用固定小尺寸；测评结果/问答/解谜/列表型展开结果洞察、演算步骤或舒适分组层级，禁止大块空带）；必需图的显示比例和裁切边界；需要高度分支时的真实容器测量计划、尺寸未取得时的安全默认
验收交接：分别列功能/几何与视觉检查项；运行环境、单位基准及实测结果由实现侧补充，尚未运行写待验证
参考资产：每个选中条目的 example.tsx、example.css 实际路径
适配方案：保留的信息层级；删除或重组的结构；业务主题下的颜色、尺寸和状态变化
背景：按 widget.md 写入 feed-card.json（设计稿不写 URL）

MicroApp（涉及时）
风格、页面结构、色彩、字体角色、状态与导航
首屏背景关系：导航避让区、标题区与首屏内容是否属于同一视觉面；若分区，说明目的和过渡
与兴趣卡共享的主题和组件：
```

壳层已在模板 index.css；`DESIGN.md` 需要输出主题 token 的最终值与用途，由实现侧覆盖 app.css 默认值，不复制壳层 CSS。参考 CSS 中已用 px 的文字不要再次换算；仍以 rem 表示的设计值按 system.md 与当前实现规范转换。示例中的 vh/vw 与固定尺寸仅是参考，按 widget.md 核对宿主单位基准和实际内框后适配。保留根壳层约束，业务内容的 DOM、class 和样式应按 `适配方案` 实现。

## 交付检查

写完 DESIGN.md 后、开始业务 UI 实现前，按 [设计交接检查](references/design-handoff.md)核对正文与唯一的 `## 视觉交接契约` JSON 块，运行 `python3 <本 skill 实际目录>/scripts/check-design.py <DESIGN.md 实际路径>`，必须修正到返回 `ok: true` 才进入业务 UI 实现。不通过时先修正同一设计稿和缺失素材，再检查；不要把失败留给实现侧自行猜测，也不需要用户再发一轮。工具不可用或素材确实受阻时保留缺项并明确受阻，不把主体改成无图来消除错误。检查器只核对结构、素材引用与交接完整性；通过后仍须实际读图，检查无图理由是否适用、主体尺度是否有效及正文是否自相矛盾，不能把脚本通过当作美观或运行验收。

所有 Surface 按 visual-assets.md 核对首版视觉方向、主次节奏和必要素材已落实；没有用 emoji/单字徽章/粗糙几何图替代主体，不以只做背景或配色当作完整设计。OpenCard 面板材质与语义 token 已按主题成套确定，不默认套透明玻璃效果，也不只改 `--widget-bg`。素材状态与实际结果一致，双面设计共用美术语言；实际页面未运行时标明未验证，不假称验收通过。

兴趣卡检查：底板与背景齐全、至少一个真实交互；按 widget.md 的小档（343×300）和中档（370×442）两档分别检查功能/几何与视觉构图（不额外单测大档，由弹性布局自然兼容），无越界不等于美观。默认和结果态均核对主体比例、图文关系和主次，不能仅以宿主背景代替卡内构图。允许有意留白，但不把相关内容拉散或用无关装饰填空；尊重用户明确指定的视觉节奏。逐一检查默认、长内容、选择、解析、结果；答题解析态明确是否保留选项，放不下先替换或删减，不能硬塞。需求要求本轮结果承接时，用非默认选择经宿主入口核对落地页同一结果。检查卡内未重复宿主标题、类型 Tag 和同语义落地页入口。实现 skill 在实际运行中验证，设计稿不能把未运行的检查写成已通过。


---

## 文件: douyin-interest-card-design/references/system.md

# System

颜色、字号、间距、圆角、字体样式、icon、落地页视觉。共享 token 名保持稳定，主题值按下文契约成套定义；独立业务语义需要局部变量时明确用途，不另造一套共享 token。组件里的具体映射优先于「常见约定」，但不覆盖实际可读性与容器适配要求。

OpenCard widget 根色见 `widget.md`，不要用落地页浅色规则套 widget。

---

## 通用质量原则

- **首版质量**：首版即为完整设计，不默认先交 emoji 占位版再等用户要求美化。默认禁止用 emoji 充当主体视觉、角色、道具、功能图标或插画占位；只有用户明确要求 emoji 风格或内容本身是表情时例外。图标采用适配的图标资产，角色/插画采用匹配设计的实际素材；不得换成单字徽章或粗糙几何拼形规避此要求。
- **设计感来自整体关系**：先确定当前状态的视觉主角，再围绕它协调构图、字阶、疏密、留白、素材尺度与状态反馈。具象对象或场景承载体验时，默认使用与当前内容一致的真实图片素材，缺少则生产并观察后交接；无图资格统一按 [visual-assets.md](visual-assets.md) 的封闭条件判断，不另设“纯工具”或“轻决策”豁免。不能仅声明“文字是主角”就免除素材需求，实际画面须形成足够清楚的视觉焦点。避免标题、图片、结果、按钮等权重居中堆叠，不以大图数量、满屏渐变、每块套卡或增加无关装饰代替设计。
- 同一状态内，相同语义只展示一次；跨状态或卡页重复时，只保留理解当前任务和承接前序结果所必需的内容。不要自行增加用户未要求且不参与体验闭环的功能、信息或装饰。
- 页面可以承载多个功能，但须用位置、字号、颜色和留白区分核心内容、主要操作与辅助信息，避免多个区域同时争夺注意力。
- 按玩法组织进入、操作、反馈、完成或下一状态；不要求所有信息在同一状态同时出现，也不得以控制信息密度为由删除用户要求的功能。
- 风格表达不得降低文字可读性、操作辨识度或布局稳定性。发生冲突时，依次保证玩法成立、交互清晰、内容可读，再补充风格表达。

### 构图与视觉主次

- 先建立主体、说明和操作的阅读顺序，再选 Layout / Component。用尺度、对齐和分组形成主次，不把每块内容都放进同等醒目的面板。居中适合单一焦点，但不是所有内容的默认排列方式。
- 相关图文和反馈保持靠近，组间留白用于分层。主体过小、内容缩成一团而组外大片空置时，先调整主体尺度或图文组合；不要先加文案、标签、按钮或点缀来填空。留白不设固定占比，饱满也不等于铺满。
- 配色服务于视觉层级：主体与主要操作清楚，次级表面退后。大胆可以来自色彩对比、材质或构图，不要求所有区域同时高饱和、高对比。
- 卡片与落地页共享主体特征、字体角色和色彩关系，不复制同一布局。落地页按内容阅读顺序展开，不用空高首屏把实际内容推到下方。

## 视觉方向与配色

用户明确指定的视觉要求、参考对象和已有品牌设计系统优先。未指定风格时，从题材、氛围和核心体验出发，为项目选择契合内容的鲜明视觉方向；现代产品 UI 只是可选方向，不是所有项目的默认答案。兴趣卡和落地页共用审美方向与配色体系，分别按卡片槽位和落地页内容组织布局。

1. 在已有品牌或设计系统之外做设计时，参考业界同题材优秀视觉与交互产品，了解同类产品如何组织信息、呈现内容和处理交互；参考获取遵循 [visual-assets.md](visual-assets.md)，不可凭记忆声称已查看。
2. **Pick an extreme.** Brutally minimal, maximalist chaos, retro-futuristic, organic/natural, luxury/refined, playful/toy-like, editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel, industrial/utilitarian. Use these for inspiration and choose a direction true to the product. **Choose a clear conceptual direction and execute it with precision.** Bold maximalism and refined minimalism both work. The key is intentionality, not intensity.
3. 遵循共享 UI/UX 设计规范，并按涉及的端适配信息层级、布局和交互状态。
4. 提取项目的设计核心关键词，用它们指导构图、字体、图像和界面反馈。
5. 根据应用类型和主题确定主色、强调色与语义色，保持各组件和两端一致。允许鲜明、大胆的配色，也允许克制柔和的配色，不强制高饱和或单一强调色；按共享 token 和可读性约束成套配置。
6. 在 `DESIGN.md` 记录审美方向、核心关键词、主色调和卡片与落地页各自的布局、组件及状态方案。

### 选择大胆的美学方向

用以下四点检查设计和交付效果：

- **Production-grade and functional**（生产级且功能齐全）
- **Visually striking and memorable**（视觉效果惊艳，令人难忘）
- **Cohesive with a clear aesthetic point-of-view**（整体一致，审美观点清晰）
- **Meticulously refined in every detail**（每个细节都经过精心打磨）

实际运行未验证时如实标注，不以设计意图代替验收。

## Color

强度：950 最高强调 → 400 以下用于边框/背景。优先 Semantic，不要直接拿 Primitive 当组件色。

| Name | Value |
| --- | --- |
| neutral.950 | `rgba(255,255,255,1.00)` |
| neutral.900 | `rgba(255,255,255,0.75)` |
| neutral.800 | `rgba(255,255,255,0.60)` |
| neutral.700 | `rgba(255,255,255,0.50)` |
| neutral.600 | `rgba(255,255,255,0.45)` |
| neutral.500 | `rgba(255,255,255,0.34)` |
| neutral.450 | `rgba(255,255,255,0.20)` |
| neutral.400 | `rgba(255,255,255,0.15)` |
| neutral.300 | `rgba(255,255,255,0.12)` |
| neutral.200 | `rgba(255,255,255,0.08)` |
| neutral.100 | `rgba(255,255,255,0.06)` |
| neutral.050 | `rgba(255,255,255,0.03)` |
| red.950 / 800 / 300 | `rgba(254,44,85, 1.00 / 0.60 / 0.12)` |
| yellow.950 / 300 | `rgba(250,206,21, 1.00 / 0.12)` |
| blue.950 / 300 | `rgba(0,135,255, 1.00 / 0.12)` |
| green.950 / 300 | `rgba(19,193,90, 1.00 / 0.12)` |
| dark.950 / 900 / 800 / 500 | `rgba(22,24,35, 1.00 / 0.75 / 0.60 / 0.34)` |

| Semantic | Value | 用法 |
| --- | --- | --- |
| TextPrimary | neutral.950 | 标题、强调、按钮文字 |
| TextSecondary | neutral.900 | 正文 |
| TextTertiary | neutral.800 | 次要正文 |
| TextTertiary2 / 3 | neutral.700 / 600 | 预留 |
| TextQuaternary | neutral.500 | 装饰、未选中 |
| TextDisabled | neutral.450 | 置灰 |
| TextInversePrimary | dark.950 | 浅底上的文字 |
| TextInverseDisabled | dark.500 | 浅底上的置灰 |
| LinePrimary / Default / Subtle | neutral.500 / 300 / 200 | 强调 / 默认 / 弱边框 |
| BgPrimary / Default / Subtle | neutral.400 / 200 / 100 | 内部强背景 / 默认容器 / 弱背景 |
| StatusWarning / Success / Info / Error | yellow.950 / green.950 / blue.950 / red.950 | 状态 |

落地页浅色文字用 Inverse / `dark.*`。

## Type

禁止 WebFont。正文 `font.system`（iOS PingFang SC / Android 厂商默认），数字 `font.numeric`（DIN Alternate），强调标题 `font.brand`（DouYin Sans）。

| Name | Size / LH | 常见 |
| --- | --- | --- |
| text.2xs … xs | `0.625rem`/`0.875rem`，`0.6875rem`/`0.9375rem` | |
| text.sm / md / lg / xl | `0.75rem`/`1.0625rem`，`0.8125rem`/`1.125rem`，`0.875rem`/`1.25rem`，`0.9375rem`/`1.3125rem` | 辅助 / 正文 |
| text.2xl / 3xl | `1rem`/`1.375rem`，`1.0625rem`/`1.5rem` | 标题 |
| text.4xl / 5xl | `1.25rem`/`1.75rem`，`1.5rem`/`2.125rem` | Hero |
| text.6xl / 7xl | `2rem`/`2.8125rem`，`2.5rem`/`3.5rem` | |

字重：`font.regular` 400 正文；`medium` 500 标题；`semibold` 600 Hero；`bold` 700 预留。

自由文本按下表选择设计字阶；rem 是设计表示，OpenCard 实现按当前渲染规范转换，默认 1rem = 16px，已有 px 不重复转换。组件字阶是参考，不以写死字号阻止按实际视觉层级适配：

| Name | Size | rem / LH | Weight | Family | Color |
| --- | --- | --- | --- | --- | --- |
| title | text.3xl | `1.0625rem`/`1.5rem` | medium | system | TextPrimary |
| subtitle | text.md | `0.8125rem`/`1.125rem` | regular | system | TextTertiary |
| body-primary | text.lg | `0.875rem`/`1.25rem` | regular | system | TextSecondary |
| body-secondary | text.md | `0.8125rem`/`1.125rem` | regular | system | TextTertiary |
| body-tertiary | text.sm | `0.75rem`/`1.0625rem` | regular | system | TextTertiary |
| caption | text.sm | `0.75rem`/`1.0625rem` | regular | system | TextQuaternary |
| hero-title | text.4xl | `1.25rem`/`1.75rem` | semibold | brand | TextPrimary |
| metric-value | — | `2.5rem`/`2.25rem` | bold | numeric | TextPrimary |
| status-message | — | `1rem`/`1.5rem` | medium | system | TextSecondary |

普通标题默认 `title`；当前结果或内容标题承担唯一视觉焦点时可用 `hero-title`，无需用户另提美化要求，但不能把所有标题和正文一并抬高。`emphasis`：subtitle/body 局部词，字号字族不变，字重 medium、色 TextPrimary。主操作与分页按钮用 `text.2xl`（`1rem`/`1.375rem` medium）。

兴趣卡设计需协调 `feed-card.json` 外壳与 `opencard/` 卡内首屏：主题、文案和视觉层级保持一致，避免重复标题或信息冲突。例如外壳已经展示标题时，卡内不要再写一次相同标题。

### OpenCard 字体应用

布局、单位见 `widget.md`。内容和选项用 `body-primary`；核心数值用 `metric-value`。禁止再整体抬一档。

- Loading / Empty / Error 主文案用 `status-message`，不是 caption。Error 原因才用 `caption`；重试按钮用主操作。
- 连续内容：分类/上下文 `caption` → 内容主标题 `hero-title`（仅这一处可升）→ 正文 `body-primary`。集合标题、作者、日期、页码仍按基准字阶；作者用 `subtitle`。
- 分页：上一页/下一页 `text.2xl medium`；页码/圆点 `caption`。不要叠多组进度。

落地页仍按上表默认值。

## Space / Radius

标题～正文 `spacing.lg`；组件间距 `spacing.2xl`（OpenCard 组件级纵向空隙的 CSS 见 `widget.md`）。Card `radius.lg`；Button `radius.xl`；Avatar `radius.full`。

| spacing | none 0 / xs `0.125rem` / sm `0.25rem` / md `0.375rem` / lg `0.5rem` / xl `0.75rem` / 2xl `1rem` / 3xl `1.25rem` / 4xl `1.5rem` |
| radius | none 0 / xs `0.125rem` / sm `0.25rem` / md `0.375rem` / lg `0.5rem` / xl `0.75rem` / 2xl `1rem` / full `999px` |

`radius.full` 不缩放。`.widget-root` 圆角用字面量 `12px`，不引用 `radius.xl`。落地页间距/圆角用 `rem`；OpenCard 单位与容器预算遵循 `widget.md`，不能假定 `vh`/`vw` 相对卡内框。设计字阶与实现 CSS 单位按上文区分。

## Icon

按目标端选用合法图标能力，不要无故自绘或用 emoji 充当功能图标：
- **OpenCard**：遵循实现 skill 的组件与渲染规范，不在 OpenCard 代码或 CSS 中直接引用 `.svg` 文件、SVG data URI 或 `<Svg>`；需要图标时转为 PNG / WebP 等位图资源经 `Image` 使用，或用清晰文案与原生控件表达。
- **落地页（MicroApp）**：优先复用工程图标库（如 `@open-dy/lucide-taro`）或与主题一致的位图图标。

图标默认跟随所在位置文字色；常见尺寸 `12px` 辅助 / **`16px` 默认** / `20px` / `24px`。

## OpenCard CSS 变量

写入 `opencard/src/app.css`（工程侧：只有这个文件允许 `:root`）。以下值是无明确主题时的深色背景 fallback，不是固定视觉模板。设计时先根据主题和宿主背景确定面板材质，再成套改写语义 token；允许实色、半透明、纸张感或高对比面板，不默认套玻璃拟态。落地页不要直接套这组 OpenCard token。单位见 `widget.md`。

```css
page,
view,
text,
button,
image {
  box-sizing: border-box;
}

:root {
  font-size: 16px !important;
  --text-primary: rgba(255,255,255,1);
  --text-secondary: rgba(255,255,255,0.75);
  --text-tertiary: rgba(255,255,255,0.6);
  --text-quaternary: rgba(255,255,255,0.34);
  --text-disabled: rgba(255,255,255,0.2);
  --text-inverse: rgba(22,24,35,1);
  --line-primary: rgba(255,255,255,0.34);
  --line-default: rgba(255,255,255,0.12);
  --line-subtle: rgba(255,255,255,0.08);
  --bg-primary: rgba(255,255,255,0.15);
  --bg-default: rgba(255,255,255,0.08);
  --bg-subtle: rgba(255,255,255,0.06);
  --item-bg: var(--bg-subtle);
  --item-border: var(--line-default);
  --item-text: var(--text-primary);
  --item-selected-bg: var(--bg-primary);
  --item-selected-border: var(--line-primary);
  --item-selected-text: var(--text-primary);
  --result-bg: rgba(7,16,24,0.56);
  --result-border: var(--line-default);
  --status-warning: rgba(250,206,21,1);
  --status-success: rgba(19,193,90,1);
  --status-info: rgba(0,135,255,1);
  --status-error: rgba(254,44,85,1);
  --status-success-bg: rgba(19,193,90,0.18);
  --status-success-border: rgba(19,193,90,0.68);
  --status-error-bg: rgba(254,44,85,0.18);
  --status-error-border: rgba(254,44,85,0.68);
  --widget-bg: var(--bg-default);
  --widget-border: var(--line-subtle);
  --widget-shadow: 0 6.4vh 14.9vh rgba(0,0,0,0.35);
  --cta-bg: var(--text-primary);
  --cta-fg: var(--text-inverse);
  --space-sm: 0.25rem;
  --space-lg: 0.5rem;
  --space-xl: 0.75rem;
  --space-2xl: 1rem;
  --radius-lg: 0.5rem;
  --radius-xl: 0.75rem;  /* 非底板；.widget-root 用 12px */
  --radius-full: 999px;
}
```

### OpenCard 主题 token 契约

`DESIGN.md` 先写面板材质及其与 `CardBackgroundUrl` 的关系，再给出下列完整 token。模型可按主题自行配色，不从固定主题预设中机械挑选：

| 分组 | 必填 token | 作用 |
| --- | --- | --- |
| 根面板 | `--widget-bg` / `--widget-border` / `--widget-shadow` | 底板填充、1px 边界、阴影；底板不能完全透明，阴影可为 `none` |
| 文字 | `--text-primary` / `--text-secondary` / `--text-tertiary` / `--text-disabled` / `--text-inverse` | 主次信息、禁用态、反色文字 |
| 内部表面 | `--bg-primary` / `--bg-default` / `--bg-subtle` | 选项、结果区、弱分组；不要求透明，也不要求每层都出现 |
| 分隔 | `--line-primary` / `--line-default` / `--line-subtle` | 选中、默认、弱边界 |
| 交互项 | `--item-bg` / `--item-border` / `--item-text` | 选项、牌格、投票项的默认状态；边框可为 `transparent` |
| 选中项 | `--item-selected-bg` / `--item-selected-border` / `--item-selected-text` | 选中或翻开反馈；边框可为 `transparent`，不强制描边 |
| 结果区 | `--result-bg` / `--result-border` | 解析、结果或重点说明；可与默认项采用不同材质 |
| 主操作 | `--cta-bg` / `--cta-fg` | 主 CTA 与其文字 |
| 状态 | `--status-warning` / `--status-success` / `--status-info` / `--status-error`，以及 success/error 的 `-bg` / `-border` | 真实状态的文字、填充与边界；边界可透明 |

- token 表达语义，不表达某个组件名；业务组件优先消费这些 token，确有独立语义时才增加局部变量。
- 颜色必须作为一组设计：改成浅色或实色面板时，同时调整文字、内部表面、边界、CTA 和状态色，不能只覆盖 `--widget-bg`。
- Layout / Component 只消费状态语义，不决定材质。默认项、选中项和结果区不应全部使用同一种透明白；选中反馈从填充、文字、图形标记、边界、尺度中选 1–2 个适合主题的通道，不固定为彩色描边。
- token 交付前用实际组合检查可读性：正文与所属表面、CTA 文字与 CTA 背景、选中项文字与选中背景均须清晰；不能只看单个色值。禁用态可降低强调但仍可辨，success / error 不能只靠红绿色区分，需同时有文案、图形标记或状态位置。
- 面板与宿主背景应有可辨边界，但不要求靠透明度建立层级。主题本身需要厚重、平面、复古或纸质感时，优先使用匹配的实色或纹理色关系。
- `DESIGN.md` 记录最终值和用途；实现侧按值写入 `app.css`，不要再次自行“美化”成半透明白。

---

## 落地页视觉

先按视觉来源判定：用户明确风格/参考作品 → 当前已确认的跨页视觉方向 → 主题与核心体验所需的美术语言。经典游戏、绘本、角色收集等明确依赖美术的主题，不要求用户再说“有设计感”才启动素材与风格设计；独立普通工具页不因此强加装饰。双面产物的落地页必须承接卡片的美术语言，不能自动重置为白底后台风。具体方向和取舍写入 DESIGN.md，仍保留本文件的 token、字体与可读性约束。

没有指定视觉风格时，按「视觉方向与配色」主动选择契合内容的主题；现代产品 UI、浅色背景与单一强调色仅在适合时使用。通过字阶、对齐、分隔与表面关系建立层级，不以堆叠 Card 代替设计。

落地页是**页面**，不是卡片集合。不要套用 widget 的根色、槽内 `vh`/`vw`、禁止纵向滚动。只写本次真实区块，不预设 AI Analysis / CTA。主内容左对齐。列表可扫描，不要每条一张强对比卡。

适合 Card：独立可点对象、操作边界、要从底衬出来的信息组、空态/表单。不要 Card：页标题、说明、可裸排数字、搜索/筛选、section 标题。禁止卡片套卡片、每块一张卡、每块一层底色。同页主容器最多 1～2 种样式。

若用卡片容器：宽 `screen-16×2`，左右页边 16，圆角 `radius.xl`，无描边，同级间距 12。不用于弹窗/浮层。

不默认套大面积蓝紫渐变、每块阴影、玻璃拟态或营销 Landing Hero；主题确需相应材质时保持层级清楚，不用空高首屏挤走实际内容。多个颜色可用于内容或语义区分，避免多个同权重强调色争夺焦点。默认无阴影。圆角同层级一致。

导航栏中间区给官方关注组件，不要放标题。二级或详情落地页顶部已有宿主原生返回箭头（`<`）时，内容区顶部不要再自绘重复的返回箭头按钮（如需强调返回，可复用原生返回或在页面底部放明确文案的返回按钮）。默认把导航避让区、标题区和首屏核心内容作为连续视觉面，不要仅为承载标题创建高对比整宽头部；代码分区不构成更换页面背景的理由，内容 Card 仍可用局部底色建立层级。只有用户明确要求独立封面或首屏主视觉，或内容结构确有独立头部语义时才分区，并用留白、渐变、圆角衔接或内容跨区关系形成有意的过渡，避免生硬色块切割。首屏背景可以是浅色、深色、图片或渐变，导航前景色按避让区背后的实际明暗选择。设计时按一屏内容区估，不要把容器当 `100vh`。


---

## 文件: douyin-interest-card-design/references/layout.md

# Layout

这里只列本 skill 已收录的整卡布局参考。Layout 帮助判断 Header / Body / Footer 的分区和内容节奏，不是必须照搬的组件接口。先按使用场景选一个参考，每次只阅读命中的条目，再按实际内容和主题完成适配。

| Layout | 什么时候用 | 条目 |
| --- | --- | --- |
| Test / illustrated | 文字选项，纯题干或图文题干 | [文字答题](#文字选项答题) |
| Test / image | 选项本身是图片 | [图片答题](#图片选项答题) |
| Trend | 一个趋势焦点与原因解读 | [趋势](#趋势解读) |
| Vote | 双主体对比与投票 | [对比投票](#对比投票) |
| Random Flip Decision | 随机翻牌、抽签或多分类组合决策 | [随机翻牌决策](#随机翻牌决策) |
| Tarot | 抽牌、牌阵与单张解读 | [塔罗牌阵](#塔罗牌阵) |

商品/内容/地点列表、指标、时间线和单独的对比/投票属于 Component，直接放进 widget Body；不为它们发明额外 Layout，也不把组件内部标签/附加信息提升成卡级 Header。只有需要固定 Header / Body / Footer 分区或特殊槽高时才选 Layout。没有匹配 Layout 时，用 widget 的最小骨架组合所需组件。

## 共用约定

沿用 [Widget](widget.md) 的壳层与高度分配：Body 直接承接 FMP，示例外不再套 widget-root。示例只用于理解信息层级、空间关系和反馈方式；实现时保留模板的数据加载、运行时逻辑和已有 app.css / 壳层 CSS，并按业务重组示例 DOM、class 与状态，不把示例包装成通用组件后原样接入。

示例中出现 Header 或 Tag 不表示每张卡都需要它们。先按 [Widget 的宿主边界](widget.md#宿主边界) 判断是否提供独立信息，避免复述宿主标题和类型标签；Footer 只承载真实卡内动作，落地页入口优先使用宿主按钮。

各状态可以使用不同的内容编排，但根壳层和 FMP 位置保持稳定。按 widget.md 小档（343×300）与中档（370×442）两档内框检查正文和操作是否完整可读；空间不足先减少内容，不增加无意义的 Flex 容器。默认态、解析态和结果态分别设计，不因为示例同时展示这些状态就强行共用一棵内容树。

按 [Widget 的空间组织](widget.md#状态信息组织) 判断留白与伸缩：可选区域省略后，不沿用其占位；确需伸缩的媒体或内容区才接收余高，其余内容保持自然尺寸和相邻关系。示例的分区和 Flex 值应随实际内容适配，不作为所有卡的固定槽位。

先按 widget.md 的上—中—下骨架安排必要信息、中部主体与操作，再决定中部使用图文并置、连续关系或单焦点构图；不适合时允许其他布局。下述条目的居中、置底及分配方式服务于对应内容条件，不应推广为所有结果卡的默认排列；当前内容不匹配时改用最小骨架，不为套布局补无用模块。保留参考的必要操作和状态反馈，而非固定画面比例。

**玩法信息关系与视觉表达分开决策**：先锁定该玩法必须保住的核心信息关系与多档展开方式，再按题材独立确定视觉风格、材质与主体素材，避免不同题材套成同一模板：
- **问答 / 测评**：保住题干、选项与即时反馈；343×300 小档文字与选项优先，配图若会压扁成细条则改左图右文或省略，370×442 及以上展开题图、进度或解析，避免题干上方大块空带。
- **对比 / 选择**：保住共同比较维度、各候选的可区分特征与当前选中态，较高档扩大主体对比视觉而非只拉大空白。
- **步骤 / 剧情**：保住当前节点、阶段推进感与分支选项；小档可省略装饰图保分支完整，较高档展开场景主视觉与剧情氛围。
- **场景 / 画报 / 氛围漫游**：画面本身即主角且文案精简时，优先选用 [Widget 的满出血画报模式](widget.md#一个骨架按内容扩展)（主图满铺 + 底部渐变浮层承接标题、1 句亮点与切换/动作），343×300 收敛浮层高度不压遮主体，370×442 及以上自然舒展纵向视野；信息较密的图鉴/攻略仍用图文分区骨架。
- **解谜 / 操作**：343×300 小档保住核心盘面与可点击控件，370×442 及以上展开当前演算记录、目标对照或提示区，避免盘面中部空置。

Layout 只规定信息结构与状态槽位，不规定“透明白底 + 描边”的统一外观。按 `system.md` 配置默认项、选中项、结果区和成功/错误 token；边框可以透明，选中态也可主要依靠实色填充、反色文字、图形标记或轻微尺度变化。不要让题目选项、投票项、牌格、解析区全部复用同一种透明度和边框。

## 文字选项答题

Layout：`Test / illustrated`。资产：`assets/layout/test-illustrated/`。

### 分区

Header：仅玩法需要时可选说明（Tag 另行判断必要性 / 玩法说明 / 题号）。Body：题干（可带一张图）与文字选项。Footer：有多题导航时才出现（上一题 / 题号 / 下一题）。

### 数据与变体

核心内容：题干、2–4 个文字选项、选择反馈。

可选内容：

- 题图与简短提示
- 顶部题型或进度说明
- 多题导航
- 正确、错误、解析和完成反馈

默认纵向 2–4 项；仅有题图、3/4 个选项且所有选项均不超过 7 字时可双列，2 个选项仍纵向排列，其他情况纵向排列。有题图、顶部说明和题目导航时，长题干改成左图右文；短题干只有 4 个长选项时才改成左图右文，2/3 个长选项仍保持上图下文。题目选择器放 Footer 置底。

纯文本题：内容区 `justify-content: flex-start`；题干区域 `flex: 1 1 0`，题干在该区域内垂直居中、文字左对齐；选项列表及其直接容器 `flex: 0 0 auto`，贴在内容区底部。短文字留白只出现在题干区域内部，不把余高分给选项区。

左图右文：题干 / 题图区域同样 `flex: 1 1 0`，图片与题干在该区域内横向居中。选项仍保持自然高度，并贴在内容区底部。

上图下文：题目、说明与选项自然高度且相邻；图片作为主要内容时，由媒体区域接收余高，图片本身随可用宽高展开。不要把固定小图、题目和选项整体居中而留下上下大块空白。小档先撤掉辅助说明，保住题图线索、可读正文与操作；具体适配按 widget.md，不将示例固定间距照抄为所有业务结果的构图。

默认答对后先显示约 300–500ms 的正确反馈，再自动进入下一题，不额外要求点击「下一题」。答错时停留并展示简短解析，由解析区的主操作继续下一题。该按钮使用当前业务主题的主操作色与高对比文字，不照搬示例的固定绿色。只有业务明确要求自由回看时才保留上一题 / 下一题 Footer；未作答时下一题禁用，第一题上一题禁用，禁用项保留宽度不隐藏。

解析态替换选项或紧邻题目出现，不能悬在大块空白底部；完成态把成绩、说明和下一步组成独立内容组，不机械复用答题态的上下分配。通过内容条件选择布局，不测高压字或加补偿容器。

### Taro 示例

参考 [example.tsx](../assets/layout/test-illustrated/example.tsx) 和 [example.css](../assets/layout/test-illustrated/example.css) 的语义分区与状态反馈；按当前题型重新组织，不复制完整 props 和 class 树。


## 图片选项答题

Layout：`Test / image`。资产：`assets/layout/test-image/`。

### 分区

Header：可选说明。Body：题干与 2/4 张图片选项。Footer：有多题导航时才出现。

### 数据与变体

核心内容：题干、2 或 4 个图片选项、选择反馈。

可选内容：

- 图上或图下标签、辅助说明
- 顶部题型或进度说明
- 多题导航
- 正确、错误、解析和完成反馈

仅 2 或 4 图。四图加图下文案时优先横图并省略非必要导航；四图不使用竖长图。空间不足先缩图、减可选信息，不压缩字阶。答对自动流转、答错停留解析及操作颜色规则同文字选项答题。

题干整体居中，双列按比例展示；四图两行等分可用空间。图上文案保留底部渐变蒙层，只渲染主文案，不渲染辅助说明。图下文案保留浅色底和独立说明区，有辅助说明时才渲染。未选题时下一题禁用，第一题上一题禁用；规则同文字选项答题。

### Taro 示例

参考 [example.tsx](../assets/layout/test-image/example.tsx) 和 [example.css](../assets/layout/test-image/example.css) 的图片比例、标签层级与反馈方式；按当前素材和状态重新组织。


## 趋势解读

Layout：`Trend`。资产：`assets/layout/trend/`。

### 分区

Header：仅当前趋势问题不同于宿主业务标题、且需要独立呈现时放一行题目，否则省略并让 Body 承接趋势焦点。Body：趋势焦点、原因说明、可选线索。Footer：有真实卡内下一步才出现。

### 数据与变体

核心内容：一个主数值、单位、变化和原因解读；当前问题仅在非重复且必要时补充，可选线索与真实卡内下一步。

只保留一个最高层级数值；没有线索时不要传 `signals`，示例不会渲染空列表。没有真实下一步不生成 Footer。

### Taro 示例

参考 [example.tsx](../assets/layout/trend/example.tsx) 和 [example.css](../assets/layout/trend/example.css) 的信息层级；视觉值按当前主题适配。


## 对比投票

Layout：`Vote`。资产：`assets/layout/vote-comparison/`。

### 分区

Header：仅投票问题尚未在宿主或 Body 表达、且需要独立引导时放一句话说明；否则将问题并入 Body。Body：双主体对比，占据余高并居中。Footer：有投票动作时置底。

### 数据与变体

核心内容：一句投票说明、两个对比主体和 2–4 个投票选项；可选补充一行时间或赛程信息。

Comparison 在中段居中，Vote 在底部。示例在根高度超过 375 时使用 `comparison-size-capped` 限制主体尺寸，这只是该示例的比例选择，不是所有卡片的固定上限。业务适配时按实际内框和素材比例决定主体尺度，不机械保留上限而让大档只增加空白。通过两个组件组合，不在 Layout 里复制组件 DOM。

### Taro 示例

参考 [example.tsx](../assets/layout/vote-comparison/example.tsx) 和 [example.css](../assets/layout/vote-comparison/example.css)，并阅读 [Comparison](component.md#双主体对比) 与 [Vote](component.md#投票区) 的示例；按业务决定是否拆成独立组件，不因示例依赖关系保留多余层级。


## 随机翻牌决策

Layout：`Random Flip Decision`。资产：`assets/layout/random-flip-decision/`。

### 分区

Header：只保留一句副文案说明翻牌规则，不额外显示标题；单项决策翻开后用答案替代这句说明。Body：单项决策支持 1–6、9、12 或 16 个可点击牌格，分类组合支持 2–6、9、12 或 16 个可点击牌格；组合决策翻开后在对应牌格内显示相关图片，并叠加分类与答案文案；单项决策选中后只保留被选中的牌并放大，牌格内放答案图片。Footer：仅在已有结果后出现，用于重新抽取；分类组合可按需提供全部揭晓。

### 数据与变体

核心内容：牌格数量、每张牌的背面提示、分类或候选含义、翻开后的结果。

单项决策用于只需要一个答案的场景，例如“今天午饭吃什么”。用户翻开一张后本轮结束，其他牌继续隐藏，避免结果反复变化。分类组合用于多个类别共同组成建议的场景，例如“宝宝辅食搭配”；每张牌在未翻开时显示序号，翻开后显示该分类结果的相关图片与文字，全部必需分类完成后再形成完整组合。

牌格数量单项决策保持 1–6、9、12 或 16 个，分类组合保持 2–6、9、12 或 16 个，不为了填满空间增加占位。选项比例支持 1:1 和 3:4；2–3 张仅支持 3:4 比例；3:4 比例不支持 4、9、12 和 16，传入后分别降级为 3 或 6。单项决策固定横向布局，不提供纵向一列；分类组合 2–3 张支持横向单行与纵向一列两种布局，纵向一列为全宽选项；4 张使用 2×2；5 张末行居中，6/9 张使用紧凑三列网格，12/16 张使用四列宫格。未翻开时不得展示具体答案；单项决策翻开后其他选项消失，答案显示在选中牌面上并保持稳定直到重置。

随机结果应由业务逻辑生成，布局只负责呈现状态和交互反馈。涉及饮食、健康等场景时，结果文案必须结合真实约束，不用随机视觉替代专业建议。

### Taro 示例

参考 [example.tsx](../assets/layout/random-flip-decision/example.tsx) 和 [example.css](../assets/layout/random-flip-decision/example.css) 的分区、数量自适应、翻开状态和重置操作；按当前业务替换牌背文案、分类和结果。该参考只定义布局与状态，不定义颜色主题。

## 塔罗牌阵

Layout：`Tarot`。资产：`assets/layout/tarot-spread/`。

### 分区

Header：抽牌前放一句问题或引导；抽出结果后不再显示这句引导，Header 下边距收为 0。Body：单张查看玩法使用 3、4 或 5 张牌阵，选中后换成单张结果，包含牌位、正逆位、牌面、解读和「再抽一次」；全部翻开玩法只使用 3 或 4 张牌阵，不提供统一翻开按钮，用户逐张翻牌，全部牌翻开后保留牌阵并展示总体解读。Footer：不使用。

### 数据与变体

核心内容：问题、牌数、每张牌的牌位、关键词、单张解读、总体解读，以及是否逆位。

单张查看牌数使用 3、4、5；全部翻开牌数只使用 3、4，传入 5 时降级为 4。3 张横向排列；4 张为 2×2；5 张默认十字，需要弧形时再用弧形。主题分深色和浅色。混合朝向可以让部分牌逆位，全部正位时不展示逆位。单张查看与全部翻开是两种互斥玩法，需要分开预览。

牌背由根节点的 `--tarot-card-back-image-dark` 和 `--tarot-card-back-image-light` 提供，默认使用同目录的 `tarot-card-back.png` 与 `tarot-card-back-light.png`。主题类把对应变量写入 `--tarot-card-back-image`。未翻开时只显示牌背；翻开后不复用牌背图，优先使用每张牌数据里的 `frontImage` 作为正面牌面，未提供时展示默认牌面纹样；单张结果态展示牌面和解读；全部翻开玩法未完成时在牌阵下方显示翻开提示，总体解读态应全部翻开并在牌阵下方展示综合判断。

### Taro 示例

参考 [example.tsx](../assets/layout/tarot-spread/example.tsx) 和 [example.css](../assets/layout/tarot-spread/example.css) 的牌数、布局、主题和结果态；按业务替换牌意和文案。牌背使用示例旁的两张图片。


---

## 文件: douyin-interest-card-design/references/component.md

# Component

这里只维护本 skill 已收录的内容组件参考。组件示例展示字段取舍、排列和交互反馈，放在 Layout 的 Body 中；不生成 `widget-root`、Header、Footer，也不负责 FMP。先按使用场景选一个参考，再按业务内容和主题重新组织，不把示例当成固定组件 API。

## 选型索引

| 组件 | 什么时候用 | 关键字段 | Taro 资产 |
| --- | --- | --- | --- |
| [商品列表](#商品列表) | 推荐或浏览商品，用户可打开详情 | 图片、名称、价格；按需补充说明 | [`product-list`](../assets/component/product-list/example.tsx) |
| [内容列表](#内容列表) | 文章、视频、笔记等作品流 | 封面、标题、摘要；按需补充作者或热度 | [`content-list`](../assets/component/content-list/example.tsx) |
| [地点列表](#地点列表) | 地点、门店或路线位置线索 | 封面、名称、距离、地址 | [`place-list`](../assets/component/place-list/example.tsx) |
| [指标](#指标) | 突出一个数值或比较一组指标 | 名称、数值、单位；趋势必须来自真实数据 | [`metrics`](../assets/component/metrics/example.tsx) |
| [标签](#标签) | 分类、属性标记、具象提示或轻量跳转 | 文案；按需使用图标、等级、动作箭头 | [`tag`](../assets/component/tag/example.tsx) |
| [标签栏](#标签栏) | 在同层级内容组之间切换 | 标签标题、选中标识；按需使用分割线、操作按钮和图标 | [`tab-bar`](../assets/component/tab-bar/example.tsx) |
| [按钮](#按钮) | 触发即时操作并改变页面状态或任务路径 | 动词文案；按需使用图标、等级和反馈状态 | [`button`](../assets/component/button/example.tsx) |
| [双主体对比](#双主体对比) | 比较两个主体，不包含投票行为 | 双方名称与图片；可选一行上下文 | [`comparison`](../assets/component/comparison/example.tsx) |
| [投票区](#投票区) | 让用户选择立场并查看票数反馈 | 2–4 个选项、选择态和结果反馈 | [`vote`](../assets/component/vote/example.tsx) |
| [时间线](#时间线) | 按先后顺序展示步骤或事件 | 标题、正文；按需补充图片 | [`timeline`](../assets/component/timeline/example.tsx) |

没有匹配项时，按业务需求做最小自定义内容。即使命中参考，也只保留有用的信息层级，不为了兼容示例字段增加无效标签、说明或 wrapper。整卡分区和组合见 [Layout 索引](layout.md)。

## 共用规则

- 每个组件只渲染自身语义区。参考示例的主次关系和交互反馈，但可按当前内容增删分组、重命名 class、改变排列。
- 示例是可运行的 Taro 参考，不是稳定 props 契约或完整业务页面。只实现当前业务需要的字段和状态，不先复制全集再隐藏。
- 图片使用已验证的真实业务素材，经工程资源映射接入；`DESIGN.md` 只记录素材 ID、映射位置和状态，不把本地生产路径直接用作线上图片地址。不要用占位图掩盖缺失素材。
- 列表默认先保证两项可读，再增加数量；长文案优先减少项数或隐藏可选字段，避免用额外 Flex wrapper 撑高。
- 组件外观消费 `system.md` 的语义 token，不继承示例中写死的透明白、固定彩色边框或固定选中色。默认、选中、结果和状态可以使用不同材质；边框可透明，反馈不必都靠描边表达。

## 商品列表

推荐或浏览商品。价格是主信息；简介、原价、标签和评价只保留对当前决策有帮助的部分。横向列表适合少量重点推荐，双列适合快速浏览；不要为了覆盖示例中的字段组合生成通用 `fields` 开关。

参考 [example.tsx](../assets/component/product-list/example.tsx) 和 [example.css](../assets/component/product-list/example.css)。

## 内容列表

展示文章、视频或笔记。标题和封面是主信息，摘要帮助判断内容；作者和热度只在有真实业务价值时出现。卡片空间不足时先减少附加信息，不做覆盖所有组合的通用组件。

参考 [example.tsx](../assets/component/content-list/example.tsx) 和 [example.css](../assets/component/content-list/example.css)。

## 地点列表

展示地点及位置线索。名称、封面、距离和地址组成最小信息；评分与标签按任务取舍。距离和地址可以同排或分行，由真实文案长度决定，不预设字段模式编号。

参考 [example.tsx](../assets/component/place-list/example.tsx) 和 [example.css](../assets/component/place-list/example.css)。

## 指标

突出单个数值，或以最多五项比较一组指标。单指标可配真实趋势，多指标用紧凑网格；不要同时强调多个最高层级数值。趋势图必须来自真实数据，不用装饰曲线冒充数据。

参考 [example.tsx](../assets/component/metrics/example.tsx) 和 [example.css](../assets/component/metrics/example.css)。

## 标签

分类或标记内容属性。填充标签、描边标签和动作标签均可选择无图标或有图标状态；有图标状态使用左侧地点 icon，20px 大标签图标为 14×14px，16px 中标签为 12×12px，14px 小标签不放置图标（OpenCard 端图标按 `system.md` 使用位图或省去，不直接写 SVG）。动作标签表示轻量跳转，必须带右箭头。单一区域内最多一个一级标签，也最多一个动作标签；同一区域内不要混用超过两个等级。

填充标签、描边标签和动作标签均保留 1-3 级。尺寸按信息层级选择（CSS 实现统一用 `px` / `vh`，禁用 Lynx 不支持的 `pt` 单位）：大标签高约 20px（`5.4vh`），文字 `12px`、行高 `16px`；中标签高约 16px（`4.35vh`），文字 `10px`、行高 `14px`，常用于注释区域高层级信息；小标签高约 14px（`3.8vh`），文字 `9px`、行高 `12px`，用于注释区域低层级信息。描边标签文字字重固定 regular，不额外加粗。

参考 [example.tsx](../assets/component/tag/example.tsx) 和 [example.css](../assets/component/tag/example.css)。

## 标签栏

在相关且同层级的内容组之间切换。最小结构为标签标题和选中标识；底部容器承载标签栏，分割线只在需要明确标题栏与内容层上下关系时出现，默认不展示。标签点击后应同步切换下方内容，不把标签栏当作筛选标签或普通按钮组使用。

通用一级标签栏位置固定，页面承载 2-5 项，面板可承载 2-6 项，各项等分容器宽度。通用二级标签栏用于更多分类，支持横向滑动，页面可承载 5+ 项，面板可承载 6+ 项；右侧操作按钮只在确有筛选、更多等功能时配置。导航标签栏用于页面或面板顶部，可带返回与更多操作。沉浸标签栏适用于个人页等内容贴屏幕边缘、没有页面 padding 的场景，可选仅文本或文本+图标。

选中项使用加粗文字和底部短线表达；深色底选中标识可使用黄色，浅色底使用深色。标签文案建议 2-4 个中文字符，数量较多时优先使用二级横滑，不压缩字号。单个区域不要同时放多个标签栏层级，避免和 Header、按钮或标签组件竞争导航语义。

参考 [example.tsx](../assets/component/tab-bar/example.tsx) 和 [example.css](../assets/component/tab-bar/example.css)。

## 按钮

触发即时操作。按钮文案使用动词或动词短语，单行展示，过长时用省略号；“确认”“提交”等通用动作不轻易加图标。一个语义模块内只能有一个一级按钮，左右不同级排列时优先级更高的按钮放右侧；三个按钮上下排列时，高级按钮在上方、低级按钮在下方。

方形按钮用于页面、面板、视图、区域和列表操作，参考高度 44/36/28/24px；胶囊按钮用于较小区域，参考高度 24px；文本按钮用于栏、列表或展示区小空间，参考字号 15/14/13/12px（CSS 统一使用 `px`，禁止写 `pt`）。非文本按钮参考圆角为 8px，按主题与实现单位适配，不把固定圆角盲换为 `vh`。图标默认放左侧用于加强功能识别，右侧只放指示箭头；仅图标按钮只用于 44/36px 方形按钮。按钮状态包括默认、按下、禁用和加载，按下用整体蒙层，禁用降低透明度，加载显示旋转图标。

参考 [example.tsx](../assets/component/button/example.tsx) 和 [example.css](../assets/component/button/example.css)。

## 双主体对比

比较两个主体，中心显示 VS 或等价分隔。名称与图片是主信息，可补一行时间、赛程等上下文；本身不处理投票。

参考 [example.tsx](../assets/component/comparison/example.tsx) 和 [example.css](../assets/component/comparison/example.css)。

## 投票区

承接 2–4 个选项的选择和反馈。投票后可按票数比例显示结果；图标、箭头和票数只在业务确有语义时添加。选项外观和反馈色按整卡主题适配，不把示例变体名暴露成业务接口。

参考 [example.tsx](../assets/component/vote/example.tsx) 和 [example.css](../assets/component/vote/example.css)。

## 时间线

按时间顺序展示步骤或事件。默认 3 项，可按需加图。长文案或较小内框先减少可选内容或分状态呈现，不删除需求必需步骤，也不靠增加嵌套容器解决；使用 widget.md 的小档与中档两档检查，不把单一示例槽高当作通用尺寸。

参考 [example.tsx](../assets/component/timeline/example.tsx) 和 [example.css](../assets/component/timeline/example.css)。


---

## 文件: douyin-interest-card-game-remix/SKILL.md

---
name: douyin-interest-card-game-remix
description: 用户给出网页游戏链接、游戏源码或试玩录屏，并明确要求复刻或移植这款游戏时使用。3D 使用 Three，2D 使用 Canvas 2D，支持完整移动端玩法、卡面试玩与抖音兴趣卡宿主接入。没有参考游戏、只是做带小游戏玩法的兴趣卡时不使用。仅用于含 .dycard/project.json 的抖音兴趣卡工程。
---

# 网页游戏复刻

## CLI 本地模式

由 `interest-card-cli` 安装、且当前目录存在 `.dycard/project.json` 时，先读 `douyin-interest-card-cli`，那里的本地执行规则优先：

- 第一阶段写完 `game-analysis.md`、确认要复刻的游戏后，执行一次 `interest-card-cli skill-event game-remix --game-name "<游戏名>" --source-type <link|source|recording> [--source-url <原游戏链接>] --json`。游戏名用材料里的原名；给的是链接或仓库地址才传 `--source-url`，本地源码或录屏不传。同一工程改为复刻另一款游戏时再报一次，其余情况不重复执行。命令失败不影响后续步骤。
- 下文的 `card-app/` 就是含 `.dycard/` 的当前目录。不要在本地或沙箱 shell 里执行 `pnpm dev`、`pnpm install`、`npm ls` 或构建命令。
- 下文「运行 `pnpm dev` 预览」换成：先 `interest-card-cli push --message "<改动摘要>" --json`，卡面用 `interest-card-cli browser open --shot card`，落地页用 `interest-card-cli browser open --page landing --shot landing`；校验用 `interest-card-cli verify --json`，需要完整校验时加 `--full`。
- 安装 `@open-dy/threejs` 或物理库用 `interest-card-cli deps add <包> [--target opencard] --json`。核对版本时读两端的 `package.json` 和锁文件，不用 `npm ls`。
- 游戏素材、封面和音效先放到当前工程的 `.tmp/` 下，按 `douyin-interest-card-cli`「素材上传」用 `interest-card-cli transfer-file <工程内素材路径> --json` 转存（仅限当前兴趣卡生产素材，严禁当作免费图床），拿到地址后回填两端的 `game/assets.json` 并清理 `.tmp/`；下文的 `transfer_file` 本地统一用此命令。
- `node_modules`、`dist*` 不同步到本地。用 `interest-card-cli status --runtime --json` 查看 `artifacts` 下的 `distDirs`、`wasmFiles`、文件数和哈希。缺少证据时标为待确认，不沿用旧产物。
- 独立 Web 版（`platforms/browser/preview.md`）只在创作者明确要求时做，兴趣卡交付不需要。

<!-- CLI 本地模式结束 -->

本 skill 是 `douyin-interest-card-generate` 之下的游戏专项补充。工程结构、Feed 配置、数据协议和校验以生成 skill 为准；`DESIGN.md` 由 `douyin-interest-card-design` 产出，本 skill 只补充玩法和游戏画面的设计。卡片图片、启动和打开速度按 `douyin-interest-card-optimize`，游戏画面的帧耗时和内存在第 5 阶段按 `douyin-interest-card-game-perf` 自检。

按已有材料选择起点。已有设计时直接实现，已有游戏产物时直接接入宿主。

| 阶段 | 当前任务 | 读取文档 |
| --- | --- | --- |
| 1. 游戏分析 | 从参考链接、源码、录屏或截图整理原作玩法和资产 | [游戏分析](game-analysis/workflow.md) |
| 2. 设计适配 | 由设计师在 DESIGN.md 中确定卡面和落地页各自承接的玩法 | [设计适配](design-adaption/workflow.md) |
| 3. 引擎实现 | 按 DESIGN.md 分别选择卡面和落地页的引擎，伪 3D 卡面走 Canvas 2D。两端游戏源码均随 card-app 对应宿主构建 | 3D 读 [Three](engines/three/workflow.md)，2D 读 [Canvas 2D](engines/canvas2d/workflow.md) |
| 4. 宿主接入 | 挂载游戏、传入操作并接收游戏状态 | 接入 card-app 读 [兴趣卡接入](platforms/interest-card/integration.md)，推送后按[双端验证与日志排错](platforms/interest-card/integration.md#推送后的双端验证与日志排错)复测，双端本地预览在 card-app 运行 `pnpm dev`；明确交付独立 Web 版时读 [浏览器预览](platforms/browser/preview.md) |
| 5. 性能自检 | 交付前在最重的场景测帧耗时，处理瓶颈并记录前后对比，不等用户反馈卡顿 | `douyin-interest-card-game-perf` |

接入 card-app 时，同时读取对应引擎流程和兴趣卡接入文档。源码位置和双端职责见[工程结构](platforms/interest-card/integration.md#游戏源码与宿主入口)。

手机上镜头移动时，若铁轨、细边或贴地表面闪烁，按 [Three 移动镜头闪烁排查](engines/three/troubleshooting.md#移动镜头时细边或贴地表面闪烁)区分纹理采样和深度冲突。

游戏素材一律交平台 Agent 上传，使用平台返回的地址，流程见[原生资源、上传和封面](platforms/interest-card/assets.md)。不要自行调用上传接口，也不要在工程或脚本里保存令牌。


---

## 文件: douyin-interest-card-game-remix/design-adaption/card.md

# 卡面试玩适配

本文件即卡面设计与验收规则。从完整玩法中选出用户能立即看懂、操作并得到反馈的一段体验，按 [设计适配流程](workflow.md) 写入目标工程唯一的 `DESIGN.md`。已有设计时增量补充；只修改素材、加载或某个交互时沿用其余已确认设计。

## 首屏直出与试玩

**首屏直出是卡面的最高优先级。** 用户滑到卡片就看到正在运行的小游戏，第一下点玩法目标就有反馈。卡面不设加载封面、进度条或开始页。让首次互动所需的画面和逻辑随卡就绪，其他素材在试玩中按需补齐。

动态画面要给玩家一个值得出手的机会。例如目标在远近景之间穿行，玩家看准时机点一下出招，命中或落空都有清楚的反馈；下一次可以换个时机再试。保留原作最有辨识度的角色、动作或场景，让人一眼看出在玩什么。

## 首页输入

**首页卡面只采用宿主确认的独立单击。** 玩家可以依次完成几次单击，例如先选贴纸，再点纸页决定位置；每一步都给出可见反馈，两步之间允许停留。落地页按 [完整移动端适配](fullapp.md) 保留其实际环境支持的操作。

- 不依赖滑动、拖拽、摇杆、长按、按住再松开、双击或连续点击的速度。
- 点击与 Feed 滑动的区分只在宿主接入层做一次：优先使用宿主 tap；只有触点转发时，才按按下与松开的位移过滤滑动，做法见 [卡面宿主](../platforms/interest-card/integration.md#opencard-卡面)。游戏代码只接收转译后的单击坐标，不监听原始触摸事件、不自行拼手势，这样同一份玩法可在卡面、落地页和预览中复用，也不会把一次点击重复结算。
- 从热区开始滑过、划走或滚动 Feed 时不触发玩法，也不劫持宿主手势；不能在按下瞬间执行动作。不同点击目标分别命中，同一次单击只消费一次。
- 无输入时由环境、角色或镜头的运动提示玩法机会，但不能替玩家完成任务、赢下一轮或自动跳页。首触前的演示与正式成绩、失败判定及资源消耗隔离。

## 先确认原作，再选策略

读取 `game-analysis.md`，从原作体验、作者说明、源码或录屏中确认以下内容，注明文件路径、关卡或时间码：

1. 玩家控制谁、操作哪个对象；完成所选片段需要哪些输入，是否必须同时移动、瞄准或转镜。
2. 第一个有意义的决定是什么；输入后哪个对象或状态改变，碰撞、计分或任务判定如何发生。
3. 首屏需要哪些角色、场景和资源；竖屏能否同时看清主体、目标与结果。
4. 卡面可以完成到哪一步；完整游戏还有什么值得继续，落地页能否恢复这一状态。

封面只能说明构图，录屏可说明动作顺序；输入绑定、判定、存档及跨页能力要另行验证。证据不足的规则标为“待验证”，拟新增的操作标为“拟改造”。只有视频或素材且没有可用交互实现时，先记录缺口，不能将视频播放描述成可操控试玩。

## 选择一种主策略

以落地页的对应场景为视觉参照，卡面尽量对齐角色轮廓、标志性景物、主色调和动作反馈。选取完整游戏里一个有代表性的动作做成单击试玩，让玩家进入落地页时一眼就能认出刚才玩的游戏。

| 选择条件 | 主策略 | 卡面承载与停止位置 |
| --- | --- | --- |
| 所选核心片段的必要操作原生就能用独立单击完成，小屏仍看得清对象和结果，无需改写操控 | **原玩法直玩** | 同屏保留真实操作区域、目标与反馈，沿用原输入、判定和游戏循环，可以再玩一轮。落地页扩展关卡、难度或时长。 |
| 完整流程较长，开头有可独立完成且能改变任务状态的步骤 | **真实前序体验** | 直接呈现订单、材料或待处理对象。将前序适配为独立单击，真实改变订单、半成品或可编辑草稿；可顺畅完成的前序尽量做完，停在下一步需要更多空间、系统或时间的位置。 |
| 核心操作依赖并行控制、自由镜头、横屏或完整系统，或原作主要提供观察与探索 | **单动作轻互动** | 选一个局部场景和代表性动作，以固定或辅助镜头降低操控成本；用一次或数次单击选择对象、位置或时机，每一步推进真实状态。开放移动、多角色或完整系统放在落地页。 |

只有原生单击足以完成所选片段，才能称为“原玩法直玩”。原作能点开火按钮，不代表其余必需的移动、瞄准也能在首页完成。若把持续转向改为点选路线、把按住起跳改为固定力度单击起跳，应记录辅助了哪些维度，归入对应的前序体验或轻互动。

两次单击的形式也不决定策略：先选贴纸再点纸页，若写入正式可编辑草稿，是“真实前序体验”；若只在独立试贴区体验摆放，是“单动作轻互动”。跨页续接另行验证。

## 沉浸式构图

**保留宿主外框，让游戏场景或玩法操作面铺满可用内容区，禁止卡套卡。** 第一眼就应看到能操作的对象。343×434 是现有设计参考，最终以目标卡槽实测宽高、安全区和实际画布边界为准。

- 不在宿主卡内再包一张带圆角、投影或整圈留白的展示卡，沿用宿主标题和底栏。不要让额外标题区或底部按钮条把玩法挤成小窗。
- 棋盘边界、订单、纸页等承载规则或操作的对象可以保留。固定比例对象保持比例，由同一场景的桌面或背景自然填满剩余空间，不拉伸画布。
- 主体、可点目标和关键反馈尽量同框。按实际尺寸重排镜头、HUD 与命中区，核对操作前、动作中和结果画面；不能只检查静止封面。
- 必要计数、状态和切镜控件浮在场景内或贴近作用对象，避开准星、路线、落点及手指遮挡区。浮层点击不得同时穿透到场景。
- 提示只写当前动作，例如“看准空隙，点推手”“点目标试射”。主信息与说明拉开字号层级，选中、成功和失败用明显且一致的颜色或形态区分。

在 `DESIGN.md` 中给出带宿主外框的实尺寸构图，标出主体、目标、HUD、安全区和命中范围；同时给出首次操作后的画面，确认反馈仍可见。

## 单击如何贡献真实玩法

先写清“点谁、为什么此时点、点后什么会变”，再设计动效。单击应作用于场景或数据，不能让任意位置都播放同一段成功动画。

| 原操作的价值 | 首页适配 | 必须能观察的结果 |
| --- | --- | --- |
| 推、挥拍、投递重在时机 | 场景自行运行，用户看准时机点推手、球拍或礼物，执行一次有限动作 | 提前、合适和延后操作按真实位置与判定产生相应碰撞、命中或落点。 |
| 拖放决定对象与位置 | 点对象进入选中态，再点一个合法位置放置 | 换位置得到不同布局；无效落点保留选择并反馈原因，写入相应对象或草稿状态。 |
| 移动重在到达目的地 | 原作确有可控角色、可行走地形和碰撞时，点地指定目的地，由原移动逻辑沿可达路线行走 | 新目的地可以改道；到达由真实位置决定。点天空或不可达处按状态反馈，切镜保留路线。 |
| 自由转镜重在选择观察对象 | 同时露出两个可辨认的景物，点选后切到相应机位 | 两处选择呈现不同区域；原场景模拟继续，不把观察镜头冒充角色移动或任务完成。 |
| 接单、选材料或配置重在任务准备 | 点实际订单、材料或参数，调用对应的原作逻辑 | 订单阶段、材料数量、半成品或生成结果真实改变，重复操作符合原规则。 |

路线、蓄力或轨迹本身构成技巧时，只保留单击能表达且有意义的一维选择；不能体现原作价值时，换一个真实前序或标为待适配。

为每个动作写清可执行条件、状态变化和反馈，包括等待、点空、无效目标、动作未完成又点、完成后再点及重试。计数由真实碰撞、过门、收集或任务事件驱动；同一对象不能因重复通知再次结算。是否重玩、重玩恢复哪些状态由项目方案明确。

## 卡面与落地页的切分

**每张游戏卡面都要有一个可见的落地页按钮。** 从试玩首屏就能主动打开完整游戏。按钮贴合游戏美术，避开试玩热区，由宿主跳转到实际存在的游戏页面。点玩法目标只触发游戏动作，点按钮只跳页。这是游戏卡对生成 skill「不在卡里再做一套宿主底部按钮」的例外：按钮画在游戏画面内，是玩法的一部分，不复刻宿主底栏的样式、位置和文案。

- 写明卡面停在哪一步、落地页第一屏从哪里开始、恢复哪些完整操作。入口文案与真实下一步一致，例如“自由漫游”“体验完整配送”。
- 只有产品方案要求续接，且宿主传参或存档交接实际验证通过时，才使用“继续配送”“继续编辑这页”等承诺。列明订单、对象、位置或草稿的交接字段，核对落地页首屏还原结果。
- 两端都能读写本机缓存不代表共享同一份状态。未验证续接时，从原作对应入口开始，并记录未覆盖范围。
- 返回、重进或重复打开入口不重复结算；卡面与落地页各自持有实例，续玩通过宿主显式交接。接入见 [卡面宿主](../platforms/interest-card/integration.md#opencard-卡面)，状态约定见 [宿主通信](../platforms/interest-card/communication.md)。

## 按试玩范围裁剪资源

卡面默认选一个代表性场景，保留能走完一次「操作 → 判定 → 反馈」的最小玩法组合。例如落地页有多张地图、多种技能和敌人，卡面可只用一张地图、一种敌人和一个技能，保留该技能的释放、命中和结果反馈。若核心玩法依赖两种单位配合，则保留这组必要单位。

卡面使用独立的资源清单，可以大幅裁减落地页的模型、纹理、地图和特效，也可以用 Canvas 2D 重绘同一场景，通过分层视差、前后遮挡或近大远小还原空间感。例如落地页是 3D 跑酷，卡面可把同一段赛道画成分层滚动的背景，把主角画成精灵，保留熟悉的障碍、起跳姿态和落地反馈，操作简化为点按起跳。

**原作主体有写实质感时，卡面主体用原作素材做变形，不得退化成程序画的扁平图。** 写实质感指主体有真实光照、高光、半透明或材质细节，例如照片级食物、实拍道具或写实渲染的角色；卡通风或低多边形的原作仍可按上一段重画。素材按以下顺序取：原作的贴图、精灵或渲染帧；按原作参考帧生成的写实图。把图贴到网格或分片上（Canvas 2D 用 `drawImage` 按三角形或分片裁切绘制），按玩法做形变、位移和光影叠加；首帧先画出主体的静态图，网格随后加载。不要用几块渐变色和一道高光重画主体。创作者明确同意改画风时例外，并在 `DESIGN.md` 写明。

## 重试与生命周期

- 失败时保留可展示画面与重试入口；重试清理旧实例及监听，忽略旧回调，避免重复动作或双循环。
- 划走时暂停循环与声音，重进重置帧时钟并按设计恢复或重开，卸载释放实例。恢复后不累积巨大时间步、不重弹开始页、不提交待机演示成绩。

## 写入 DESIGN.md

每个项目补齐下面这条链，供引擎实现与宿主接入共同读取：

> 原作证据与约束 → 主策略及理由 → 首屏构图 → 第一次点哪里、何时点 → 状态与可见反馈 → 卡面停止位置 → 落地页入口、首屏与交接状态。

同时记录动作条件、无效与重复输入、重玩规则、首次互动依赖、划走重进行为和可回放的验收场景。批量项目逐项对应原作与目标工程，不能按链接顺序绑定；缺少证据时写最能改变选型的待核项。

例如《挤地铁》可选“单动作轻互动”：车门、下车人流、待上车队列和推手同框；用户看准空隙点推手，一次只推一次，按真实碰撞和越门事件计人数；完整车次在落地页恢复自由拖动。验收比较下车时点、通道让出后点、推手未复位又点和从推手上划走，分别记录反馈与实际人数。

## 卡面验收

设计阶段写明输入和预期结果；实现后逐项记录“通过、失败或未验证”，附环境、版本和对应证据。构建成功或文件存在不能代替实际预览和操作。

| 检查项 | 操作与通过依据 |
| --- | --- |
| 构图与外观 | 在实际卡槽试玩后进入落地页，对照同一场景或动作，确认角色、环境和反馈能让人认出是同一个游戏，且卡面上的操作目标清晰可见。 |
| 首次操作 | 冷启动直接看到动态试玩画面；首次有效单击直接作用于玩法，每次只触发一次，点空与忙碌状态有对应反馈。 |
| 策略成立 | 直玩保留所选片段的原核心输入与规则；前序产生真实中间状态；轻互动比较不同目标或时机及无输入状态，结果忠于所选玩法。 |
| 单击与 Feed 手势 | 在真实首页宿主测试独立单击、连续多次单击、从热区滑过和划走；目标命中正确，滑动不误触，重试及重进无重复监听或计数。 |
| 加载与恢复 | 检查冷启动、缓存重进、加载中划走、失败重试及隐藏恢复；后续素材加载不阻塞第一次互动，恢复后无双循环或异常状态推进。 |
| 落地页承接 | 点击卡内落地页按钮进入对应游戏页面，首屏与入口文案一致；承诺续接时用两笔不同订单或两个草稿验证还原，返回重进不重复结算。 |
| 尺寸与覆盖范围 | 在实测卡槽复核画布比例、镜头和触点；分别记录本地试玩、模拟器与真机结果。卡面有限场景或单动作不得描述为完整系统。 |

首页单击和 Feed 手势必须在真实首页宿主验证，桌面试玩或落地页不能代替。缺少该环境时标为“真机首页未验证”。


---

## 文件: douyin-interest-card-generate/references/microapp/microapp-lynx/SKILL.md

---
name: microapp-page-lynx
description: 在上游选择 Lynx 时生成或续改抖音小程序主应用页面；应用工坊和 Lynx 能力限制、等价适配及对应工程规范。
---

# Lynx 页面生成

写主应用页面前，固定读取 [Lynx 共享实现规则](../../lynx/shared-rules.md)、`upstream/references/workshop-generation.md`、`capability-handling.md`、`workshop-workflow.md` 和 [常用界面写法](ui-patterns.md) 全文。根据需求与设计逐页确定可用视口、可增长内容、固定区域和末项到达方式；需要连续浏览可能超出视口的内容时，先按 `ui-patterns.md` 确定滚动结构。只应用符合本页条件的规则，结构变化时重新核对；逐页按 `capability-diff.md` 的「能力事实与读取入口」读取涉及维度的采用快照，再应用工坊生成要求与 Taro 适配。

本入口的页面能力与工程规则适用于主应用页面；兴趣卡 Widget 按其现有流程执行，并按涉及能力遵循 Lynx 共享实现规则。已知的抖音小程序能力沿用其平台行为。新工程使用 `init.sh --renderer lynx`（保留业务场景参数），每个新页面显式 `renderType: 'lynx'`。能力命中黑名单时在 Lynx 内适配；不可实现的必需动作说明阻塞。继续当前 renderer，不读取其他 renderer 的生成说明。沿用工程现有 lint、构建、预览和交付入口。

## 主应用能力限制

Canvas 配置与初始化见 [Canvas 接入说明](canvas-compatibility.md)。Canvas V1、map 和实时 camera 取景按工坊禁用项处理。门户展示地址可使用地址卡片，但地图选点提交不能静默替换为地址展示。

## 页面配置与浮层

布局、背景和间距等静态样式使用页面导入的普通 CSS，让 Taro 生成对应页面 TTSS。动态值可保留行内样式。每个自定义导航页面根据顶部背景显式设置页面配置的 `navigationBarTextStyle` 为 `black` 或 `white`。视频浮层用独立点击区域绑定交互，避免不支持的 `pointer-events: none`。

固定比例图片由外层 View 设置宽高、圆角和溢出裁剪，Image 填满容器并使用 `aspectFill`。横向 ScrollView 设置明确高度，内层 View 用普通 CSS 设置 `display: flex`、`flex-direction: row`，子项用 `flex-shrink: 0` 保持宽度。Textarea 随容器填满时使用明确高度或定位容器。

## 播放页

使用 Taro `Video` 时，先按 `upstream/references/component_diff.md` 的 video 条目核对实际要写的每个属性和事件。省略无需求的属性，显式写 `loop={false}` 也算使用该属性。通过视频上下文发送播放/暂停动作，以实际播放、暂停和错误事件更新提示；收藏状态独立于播放状态。

## 新建工程命令

普通小程序：

```bash
bash "${SKILL_DIR}/init.sh" /workspace/project/microapp --renderer lynx
```

兴趣卡落地页使用同一 renderer。将 `$service_domain` 代入原流程确定的服务域（open 或 closed）：

```bash
bash "${SKILL_DIR}/init.sh" /workspace/project/card-app --renderer lynx --with opencard --opencard-service-domain "$service_domain"
```


---

## 文件: douyin-interest-card-generate/references/microapp/microapp-lynx/upstream/references/css_diff.md

# Lynx Miniapp CSS/TTSS Diff

Decision document for generating, migrating, and reviewing TTSS for Lynx-rendered Douyin miniapp pages. The baseline is **webview-rendered Douyin miniapp TTSS**: any style a webview miniapp page can use is assumed to work unless this document marks it otherwise. Do not infer limits from browser CSS, WeChat miniapp, or generic Lynx docs.

## Contents

- [How to Use](#how-to-use)
- [CSS Hard Rules](#css-hard-rules)
- [Core Differences](#core-differences)
- [Capability Tables](#capability-tables)
- [Common Alternatives](#common-alternatives)
- [Legacy Lynx Layout in Existing Code](#legacy-lynx-layout-in-existing-code)
- [Review Checklist](#review-checklist)
- [Debug Order](#debug-order)
- [Evidence Drill-down](#evidence-drill-down)

## How to Use

1. Identify which capability area the input TTSS uses (display, flex, text, selectors, units, ...).
2. Check its status in the capability tables: ✅ supported, 🔁 diff, ⚠️ partial, 🚫 unsupported (semantics defined in compatibility-model.md).
3. If the status is 🔁/⚠️/🚫, rewrite following the listed alternative; prefer rewrites that stay valid webview miniapp TTSS so both render modes work.
4. For long-tail properties not listed here, check the evidence matrix in `css_support/properties.md`, `css_support/selectors.md`, and `css_support/layout.md` before judging. If neither source lists a restriction, preserve the webview behavior; for uncommon properties, note low confidence in review reports instead of inventing a support claim.
5. Judge values separately from properties: a property can be supported while a specific value, unit, or function of it is not (`white-space`, `text-overflow`, `flex-basis: min-content`, `steps(n)` are the canonical cases).

Silent failure warning: unsupported properties are stripped at template encode with a devtool warning ("Unsupported property 'float' was removed during template encode"), and unsupported selectors parse but never match. Nothing crashes — the style just doesn't apply. Treat encode warnings and never-match selectors as review failures.

## CSS Hard Rules

These are this document's own rules, numbered independently from the shared generation constraints. Cross-references below say "CSS Hard Rule N" for this list; shared rendering policies use named anchors in generation-constraints.md.

1. Never rely on webview default layout. Lynx's default `display` is `linear` (a Lynx-specific vertical layout), not block flow: children do not auto-fill parent width, and unstyled nested `view`s can collapse to size 0. Layout containers must declare `display: flex` plus explicit `flex-direction`, `justify-content`, `align-items`. Output stays on Web-baseline layout primitives (Flex/Grid): never emit `display: linear`, `linear-*`, or `relative-*` in output TTSS (generation-constraints.md#layout-output).
2. Generation quality rule: declare an explicit shrink policy on flex children — full three-value `flex: <grow> <shrink> <basis>` or explicit `flex-shrink` — because Lynx has no automatic min-content floor; protect non-compressible content with `flex-shrink: 0` or `min-width`/`min-height`. In review, a missing shrink declaration is a ⚠️ risky finding when content may be compressed, not an unsupported feature.
3. Keep `rpx` as the primary responsive unit. Lynx converts `rpx` exactly like webview miniapp (`value × screen_width / 750`); never convert `rpx` values during migration.
4. Never generate `@media`. Use `rpx`/`vw` fluid sizing or JS-driven class switching.
5. Never generate `::before`/`::after`, structural pseudo-classes (`:first-child`, `:nth-child()`, ...), or state pseudo-classes (`:checked`, `:disabled`). Use real TTML nodes and data-driven classes.
6. Page-level vertical scrolling requires a root `scroll-view` with `height: 100%` (generation-constraints.md#page-scrolling); webview's default document scrolling does not exist. Do not express real scrolling with `overflow`; use `overflow: hidden` only for clipping.
7. `z-index` requires a positioned element. Inside `scroll-view`, give the parent `position: relative; z-index: 0;` so z-indexed children keep following the scroll.
8. No SVG through CSS or `image`: no `url(*.svg)`, SVG data URIs, or SVG base64 in `background-image`/`mask-image`, and `image` does not render `.svg`. Use the Lynx-added `svg` component with explicit `width`/`height` in `style`.
9. Convert unsupported units before output: physical units (`cm`/`mm`/`in`/`pt`/`pc`) and `ch`/`ex` are not normalized at runtime (`1in = 96px` is the only safe conversion rule). Never emit negative `padding` — Lynx applies it instead of discarding it.
10. Animate with `transform` and `opacity` first; keep `@keyframes` simple.

## Core Differences

### 1. Default layout model

Webview miniapp `view`s follow block flow: children fill parent width and stack vertically. Lynx defaults to its own linear layout where children size to content.

```css
/* Webview: .child fills 200px automatically */
.parent { width: 200px; }

/* Lynx: make the layout explicit */
.parent {
  width: 200px;
  display: flex;
  flex-direction: column;
}
.child { width: 100%; }
```

Nested containers need an explicit size chain — every level declares its size or receives it from flex:

```css
.card { width: 100%; height: 240rpx; display: flex; flex-direction: column; }
.card-body { width: 100%; flex: 1 1 0; }
```

### 2. Page scrolling model

Webview pages scroll as a document; `onPageScroll`/`onReachBottom` and `tt.pageScrollTo` build on that. Lynx pages do not scroll by themselves — scrolling regions are `scroll-view` components (see Alternative 4.1). The related JS APIs and lifecycles are unsupported; route them through `api_diff.md` and `framework_diff.md`.

### 3. Box model defaults

Lynx initially uses `box-sizing: auto`, which normally resolves to `border-box`; legacy Web-aligned configuration can resolve it to `content-box`. Webview miniapp defaults to `content-box`. Set the box model explicitly so width, padding, and border calculations remain independent of configuration:

```css
/* Preserve webview sizing on migrated code */
* { box-sizing: content-box; }

/* Or normalize new code */
* { box-sizing: border-box; }
```

`box-sizing` only fixes size math; it does not fix block-flow, float, or percentage-chain differences.

### 4. Margin collapsing

Webview collapses adjacent vertical margins; Lynx always adds them.

```css
/* Webview: 20rpx gap (collapsed). Lynx: 40rpx gap. */
.a { margin-bottom: 20rpx; }
.b { margin-top: 20rpx; }

/* Fix: single-sided margins ... */
.b { margin-top: 0; }

/* ... or gap on a flex container */
.list { display: flex; flex-direction: column; gap: 20rpx; }
.list .item { margin: 0; }
```

Parent-child margins also do not collapse: when webview relied on a parent margin collapsing with the first child's margin, redistribute the values so the sum equals the webview visual gap.

### 5. Flex shrink and the missing content floor

Shrinkage distributes by `flex-shrink × base size`, and Lynx items shrink below their content size (as if `min-width: 0`/`min-height: 0` were set). Webview items stop at their content's minimum size. Consequences:

```css
/* Risky: relies on webview's content floor */
.label { width: 400rpx; flex-shrink: 1; }

/* Stable: uniform basis + explicit floors */
.main { flex: 1 1 0; min-width: 0; }
.icon { flex: 0 0 auto; }
```

Do not distribute overflow with different `flex-shrink` weights on different widths; use uniform-basis `flex-grow` ratios, explicit sizes, or `flex-shrink: 0`.

### 6. Text wrapping and ellipsis

Only `white-space: normal | nowrap` exist, and Lynx text may not wrap by default — set `white-space: normal` when wrapping matters. Single-line ellipsis needs the full trio plus a resolvable width:

```css
.one-line {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  /* container or self must have a definite width/max-width */
}
```

`word-break`, `overflow-wrap`/`word-wrap`, `text-transform`, `letter-spacing` (partial), and the `pre*` white-space values do not carry over; wrap/transform text in the data layer instead. Multi-line clamping: see Alternative 4.11.

#### Flex centering of text actions

Centering a component and centering the content drawn inside it are different operations. For a fixed-size text action, put the size, background, and Flex alignment on a `view`, with a `text` child carrying the label. Do not rely on Flex alignment on the `text` node itself to center its glyphs inside that box.

```html
<view class="action" bindtap="handleAction">
  <text class="action-label">Continue</text>
</view>
```

```css
.action {
  width: 200rpx;
  height: 72rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  background-color: #2a66d9;
  border-radius: 16rpx;
}
.action-label { color: #ffffff; font-size: 28rpx; }
```

For Taro, express the same structure with `View` / `Text` and `onClick`; verify the compiled TTML/TTSS. Preserve disabled handling and interaction feedback when adapting existing controls. Keep native `button` when its form or open capabilities are required.

Use `image.mode` for fitting the image inside its bounds, and supported `input` / `textarea` rules for editing content. Do not treat their internal pixels, glyphs, or caret as ordinary Flex children. These distinctions do not prohibit the component itself from being a Flex item. See [component-specific guidance](component_diff.md#component-placement-and-internal-content); do not turn this recommended text-action structure into a universal non-container Flex error.

### 7. Fonts

Android does not support woff/woff2 fonts. Prefer system font stacks; if a custom font is required, replace woff/woff2 sources with base64-encoded data URIs or a verified format:

```css
@font-face {
  font-family: 'CustomFont';
  src: url("data:application/font-woff2;base64,...");
}
```

Treat `@font-face` as needing target verification on both platforms.

### 8. The `page` root

`page` exists as the root selector in Lynx TTSS, but do not assume webview's default page background/scroll behavior. Full-page background belongs on `page`; content-container background belongs on the root `view`. H5-derived styles that targeted `body` map to `page` (page-wide) or the root `view` (content area). When `html` and `body` have separate backgrounds, normally map them to `page` and the root `view` respectively. An ordinary `.body` view paints only its own layout bounds; it does not propagate a background to the viewport.

## Capability Tables

Columns: webview miniapp TTSS writing → Lynx status → difference → alternative.

### 3.1 Display

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| (no `display`, block flow) | 🔁 | Default is Lynx linear, not block flow | Declare `display: flex` + direction explicitly |
| `display: block` | 🔁 | Supported as a declaration, but carries no Web BFC semantics: no auto full-width children, no margin collapse | Preserve the declaration; audit children for width/margin assumptions. For layout-sensitive containers prefer explicit `display: flex` |
| `display: inline` | 🚫 | No inline text flow | Remove; style text through `text` nodes/classes |
| `display: inline-block` | 🚫 | No inline boxes | Flex row + `flex-wrap` (see 4.6) |
| `display: flex` | ✅ | Defaults differ (`justify-content: stretch`) | Declare direction/justify/align explicitly |
| `display: grid` | ✅ | Subset; placement shorthands require the public version boundary | See 3.3 |
| `display: table*` | 🚫 | No table layout algorithm | Grid (see 4.7) |
| `display: list-item` | 🚫 | No list markers | Real marker nodes |
| `display: contents` | 🚫 | Box cannot be skipped | Keep the container or flatten manually |
| `display: none` | 🔁 | Removes the parent from layout, but a `text` child can remain visible in the current Lynx rendering behavior | Put `display: none` and `overflow: hidden` on the same hidden parent selector |

When a hidden subtree contains `text`, keep the workaround scoped to the hidden state and apply both declarations to the same parent. Do not move `overflow: hidden` to the `text` child or a general visible-state container.

```html
<view class="panel {{hidden ? 'is-hidden' : ''}}">
  <text>{{message}}</text>
</view>
```

```css
.is-hidden {
  display: none;
  overflow: hidden;
}
```

### 3.2 Flex

> **Evidence drill-down:** flex defaults table and the shrink-algorithm details — `css_support/layout.md`.

| Capability | Lynx | Rule |
| --- | --- | --- |
| `flex-direction` / `flex-wrap` / `flex-flow` | ✅ | Declare direction explicitly |
| `justify-content` | 🔁 | Lynx default is `stretch`, webview default is `flex-start`; never rely on the default |
| `align-items` / `align-self` / `align-content` | ✅ | — |
| `flex-grow` | ✅ | — |
| `flex-shrink` | 🔁 | No auto min-content floor; declare per-item shrink policy when generating (CSS Hard Rule 2). In review, missing declarations are a ⚠️ risky finding, not unsupported |
| `flex-basis` | ⚠️ | `min-content` becomes `0px`, `max-content` becomes `auto`; use lengths or `auto` |
| `flex` shorthand | ✅ | Prefer full three-value form (`flex: 1 1 0`, `flex: 0 0 auto`) |
| `order`, `gap`/`row-gap`/`column-gap` | ✅ | Prefer `gap` for spacing |

```css
/* Recommended: everything explicit — defaults differ from webview */
.row {
  display: flex;
  flex-direction: row;
  justify-content: flex-start; /* Lynx default is stretch, not flex-start */
  align-items: center;
  gap: 16rpx;
}
.row .main { flex: 1 1 0; min-width: 0; }  /* fills, may shrink, protected floor */
.row .icon { flex: 0 0 auto; }             /* never compressed */
```

### 3.3 Grid

> **Evidence drill-down:** grid tracks, placement, and alignment vocabulary — `css_support/layout.md`.

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `grid-template-columns/rows` (lengths, `fr`, `repeat()`) | ✅ | — | — |
| `grid-auto-columns/rows`, `grid-auto-flow` | ✅ | — | — |
| `gap` family | ✅ | — | — |
| `justify-items` / `justify-self` | ✅ | Values: `start`/`center`/`end`/`stretch` | — |
| `align-items` / `align-self` | 🔁 | Vertical alignment uses flex-style values | `flex-start`/`center`/`flex-end`/`stretch`/`baseline` |
| `grid-column`, `grid-row` placement shorthands | ⚠️ | Available when both Douyin client `>= 40.3.0` and miniapp base library `>= 4.30.0.0` | Prefer start/end longhands when either version is lower or unknown |
| `grid-area` shorthand | 🚫 | Unsupported | Split into start/end |
| Named lines, `subgrid` | 🚫 | — | Numeric lines; flatten structure |
| `minmax()` complex forms | ⚠️ | Intrinsic-size combos may diverge | Fixed lengths or `fr` |

Generated user-facing guidance must use only the public boundary: Douyin client `>= 40.3.0` and miniapp base library `>= 4.30.0.0`. Do not add non-public runtime, rollout, engine, or feature-flag interpretations.

```css
/* Available with Douyin client >= 40.3.0 and miniapp base library >= 4.30.0.0 */
.wide { grid-column: 1 / 3; }

/* Default-safe output when either public version is lower or unknown */
.wide { grid-column-start: 1; grid-column-end: 3; }
.wide-alt { grid-column-start: span 2; }  /* or: grid-column-span: 2 */
```

Grid children that contain shrinking text or scrollable content need the same explicit floors as flex items: `min-width: 0` / `min-height: 0`.

### 3.4 Position

> **Evidence drill-down:** stacking context and compositing behavior inside scroll containers — `css_support/layout.md`.

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `position: static` | 🚫 | Does not exist | Remove; default already behaves as non-static |
| `position: relative` / `absolute` | ✅ | Declare absolute offsets explicitly. An offset can leave an auto-sized box too little space for its contents. | Check [absolute positioning and content sizing](css_support/layout.md#absolute-positioning-and-content-sizing). |
| `position: fixed` | 🔁 | Missing/auto `left` or `top` resolves to viewport zero on that axis rather than the Web static-flow position; specify offsets explicitly. Fixed to the viewport, but inside `scroll-view` the reference frame can shift to the scroll context and stacking is affected by the container | For generation, prefer fixed elements as siblings of the root `scroll-view` and pair with `env(safe-area-inset-*)` (4.12). For an existing interaction failure, treat moving the element as a structural candidate and follow `interaction_failure_diagnosis.md` before recommending it. |
| `position: sticky` | 🔁 | Supported; requires a scrolling container — in Lynx miniapp that means inside `scroll-view` (webview sticks to the page scroll) | Place sticky elements inside the root `scroll-view` (4.3) |
| `z-index` | 🔁 | Needs positioned element; compositing can detach children from scroll | CSS Hard Rule 7 |
| `inset-inline-start/end` | ✅ | Logical insets for RTL | — |

For a visible-but-untappable element, these positioning and stacking
differences are candidate causes, not confirmed root causes. Static structure
cannot prove which node wins runtime event hit testing. A hit test that returns
an ancestor or sibling proves only that the intended target did not win that
tap. Use the consumer workflow’s interaction executor and
`interaction_failure_diagnosis.md` for environment-scoped hit testing,
controlled experiments, and causal confidence. Do not claim that raising
`z-index`, changing `pointer-events`, removing a sibling, or restructuring the
fixed element cannot work unless that exact mutation was tested in the failing
environment.

```css
/* z-indexed children inside scroll-view can stop following the scroll (CSS Hard Rule 7) */
.list-header {
  position: relative;
  z-index: 0; /* parent establishes the stacking context */
}
.list-header .badge {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  z-index: 10; /* now follows the scroll with its parent */
}
```

### 3.5 Box Model

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `width`/`height`, min/max variants | ✅ | Percentages need an explicit parent size chain | Build the chain or use flex |
| `aspect-ratio` | ✅ | — | Good for media placeholders |
| `margin` | 🔁 | No collapsing; negative margins work | Single-sided margins or `gap` (see Core 4) |
| `padding` | 🔁 | Negative values are applied, not discarded | Never emit negative padding |
| `border*`, `border-radius`, logical radii | ✅ | — | — |
| `box-sizing` | 🔁 | Initial `auto`: normally `border-box`, legacy Web-aligned configuration may use `content-box`; webview defaults to `content-box` | Set explicitly (see Core 3) |
| `box-shadow` | ✅ | — | — |
| `overflow` | ⚠️ | `hidden` clips; real scrolling is not expressed via CSS | `scroll-view` for scrolling; `overflow: hidden` for clipping/ellipsis |
| `clip-path` / `mask-image` | ⚠️ | Complex shapes/masks need target verification; no SVG sources | Simplify or use bitmap assets |

```css
/* overflow is for clipping only — real scrolling belongs to scroll-view (4.1/4.2) */
.thumb-wrap { overflow: hidden; border-radius: 16rpx; }

/* Never emit negative padding: webview discards it, Lynx applies it */
.bad { padding-bottom: -2rpx; }
.fixed { padding-bottom: 0; }
```

### 3.6 Text

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `color`, `font-size`, `font-weight`, `font-style`, `line-height`, `text-align`, `text-decoration` | ✅ | — | — |
| `font-family` | ⚠️ | Platform fonts; Android has no woff/woff2 | System stacks first (Core 7) |
| `white-space: normal / nowrap` | 🔁 | Only these two; wrapping may need explicit `normal` | Set explicitly on text that must wrap |
| `white-space: pre / pre-wrap / pre-line / break-spaces` | 🚫 | — | Real line-break nodes or preprocessed text |
| `text-overflow: clip / ellipsis` | ✅ | Only these values (`fade` unsupported) | Pair with nowrap + overflow + width |
| `-webkit-line-clamp` / `display: -webkit-box` | 🚫 | Webview-only multi-line clamp | See 4.11 |
| `word-break` / `overflow-wrap` / `word-wrap` | 🚫 | Stripped at encode | Control container width and `white-space` |
| `text-transform` | 🚫 | — | Transform in the data layer |
| `letter-spacing` / `word-spacing` | ⚠️/🚫 | `letter-spacing` partial, `word-spacing` unsupported | Verify on target or adjust content/layout |
| `text-indent` | ⚠️ | Partial | Padding/margin indent |
| `vertical-align` | ⚠️ | Not a layout tool | Flex alignment |
| `writing-mode` / `text-orientation` / `unicode-bidi` / `hyphens` / `tab-size` | 🚫 | — | Data-layer handling; `transform` rotation if truly needed |
| `direction: ltr / rtl` | ✅ | Pair with logical properties for RTL | — |

```javascript
// text-transform is stripped — transform in the data layer instead
this.setData({ label: rawLabel.toUpperCase() }); // instead of text-transform: uppercase
```

### 3.7 Selectors

> **Evidence drill-down:** full selector/pseudo-class matrix, including every parse-but-never-match selector — `css_support/selectors.md`.

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| tag / class / ID / universal | ✅ | — | Prefer classes |
| descendant / child / sibling / group | ✅ | General sibling: keep simple | — |
| `[attr]`, `[attr='v']` | 🚫 | Parse but never match for styling | Explicit state classes |
| `[attr*=]`, `[attr^=]`, `[attr$=]` | 🚫 | Parse but never match for styling | Explicit state classes |
| `[attr~='v']`, `[attr|='v']` | 🚫 | Parse but never match for styling | Classes; use `.active` for class-token matching |
| `:active`, `:focus`, `:root`, `:not()` | ✅ | Don't nest unsupported selectors in `:not()` | — |
| `:hover` | ⚠️ | Platform dependent | Never the only feedback on mobile |
| `::placeholder`, `::selection` | ✅ | — | — |
| `:first-child`, `:nth-child()`, all structural | 🚫 | Parse but never match — silent | Index classes via `tt:for` (4.9) |
| `:checked`, `:disabled`, `:enabled` | 🚫 | Parse but never match | State classes from data (`.disabled`) |
| `:is()`, `:where()`, `:has()` | 🚫 | — | Expand to explicit classes |
| `::before`, `::after`, `::first-line`, `::first-letter`, `::marker`, `::backdrop` | 🚫 | Parse but never render | Real nodes (4.8) |
| `html` / `body` type selectors | 🚫 | No such nodes in the TTML tree — never match | Map to `page` / root `view` (Core 8) |
| `::v-deep` / `>>>` / `/deep/` scoped-style escapes | 🚫 | Framework-source syntax, not TTSS | Resolve at framework source (`third_party_framework_diff.md`) |

DOM node-query attribute syntax is a separate capability and does not prove TTSS support or miniapp API availability. The generic engine query subset uses unquoted attribute values; details and miniapp routing are in `css_support/selectors.md`.

```css
/* :disabled / :checked parse but never match — bind state classes from data (4.9) */
.button.disabled { opacity: 0.5; }
.checkbox.checked { border-color: #ff4d4f; }
```

### 3.8 Units and Values

> **Evidence drill-down:** full unit/value/color support matrix — `css_support/properties.md`.

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `rpx` | ✅ | Identical 750-based conversion | Keep as-is; primary responsive unit |
| `px`, `%`, `vw`, `vh`, `rem`, `em` | ✅ | `%` needs a resolvable size chain; content-sized `auto`/`fit-content`/`max-content` ancestors can create cycles | Set explicit ancestor sizes or use Flex space allocation; check intervening Linear/text measurement (`css_support/layout.md`) |
| `vmin` / `vmax` | ⚠️ | Inconsistent | `vw`/`vh` |
| `cm`/`mm`/`in`/`pt`/`pc` | 🚫 | Not normalized at runtime | Convert first (`1in = 96px`) |
| `ch` / `ex` | 🚫 | — | `px`/`em`/`rem` |
| `max-content` | ✅ | — | — |
| `fit-content` | ⚠️ | Works in normal flow; on absolute boxes stretched by opposing insets, `max-height`/`max-width: fit-content` does not constrain size | Explicit `height`/`width` |
| `width: min-content` / `height: min-content` / `flex-basis: min-content` | 🚫 | Unsupported for intrinsic sizes. In `flex-basis` the value parses as `0px` | `auto` or fixed values |
| `currentColor` | ⚠️ | Partial | Explicit colors / CSS variables |
| `oklch()` / `lab()` / `color-mix()` and other modern color functions | 🚫 | Absent from the support matrix | Resolve to hex/`rgb()`/`hsl()` before output |
| `inherit` / `initial` / `auto` / `none` | ✅ | — | — |

```css
/* Keep rpx exactly as written in webview TTSS */
.card { width: 340rpx; padding: 24rpx; }

/* Convert physical units before output — not normalized at runtime */
.stamp { width: 0.25in; }  /* webview input */
.stamp { width: 24px; }    /* Lynx output: 1in = 96px */
```

### 3.9 Functions

> **Evidence drill-down:** the complete `calc()` allowlist and timing-function facts — `css_support/properties.md`.

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `calc()` | ⚠️ | Length properties only | No calc on enum/color/integer/radius/transform |
| `var()` | ✅ | Theming tokens | — |
| `env(safe-area-inset-*)` | ✅ | Only the four safe-area values | — |
| other `env()` | 🚫 | — | Platform API / JS |
| `min()` / `max()` / `clamp()` | 🚫 | — | Explicit sizes, `rpx`, or JS classes |
| `linear-gradient()` / `radial-gradient()` | ✅ | Keep simple | — |
| `cubic-bezier()` | ✅ | Out-of-range control points extrapolate instead of clamping | Stay in `[0,1]` unless verified |
| `steps(n)` without direction | 🚫 | Invalid | `steps(n, end)` etc. — direction mandatory |
| timing keywords | 🔁 | `ease` ≡ `ease-in-out` ≡ `ease-in-ease-out` internally | Explicit `cubic-bezier()` for exact webview parity |

```css
/* calc(): length properties only */
.card {
  width: calc(100% - 32rpx);
  margin-inline-start: calc(var(--space) * 2);
}

/* Never on enum / color / integer / radius / transform values */
.bad {
  flex-direction: calc(row);
  z-index: calc(10);
  border-radius: calc(8rpx + 2rpx);
}

/* steps() must carry a direction */
.ticker { animation-timing-function: steps(5, end); }  /* steps(5) alone is invalid */
```

### 3.10 At-rules

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `@media` | 🚫 | Never takes effect | `rpx`/`vw` fluid sizing or JS classes (4.4) |
| `@supports` / `@layer` / `@charset` / `@namespace` / `@container` / `@scope` | 🚫 | — | Build-time or runtime branching |
| `@import` | ⚠️ | Build-chain dependent | Project build imports |
| `@font-face` | ⚠️ | Platform dependent; Android no woff/woff2 | System fonts or verified formats |
| `@keyframes` | ⚠️ | Basics fine, advanced combos unverified | Simple keyframes, transform/opacity |

### 3.11 Animation

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `transition*` | ✅ | — | Prefer transform/opacity |
| `animation*` | ⚠️ | Common properties fine; verify complex combos | Keep simple |
| `transform` | ⚠️ | `scale3d`/`rotate3d` invalidate the entire transform declaration; affected transform keyframes are omitted | Use `scale(x, y)`, `rotateX/Y/Z`, or `matrix3d`; `translate3d` remains supported |
| `transform-origin`, `opacity` | ✅ | Preferred animated properties | — |
| `transform-style` | 🚫 | No 3D contexts | Flatten |
| `perspective` | ⚠️ | Verify | Simplify 3D |
| `will-change` | ⚠️ | Optimization effect unverified | Reduce animated area instead |
| width/height/margin animation | ✅ | Triggers layout | Prefer transform/opacity |

```css
/* Preferred: transform/opacity transitions */
.button { transition: transform 0.2s ease, opacity 0.2s ease; }
.button:active { transform: scale(0.98); opacity: 0.8; }

/* Simple keyframes are safe; verify advanced combos on device */
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
.fade-in { animation: fade-in 0.3s ease-out; }
```

Skeleton shimmer: an opacity pulse is the cheapest form; the documented `background-position` shimmer works but animates layout-adjacent properties — avoid it in long lists.

Use CSS transitions or animations instead of `tt.createAnimation`.

### 3.12 Background and Visual

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `background` shorthand | ⚠️ | Attachment slots don't carry over | Expand into longhand properties |
| `background-color/-image/-size/-position/-repeat/-origin/-clip` | ✅ | No SVG sources (CSS Hard Rule 8) | Gradients or bitmap assets |
| `background-attachment` | 🚫 | No scroll-binding semantics | Drop the slot; keep the rest |
| small repeated bitmap backgrounds | ⚠️ | Some Android display scale factors expose approximately 1 px seams between tiles | Larger seamless assets, solid colors, or separate `image`/`view` layers |
| image-bearing `background` shorthand without clip/origin | 🔁 | Image layer may paint relative to `padding-box` even though the `background-clip` longhand default is `border-box`; dotted/dashed borders can expose the underlay | Split longhands and set `background-clip: border-box`; alternatively use a solid border or separate outer background/border and inner image |
| multi-layer `background-image` with `none` slots | 🔁 | `none` placeholder breaks list alignment | Remove layer + realign lists, or nest `view`s |
| `opacity`, `visibility` | ✅ | Use `display: none` to remove layout | — |

```css
/* Webview shorthand carrying an attachment slot */
.box { background: url('bg.png') 0 0 / cover no-repeat fixed #fff; }

/* Lynx: expand longhands, drop the attachment slot */
.box {
  background-image: url('bg.png');
  background-position: 0 0;
  background-size: cover;
  background-repeat: no-repeat;
  background-color: #fff;
}
```

### 3.13 Interaction and Scroll CSS

| Webview TTSS | Lynx | Difference | Alternative |
| --- | --- | --- | --- |
| `pointer-events` | 🚫 | — | Conditional rendering / event handling |
| `cursor` | 🚫 | Touch platform | State-class feedback |
| `user-select` | ⚠️ | Verify on target | Component/platform capability |
| `resize` | 🚫 | — | JS-driven sizing |
| `scroll-behavior` | 🚫 | — | `scroll-view` attributes/APIs |
| `scroll-snap-*` | 🚫 | No CSS snap | `swiper` for carousels/paging |
| `overscroll-behavior` | 🚫 | — | `scroll-view` `bounces` attribute (see `component_diff.md`) |

### 3.14 Lists, Counters, Generated Content, Tables

All 🚫: `content`, `quotes`, `counter-*`, `list-style-*`, `caption-side`, `table-layout`, `border-collapse`, `border-spacing`, `empty-cells`. Alternatives: real marker nodes, data-layer numbering, grid layout (4.7).

Also 🚫 (absent from the Lynx support matrix, layout-critical): multi-column layout (`columns`, `column-count`, `column-width`, `column-rule*`, `column-span`, `column-fill` — `column-gap` itself stays valid in flex/grid) → rewrite as grid columns or flex wrap; CSS shapes (`shape-outside`, `shape-margin` — float-dependent and float is unsupported) → rewrite with explicit layout.

## Common Alternatives

Scenario index by domain — layout & scrolling: 4.1 page scroll, 4.2 horizontal scroll, 4.3 sticky header, 4.5 float, 4.6 inline-block, 4.7 table, 4.10 margin collapse, 4.12 fixed bar + safe area; responsive & theming: 4.4 @media, 4.13 dark mode; text & generated content: 4.8 pseudo-elements, 4.9 structural pseudo-classes, 4.11 multi-line ellipsis.

### 4.1 Page-level scrolling → root scroll-view

Webview pages scroll by default; Lynx pages need an explicit scroll container filling the page.

```html
<!-- page.ttml -->
<scroll-view scroll-y="{{true}}" class="page-scroll">
  <view class="page-content">...</view>
</scroll-view>
```

```css
page { height: 100%; }
.page-scroll { height: 100%; }
.page-content { display: flex; flex-direction: column; }
```

`onPageScroll`/`onReachBottom` don't fire; use `scroll-view` `bindscroll`/`bindscrolltolower` instead (see `framework_diff.md`).

### 4.2 Horizontal scrolling → scroll-view + single flex-row track

Wrap all scrollable content in one child `view` laid out as a flex row with an explicit total width.

```html
<scroll-view scroll-x="{{true}}" class="h-scroll">
  <view class="h-track">
    <view class="h-card"></view>
    <view class="h-card"></view>
    <view class="h-card"></view>
  </view>
</scroll-view>
```

```css
.h-scroll { width: 100%; height: 220rpx; }
.h-track {
  display: flex;
  flex-direction: row;
  width: 900rpx; /* explicit total width */
}
.h-card { width: 300rpx; height: 200rpx; flex: 0 0 auto; }
```

Official docs demonstrate this track with Lynx linear layout; this skill standardizes on one direct Flex row wrapper per the Web-baseline layout output policy (CSS Hard Rule 1). Keep the explicit total width on the track, lock cards with `flex: 0 0 auto`, and avoid extra wrapper levels between `scroll-view` and the track.

### 4.3 Sticky header inside scroll-view

Webview sticks to page scroll; Lynx sticky only works inside the scroll container.

```html
<scroll-view scroll-y="{{true}}" class="page-scroll">
  <view class="section">
    <view class="section-header">Header</view>
    <view class="section-body">...</view>
  </view>
</scroll-view>
```

```css
.page-scroll {
  position: relative;
  z-index: 0; /* stacking context so sticky/z-indexed children follow the scroll */
}

.section-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background-color: #fff;
}
```

### 4.4 @media → rpx fluid sizing or JS class switching

```css
/* Webview (dropped in Lynx) */
@media (min-width: 768px) { .card { width: 50%; } }

/* Lynx: fluid by rpx (scales with screen width by design) */
.card { width: 340rpx; }

/* Or flex-wrap fluid columns */
.cards { display: flex; flex-wrap: wrap; gap: 24rpx; }
.card { flex: 1 1 40vw; min-width: 0; }
```

For genuine breakpoint behavior, compute a class in JS (screen info from app/page context) and switch `class="layout wide"` / `class="layout narrow"` in TTML. Note `tt.matchMedia`/`MediaQueryObserver` are unsupported (see `api_diff.md`) — derive breakpoints from window info APIs instead.

### 4.5 float → flex

```css
/* Webview */
.avatar { float: left; margin-right: 16rpx; }

/* Lynx (float is stripped at encode) */
.profile { display: flex; flex-direction: row; align-items: center; gap: 16rpx; }
.avatar { width: 80rpx; height: 80rpx; flex: 0 0 auto; }
.name { flex: 1 1 0; min-width: 0; }
```

### 4.6 inline-block tags → flex wrap

```css
/* Webview */
.tag { display: inline-block; padding: 8rpx 16rpx; }

/* Lynx */
.tags { display: flex; flex-direction: row; flex-wrap: wrap; gap: 16rpx; }
.tag { padding: 8rpx 16rpx; flex: 0 0 auto; }
```

### 4.7 table → grid

```css
/* Webview */
.table { display: table; border-spacing: 2rpx; }
.cell { display: table-cell; width: 100rpx; height: 60rpx; }

/* Lynx */
.table { display: grid; grid-template-columns: repeat(3, 100rpx); gap: 2rpx; }
.cell { height: 60rpx; border: 1rpx solid #eee; }
```

Not reproducible: table auto column-width distribution, `table-cell` vertical-align semantics, exact `border-collapse` rendering.

### 4.8 ::before/::after → real nodes

```html
<!-- Webview relied on .label::before { content: '*'; color: red; } -->
<view class="label">
  <text class="required">*</text>
  <text>{{labelText}}</text>
</view>
```

```css
.label { display: flex; flex-direction: row; gap: 4rpx; }
.required { color: red; }
```

Special case: hiding the native button border with `button::after { border: none; }` never works in Lynx — use the Lynx-added `hide-border` attribute on `button` (see `component_diff.md`).

### 4.9 Structural pseudo-classes → tt:for index classes

```html
<view
  tt:for="{{items}}"
  tt:key="id"
  class="item {{index === 0 ? 'first' : ''}} {{index % 2 === 1 ? 'even' : ''}}"
>
  <text>{{item.name}}</text>
</view>
```

```css
.item.first { margin-top: 0; }
.item.even { background-color: #f5f5f5; }
```

Same pattern replaces `:checked`/`:disabled`: bind state classes from data (`class="checkbox {{checked ? 'checked' : ''}}"`).

### 4.10 Margin-collapse compensation

```css
/* Webview visual gap: max(24rpx, 32rpx) = 32rpx; Lynx would render 56rpx */
.section { margin-bottom: 24rpx; }
.next-title { margin-top: 32rpx; }

/* Fix: keep only the larger one */
.section { margin-bottom: 0; }
.next-title { margin-top: 32rpx; }
```

Prefer `gap` on flex containers for list rhythm; audit parent+first-child margins the same way.

### 4.11 Multi-line ellipsis

`display: -webkit-box` + `-webkit-line-clamp` does not carry over. Options, in order:

1. Single-line ellipsis per line (3.6 trio) when the design tolerates it.
2. Fixed-height clipping: compute a fixed `max-height` equal to line count times line height (e.g. `line-height: 40rpx`, 2 lines → `max-height: 80rpx`) plus `overflow: hidden` — truncates without an ellipsis character.
3. Data-layer truncation: cut the string in JS and append `…`.

Generic Lynx docs document a `text-maxline` attribute on the `text` element for multi-line truncation (`<text text-maxline="2">`). Whether the miniapp `text` component passes it through is unverified — use it only after confirming on a target device and record the evidence; otherwise stick to the options above.

### 4.12 Fixed bottom bar + safe area

```css
.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding-bottom: env(safe-area-inset-bottom);
  background-color: #fff;
}
/* Reserve space at the end of the scroll content */
.page-content { padding-bottom: 120rpx; }
```

Structure: keep the fixed bar a **sibling** of the root `scroll-view` (both children of the page root), not a child of it — inside `scroll-view` the fixed reference frame can shift to the scroll context (§3.4). For horizontal safe areas (landscape/notch), add `padding-left: env(safe-area-inset-left); padding-right: env(safe-area-inset-right);`.

### 4.13 Theme switching (dark mode) → root class + CSS variables

Webview theming built on `@media (prefers-color-scheme: dark)` never fires in Lynx (§3.10), and `tt.matchMedia` is also unsupported. Drive themes with CSS variables scoped by a root class toggled from data:

```html
<view class="app-root {{theme === 'dark' ? 'theme-dark' : ''}}">
  <view class="card"><text class="card-text">{{title}}</text></view>
</view>
```

```css
.app-root {
  --color-bg: #ffffff;
  --color-text: #333333;
}
.app-root.theme-dark {
  --color-bg: #121212;
  --color-text: #e0e0e0;
}
.card { background-color: var(--color-bg, #ffffff); }
.card-text { color: var(--color-text, #333333); }
```

Provide `var()` fallbacks so components stay readable if a token fails to resolve.

Resolve the initial theme in JS from the project's theme source (system info API or project config) and `setData` it; never gate theme styles on `@media` or media-query observers.

## Legacy Lynx Layout in Existing Code

> **Evidence drill-down:** Linear/Relative property semantics and the Linear→Flex mapping table — `css_support/layout.md`.

Existing Lynx miniapp pages may already use Lynx-specific layout. Policy: this skill's CSS output stays on Web-baseline layout primitives and never contains Linear/Relative (CSS Hard Rule 1); legacy occurrences are recognized as input and rewritten.

- `display: linear` + `linear-*` properties: flag as Lynx-specific non-Web layout per the output policy and rewrite to flex using the mapping table in `css_support/layout.md` (`linear-weight: N` → `flex: N 1 0`, `linear-orientation: horizontal` → `flex-direction: row`, gravity values → justify/align). Horizontal `scroll-view` tracks rewrite to the 4.2 flex-row pattern. When the user explicitly limits the review scope away from layout, report the occurrence instead of silently rewriting.
- `display: relative` + `relative-*` properties: same policy — recognize via `css_support/layout.md`, rewrite to flex rows/columns or `position: absolute` anchoring.
- Never introduce Linear/Relative in newly generated TTSS (generation-constraints.md#layout-output, no exceptions).

## Review Checklist

- [ ] Layout containers declare `display: flex` with explicit direction/justify/align; nothing relies on block flow or Lynx linear defaults.
- [ ] No `display: linear`, `linear-*`, `display: relative`, or `relative-*` in the output; legacy occurrences are flagged and rewritten to flex.
- [ ] Generated flex children declare an explicit shrink policy; non-compressible content has `flex-shrink: 0` or a min size (missing shrink intent in reviewed code is a ⚠️ risky finding, not unsupported).
- [ ] No `display: inline/inline-block/table*/list-item/contents`; no `float`/`clear`; no explicit `position: static`. `display: block` may be preserved, with its BFC/auto-width/margin-collapse assumptions audited (§3.1).
- [ ] A hidden parent containing `text` pairs `display: none` with `overflow: hidden` in the same hidden-state selector; the workaround is not placed on the text child or a global visible-state container.
- [ ] No margin-collapse reliance; parent+child margins audited; `gap` preferred.
- [ ] No negative padding.
- [ ] `box-sizing` set explicitly on migrated code.
- [ ] Page scrolling uses root `scroll-view` with `height: 100%`; no `overflow`-based scrolling; sticky only inside `scroll-view`.
- [ ] `z-index` paired with `position`; scroll-container parents get `z-index: 0` when children are layered.
- [ ] A visible-but-untappable target is diagnosed through runtime hit testing and controlled experiments; `fixed`, scroll nesting, and stacking structure remain candidate causes until the failing environment supplies causal evidence.
- [ ] `rpx` values preserved un-converted; no physical units, `ch`/`ex`; no `min()`/`max()`/`clamp()`; `calc()` only on allowlisted length properties.
- [ ] No `@media`; responsive via `rpx`/`vw` or JS classes.
- [ ] No structural/state pseudo-classes or pseudo-elements; index/state classes bound in TTML.
- [ ] Text wrap/ellipsis handled with the supported `white-space`/`text-overflow` subset; no `-webkit-line-clamp`; no `word-break`/`text-transform`.
- [ ] No SVG via CSS or `image`; `svg` component used with explicit width/height; images have explicit size or `aspect-ratio`.
- [ ] `background` shorthands expanded; no `background-attachment`; no `none` placeholder layers.
- [ ] No `pointer-events`/`cursor`/`resize`/`scroll-behavior`/`scroll-snap-*`/`overscroll-behavior`.
- [ ] No table/list/counter/generated-content properties.
- [ ] Android font constraint respected (no woff/woff2 dependence).
- [ ] Animations prefer transform/opacity; `steps()` always has a direction; timing-critical curves use explicit `cubic-bezier()`.
- [ ] For findings where a visual check can pass while behavior or platform support is still wrong (sticky layering, fonts, animation pacing), suggest explicit `test_steps` or device verification instead of a visual-only conclusion.

## Debug Order

1. Encode warnings first: any "Unsupported property ... removed" devtool warning identifies stripped declarations.
2. Check block-flow assumptions: missing `display: flex`, children not filling width, empty `view`s collapsing to 0.
3. Check the size chain: percentage heights, nested containers, `scroll-view` height.
4. Check flex shrink: missing shrink policy, content compressed below its minimum, different-width + different-shrink patterns.
5. Check margins for missing collapse compensation.
6. Check selectors against the parse-but-never-match list (`css_support/selectors.md`).
7. Check grid shorthands (`grid-column`/`grid-row`/`grid-area`/`span` forms).
8. Check webview-only writing: `@media`, `::before`/`::after`, `:nth-child()`, `-webkit-line-clamp`.
9. Check hidden text: if a `text` child remains visible after its parent is hidden, pair `display: none` and `overflow: hidden` on that same hidden parent selector.
10. Check text: `white-space: normal` where wrapping is expected; ellipsis trio complete; width resolvable.
11. Check images/SVG: explicit sizes; no SVG through CSS/`image`.
12. Check `z-index`: positioned, and scroll-follow behavior in `scroll-view` (parent `z-index: 0`). If the symptom is failed tapping rather than visual or scroll divergence, continue through `interaction_failure_diagnosis.md`; do not promote this static check to a confirmed root cause.
13. Check units and functions: `rpx` intact, no unsupported units, `calc()` within allowlist, `steps()` direction.
14. Still diverging: confirm on-device (render mode, platform), then consult `css_support/` and report gaps to a maintainer.

## Evidence Drill-down

One file per evidence domain. Migration patterns ("how to rewrite") are **not** evidence — they live in §4 of this document; the evidence layer holds support facts only.

- `css_support/properties.md` — base CSS capabilities: property/value/unit allowlist, calc() allowlist, timing functions, at-rules.
- `css_support/selectors.md` — selectors: full matrix, parse-but-never-match enumeration.
- `css_support/layout.md` — layout semantics: flex defaults/shrink algorithm, grid details, Linear/Relative recognition, stacking-context scroll issues.


---

## 文件: douyin-interest-card-generate/references/microapp/microapp-lynx/upstream/references/component_diff.md

# Lynx Miniapp Component Diff

Use this reference when TTML components, component attributes, component events, or component behavior affect the task. It records Lynx miniapp component differences from webview-rendered Douyin miniapp behavior. Components and attributes not mentioned here are preserved by default (compatibility-model.md). Status markers ✅/🔁/⚠️/🚫 are defined in `compatibility-model.md`.

## Contents

- [Support Matrix](#support-matrix)
- [Lynx-Added Components](#lynx-added-components)
- [Component Placement and Internal Content](#component-placement-and-internal-content)
- [Review Rules](#review-rules)

## Support Matrix

Component event `target` and `currentTarget` objects do not expose `offsetLeft` or `offsetTop`. When migration logic needs element geometry, query the explicit node with `NodesRef.boundingClientRect` instead of reading offset fields from the event object.

### Basic content

| Component | Status | Differences |
| --- | --- | --- |
| `text` | 🔁 | Unsupported attribute: `space`. `decode` setting is ineffective — HTML entities are always decoded. Behavior: `text` is block-level by default, so sibling `text`s stack vertically; wrap them in a parent `text` to get inline flow. |
| `rich-text` | ⚠️ | `class` attribute unsupported. Rendered through web-view: avoid many instances on one page (high memory). |
| `progress` | ✅ | — |
| `icon` | ✅ | — |

For fixed-size `text` actions, follow [Component Placement and Internal Content](#component-placement-and-internal-content): let a layout container center the text node instead of relying on Flex to center the glyphs inside the text node.

```html
<!-- text is block-level by default: nest child text in a parent text for inline flow -->
<text class="price">
  <text class="currency">¥</text>
  <text class="amount">{{amount}}</text>
</text>

<!-- rich-text: keep it for rich content, but move class styling to a wrapper view -->
<view class="article">
  <rich-text nodes="{{nodes}}" />
</view>
```

### View containers

| Component | Status | Differences |
| --- | --- | --- |
| `view` | ✅ | Raw text inside `view` does not need a `text` wrapper (generation-constraints.md#text-wrapping). |
| `mask` | ✅ | — |
| `scroll-view` | 🔁 | Unsupported attributes: `enhanced`, `refresher-threshold`. Behavior: `bounces` works directly (no enhanced mode needed); class-selector based node selection unsupported. Page-level scrolling: root `scroll-view` with `height: 100%` (generation-constraints.md#page-scrolling). Horizontal scrolling: wrap all content in one direct child `view` track laid out as a Flex row with an explicit total width — see `css_diff.md` §4.2; avoid extra wrappers between `scroll-view` and the track. High-performance list mode is available through `type="list"` plus direct `list-item` children; see [High-Performance List Mode](#high-performance-list-mode). |
| `swiper` / `swiper-item` | 🔁 | Unsupported attributes: `display-multiple-items`, `easing-function`. `indicator-color`/`indicator-active-color` only accept `rgb()`/`rgba()` formats. |
| `movable-area` / `movable-view` | 🚫 | Report unsupported draggable behavior; propose gesture/JS alternatives only if requirements allow. |

### Forms

| Component | Status | Differences |
| --- | --- | --- |
| `form` | 🔁 | Unsupported attributes: `conversion-target`, `clue-component-id`. For `bindsubmit`/`bindreset` geometry, apply the component event rule above. |
| `button` | 🔁 | Lynx-added attribute: `hide-border` (hides the native border — never `button::after { border: none; }`, see `css_diff.md` §4.8). `hover-stay-time` is unsupported. Preserve supported `hover-start-time` and `hover-stop-propagation` behavior; do not rely on a post-touch hover duration. |
| `checkbox-group` / `checkbox` | 🔁 | Multi-level `checkbox-group` nesting is unsupported. Multiline checkbox layouts can render incorrectly; flatten groups and verify multiline form rows. |
| `radio-group` / `radio` | ✅ | — |
| `slider` | ✅ | — |
| `switch` | ✅ | — |
| `input` | 🔁 | Unsupported attributes: `placeholder-class`. Style placeholders with `::placeholder` instead. `type="number"` does not display masked `**` content. |
| `textarea` | 🔁 | Unsupported attributes: `auto-height`, `disable-default-padding`, `show-confirm-bar`, `placeholder-class`. Unsupported event: `bindlinechange`; `bindkeyboardheightchange.detail.duration` is unavailable. Set explicit height instead of `auto-height`. For both `input` and `textarea`, keyboard dismissal differs from WebView because Lynx defaults to page-tap dismissal, not scroll dismissal. |
| `label` | 🔁 | Raw text inside `label` does not need a `text` wrapper. `bindtap` events lack `touches`, `changedTouches`, and `detail`; do not read those fields from label taps. |
| `picker` | 🔁 | `mode="region"` unsupported. iOS native picker panel styling may differ from WebView and needs visual verification when exact parity matters. |
| `picker-view` | 🔁 | Unsupported attribute: `immediate-change`. No inline `view`/`text` children — data-driven rendering only. |
| `picker-view-column` | ✅ | — |

### Navigation

| Component | Status | Differences |
| --- | --- | --- |
| `navigator` | 🚫 | Use JS navigation APIs or project navigation patterns. |

### Media

| Component | Status | Differences |
| --- | --- | --- |
| `image` | 🔁 | Unsupported attribute: `lazy-load`. `mode` only supports `scaleToFill`, `aspectFit`, `aspectFill`, `center`. `webp` attribute is ineffective — WebP always parses. Does not render `.svg`; use the Lynx-added `svg` component. Give images explicit size or `aspect-ratio`. |
| `video` | 🔁 | Below SDK `4.28.0` (Douyin client `40.2.0`): Unsupported attributes: `loop`, `controls`, `vslide-gesture`, `vslide-gesture-in-fullscreen`, `enable-progress-gesture`, `enable-play-gesture`, `enable-play-in-background`, `show-mute-btn`, `show-playback-rate-btn`, `show-screen-lock-button`, `show-casting-button`, `show-progress`, `show-bottom-progress`, `playback-rate-list`, `direction`, `signature`, `definition`, `poster-size`, `duration-limit`, `encrypted-token`, `enable-dark-water-mark`. Unsupported events: `bindwaiting`, `bindloadedmetadata`, `bindcontroltap`, `bindenterbackground`, `bindclosebackground`, `bindleavebackground`, `bindcontrolstoggle`, `bindplaybackratelistchange`. |
| `video` | ⚠️ | Unsupported attributes: `enable-play-in-background`, `pre-render-mode`, `pre-render-size`, `show-casting-button`, `definition.adaptiveBitrate`, `definition.format`, `definition.list.fileSize`. Unsupported events: `bindprerender`. Dynamic nested definition values require manual review. |
| `live-preview` | 🚫 | Report unsupported live preview. |
| `camera` | 🚫 | Report unsupported camera. |

### Canvas

| Component | Status | Differences |
| --- | --- | --- |
| `canvas` | 🔁 | Requires a page.json switch (below). Unsupported: `canvas-id` (Canvas V1). |

```json
{
  "renderOptions": {
    "lynx": {
      "enableCanvas": true
    }
  }
}
```

### Map and open capabilities

| Component / capability | Status | Differences |
| --- | --- | --- |
| `map` | ✅ | Simulator unsupported — verify on a real device. |
| `web-view` | ✅ | Embeds an H5 URL inside the miniapp page. The host page keeps its configured renderer; a Lynx page can contain this component. Simulator unsupported — verify the embedded page on a real device. |
| `open-data` | 🚫 | Report unsupported platform data display. |
| `aweme-data` | 🚫 | Report unsupported Douyin data component. |
| `button` open capabilities: share, acquire phone number, IM customer service, platform customer service, navigate to video page, open Aweme user profile, open webcast room, private-message authorization, privacy agreement, add to desktop | ✅ | Still check the base `button` attribute diffs above. |

## Lynx-Added Components

### `svg`

Renders `.svg` files (`image` cannot). Set explicit `width`/`height` through `style`; use `src` or `content`, not both. Never load SVG through CSS (`css_diff.md` CSS Hard Rule 8).

### High-Performance List Mode

Use this when the page needs long-list virtualization. It is a Lynx miniapp extension on `scroll-view`, not a replacement for ordinary page scroll.

- Enable it with `<scroll-view type="list">`; `list` is the only effective `type` value for this mode, and other values currently do not enable list rendering. The first-level children must be `list-item` nodes. If there is only one direct child, virtualization benefits can disappear.
- `list-item` must be explicitly enabled in `app.json` before use:

```json
{
  "enableComponents": ["list-item"]
}
```

- A same-name custom `list-item` component takes priority by default. If the developer explicitly enables built-in priority, the built-in component wins; confirm that setting before changing an existing custom component.
- `scroll-view` owns the list container controls:
  - `sticky` is optional and defaults to `false`; enable it when child list items need sticky behavior.
  - `sticky-offset` is optional and defaults to `0`; it is a number in px from the list viewport top or bottom for sticky positioning.
  - `scroll-into-view` in list mode is pending publication; use it only after target-baseline support is confirmed. In list mode it targets a direct first-level `list-item` by unique stable id and does not target descendants inside a cell.
  - `scroll-into-view-offset` is pending publication; use it only after target-baseline support is confirmed. It defaults to `0` and only takes effect together with list-mode `scroll-into-view`; it reserves a px distance between the target list item and the list viewport start.
  - `cache-extent` and `scroll-anchoring` remain `scroll-view` concerns.
- `list-item` owns the item-level controls:
  - `item-key` is optional but should be set to a unique, stable data identity when available; if omitted, the child `nodeId` is used.
  - `full-span` marks a list child as occupying the full row or column; use it for headers, footers, loading rows, or sticky rows that must not share a lane.
  - `sticky-top` and `sticky-bottom` are declared on first-level `list-item` nodes to pin that item to the top or bottom. List mode supports only first-level sticky items, not sticky grandchildren.
  - `estimated-main-axis-size-px` is pending publication; use it only when the target baseline confirms support. It accepts finite values greater than `0`, supports dynamic updates, uses px, and improves off-screen size estimation for long-distance positioning.
- On lower or unknown target baselines, do not generate or rely on the three pending-publication attributes above. A documentation example is not proof that its pending attributes have shipped.
- Dynamic or lazy content inside a list item reduces the optimization benefit. Render the item with its content, provide an explicit item height, or use `estimated-main-axis-size-px` after confirming target support.
- Unsupported or risky list-mode patterns: arbitrary multi-level nested scrolling, arbitrary dynamic waterfall layouts, reuse across different `itemType` shapes, long-distance jumps without a height estimate, `position: fixed` inside list items, and z-indexed grandchildren without a `z-index` on the owning `list-item`.

## Component Placement and Internal Content

For `text`, distinguish positioning the whole text node from aligning its glyphs inside a fixed-size box. A parent `view` can use Flex to center a `text` child. For a fixed-size text action, prefer that structure rather than relying on `display: flex`, `align-items`, and `justify-content` on the `text` itself to center its glyphs. See [Flex centering of text actions](css_diff.md#flex-centering-of-text-actions) for one example.

Apply this distinction by component behavior, not by a blanket “non-container” category:

| Component | What is being arranged | Generation guidance |
| --- | --- | --- |
| `text` | Text content is typeset inside a text node | Let a parent `view` arrange the whole node; use supported text styles for its text content. |
| `input` / `textarea` | Editable text, placeholder, and caret belong to the editing control | Use supported control attributes and text styles internally; parent Flex arranges the whole control. Do not infer the same centering defect as `text` without target evidence. |
| `image` | The image is drawn within the image node's bounds | Use a supported `mode` for image fitting/alignment; parent Flex arranges the whole image node. |
| `rich-text` | Rich content has its own internal rendering structure | Separate outer placement from internal content formatting; outer Flex does not lay out the rich-text paragraphs. |
| `button` | A control with its own content structure and default styling | Preserve button behavior, form semantics, and open capabilities; do not replace it solely because of the `text` guidance. |
| `view` / `label` | Child nodes participate in container layout | Use their supported layout behavior; do not introduce wrappers merely based on a component's name. |

The text-action pattern is a generation recommendation, not a blanket unsupported-Flex rule. Do not ban Flex on every non-container component, and do not require every raw text node inside `view` or `label` to gain a `text` wrapper. A device-specific failure still needs a controlled before/after check before claiming its runtime cause is verified.

## Review Rules

- Treat 🚫 components as blocking: replace with supported UI or report that direct migration is impossible; never silently keep them.
- For 🔁 components, flag only the listed attributes/events/behaviors; preserve everything else as webview behavior.
- Text-wrapper reports: raw miniapp text inside `view`/`label` is not an issue by itself (generation-constraints.md#text-wrapping).
- Simulator-only validation is insufficient for `map` and `web-view`; recommend real-device verification in migration reports.

## Video version evidence

The [public component document](https://bytedance.larkoffice.com/docx/EZDfd3EpnoqultxJi9JcXgvSnZf), revision 1249, checked 2026-11-03, states SDK 4.28.0 (Douyin 40.2.0) aligns video with WebView. Its owner-confirmed comments retain the exceptions in the second video row above. Apply both rows: raising the SDK gate does not enable those exceptions. Verify the exact properties/events used on the target client.


---

## 文件: douyin-interest-card-generate/references/microapp/microapp-lynx/upstream/references/generation-constraints.md

# Shared Generation Constraints

Read these constraints when generating or adapting a Lynx-rendered Douyin miniapp page. Consumer workflows own design intake, build commands, execution tools, and delivery policy.

## Page scrolling

The root page scroll container must be `scroll-view` with `height: 100%`. Do not assume document-level scrolling. Horizontal tracks use one direct Flex-row child with explicit track width; see `css_diff.md`.

## Text wrapping

Raw miniapp text inside `view` or `label` does not require a `text` wrapper for Lynx compatibility. Do not report it as a compatibility defect by itself.

## Layout output

Generate Flexbox or Grid. Do not generate `display: linear`, `linear-*`, `display: relative`, or `relative-*`. Recognize these values in legacy input and map touched layout to the Web-baseline primitives using `css_support/layout.md` and `css_diff.md`.

### Absolute positioning and content sizing

When adding an element with `position: absolute` or changing its content, offsets or containing block, check how much space remains for text, icons and controls. Preserve layouts that already fit, including those sized by opposing insets.

If space is insufficient, keep the reference point fixed. Give the painted box enough width for bounded content, or move variable content into a larger shared container. Do not rely on `white-space: nowrap` or `flex-shrink: 0` to size the box. See [Lynx sizing behavior](css_support/layout.md#absolute-positioning-and-content-sizing).

#### Bounded content

For a short status or count, size the box that paints the border. Its border-box width must cover the widest supported content, gaps, horizontal padding and both borders. The example reserves 58rpx for text and 34rpx for one line inside a 96rpx by 52rpx border box. Account for vertical padding and borders as well as the actual font and values.

```html
<view class="indicator">
  <view class="status"><text class="status-text">{{status}}</text></view>
</view>
```

```css
.indicator { position: relative; width: 28rpx; height: 28rpx; }
.status { position: absolute; top: -12rpx; left: 34rpx; box-sizing: border-box;
  width: 96rpx; height: 52rpx; padding: 6rpx 16rpx; border: 3rpx solid #d63031; }
.status-text { font-size: 26rpx; line-height: 34rpx; white-space: nowrap; }
```

If the right side lacks space, a left-facing box uses `left = -(gap + outer width)` relative to the indicator. Check ancestor clipping. If neither side fits, move the content above or below the reference point.

#### Variable content

Use a sized common parent for the reference point and panel. For a panel centered below a point at local coordinate `x`, use the same units for the usable width `W`, preferred outer width `P` and offsets. Once the container has positive width, set `w = min(P, W)` and `left = clamp(x - w / 2, 0, W - w)`. Recompute when the point or container changes.

```html
<view class="track">
  <view class="cursor" style="left: {{cursorLeft}}px"></view>
  <view class="details" style="left: {{left}}px; width: {{w}}px">
    <text class="details-text">{{description}}</text>
  </view>
</view>
```

```css
.track { position: relative; width: 100%; height: 100%; }
.cursor { position: absolute; top: 0; width: 12px; height: 12px; background-color: #2563eb; }
.details { position: absolute; top: 16px; box-sizing: border-box; padding: 8px; }
.details-text { white-space: normal; }
```

Here the track fills a parent with definite dimensions and `cursorLeft` is `x - 6px` for a 12px cursor. Reserve room for wrapped lines. If height must grow with the content, place the panel in a normal-flow row.

#### Verification

Check the shortest and longest content at both edges and in the middle. Verify the full text and icons fit inside the painted box, the box stays in the usable area and the reference point does not move. Record the renderer used. A WebView preview alone cannot confirm the Lynx result.

## Business contracts

Preserve existing field names, event contracts, dataset keys, and state transitions. A rendering adaptation is not authority to change business behavior or data sources. Never retain unsupported constructs silently: implement a semantics-preserving alternative or report the limitation to the consumer workflow.

Preserve the target's content roles as well as its layout. A requested product image remains an `image` with the project image source or a declared source binding; a colored `view` or text label cannot replace it without authorization. When an asset is missing, keep the image slot and report the missing asset without claiming visual verification.

## Version-dependent capabilities

Distinguish unavailable capabilities from those supported since a documented SDK version. Preserve an equivalent supported implementation where possible; when it cannot preserve the requirement, use the documented newer capability and follow the consuming project's policy for optional app-level activation settings described in `framework_diff.md`. Check component-level exceptions in `component_diff.md`; a version increase cannot enable a currently unsupported property. Consumer policy owns low-version coverage and product gates.

## Evidence and execution

Use `verification-evidence.md` for evidence boundaries and `interaction_failure_diagnosis.md` for causal diagnosis. The consuming workflow selects its executor, design input, fallback policy, and approval boundary. This resource does not require a particular IDE, browser, device tool, or preview command.


---

