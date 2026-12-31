# 经典猜数字游戏

- 维护已上架的微信原生竖屏单机益智小游戏。保留 AppID、`compileType: game`、`minigame/`、Canvas、微信 API、离线能力和已有有效功能。更改前检查分享、广告、上线配置和旧存档。禁止 WebView 包装、无关功能、服务、框架和依赖。
- 以 `prototype/经典猜数字游戏-交互原型-V11.1.html` 为长期交互和视觉基准。保留左侧原始 Logo（包内 PNG 与 `output/logo/numberguess.png` 字节一致），右侧上下两行“经典猜数字游戏”“四位数字 · 逻辑推理”。玩家界面禁止出现 NumberGuess。
- 根据实际窗口、状态栏、胶囊、导航和安全区分配高度。手机游戏全程单屏，无滚动、遮挡、裁切或按钮溢出。辅助和历史等高，提示固定高度，角标各在键内。每次改 UI 都回归品牌、单屏、键盘位置、常驻笔记、全部候选行和既有功能，防止局部修改造成回退。
- 四位互异，首位可为 0。A 同位，B 异位，4A 优先于次数耗尽。简单 12、经典 8（默认）、困难 6。已有进度、输入或笔记时，重开或换难度须确认。放弃不计，结束仅结算一次。
- 辅助可开关且持久化，只据公开 A/B 历史筛选 5040 种组合。总体和四个位置各自按频次稳定降序，确定优先、排除最后，每行十个数字。仅线索变化时重算。键盘固定 12345 / 67890，已排除数字仍可输入。
- 笔记固定 0–9，独立循环可能、排除、取消，与自动标记并存。关辅助后保留笔记和输入。当前数字重复、第四位完成时与历史重复均即时提示，提交再校验，无效输入不扣次数。历史每页四条，提交定位末页。
- 兼容 `numberGuess.v1` 旧数据，保留分难度本机战绩，恢复对局、输入、笔记和视图。清战绩须确认且不改对局。
- 跑 `npm test`，实测胜负、连续触摸、切换、分页、确认和恢复。实际运行原型与正式游戏，检查 320×480 至 430×932 的截图和触控。分开记录浏览器、微信模拟器、真机的 PASS / FAIL / UNKNOWN，禁止虚构结果。
- 先查 Git 状态，保护用户已有改动。按功能自动提交，提交前检查暂存内容及两种 diff --check，提交后复查状态和提交内容。仅按授权推送。禁止提交缓存、临时文件、无用截图、私有配置和凭证。未经授权禁止提审或发布。

## 双平台维护

- 国内微信小游戏与海外 HTML5 长期共存。海外首选 Poki，Digit Sift 的品牌和素材独立管理，任何海外要求都不得破坏国内版本。
- 以 `minigame/utils/` 的 game、inference、controller、restore 为唯一共享核心，禁止直接依赖平台 API。微信和浏览器分别处理 UI、存储、生命周期及商业化。改算法须验证两端一致，勿手改生成物。
- Web 默认英语，保留简体中文。手机单屏，桌面使用独立双栏，覆盖 16:9、640×360、小手机、平板、动态窗口与 iframe，支持触控、鼠标和键盘。切换语言、尺寸和辅助时保留笔记及输入。存储不可用时允许内存对局。
- 微信禁用 Web SDK，独立试玩不依赖 Poki。仅 Poki 构建接入官方 SDK，依最新文档检查加载、首次操作、暂停、结束与恢复，广告期间禁用输入和事件。禁止第三方广告及未批准的外部请求，支持无痕与嵌入。
- 改动后按影响范围运行核心与一致性测试、微信开发者工具、真实浏览器多尺寸截图与触控。部署后实玩公网地址。发布前用官方 Inspector 复核事件、广告、移动控件与包内容，区分模拟、真机和平台验收。用户未授权不得申请、签约、发布或分发到其他平台。
- 保持轻量静态部署，无需后台或框架。允许提交已选的三张正式申请截图及脱敏资料，排除构建产物、私有部署细节与其他临时文件。

## 微信小游戏运营

- 优先验证陌生玩家新增、回访和自愿分享，先做低人工、零预算的自然获客实验。未经授权不付费、不申请、不发布、不修改线上配置。
- 用现有 ego-browser 核对游戏名称和 AppID，只读查看后台及官方导出。按完整统计日增量更新 `docs/operations/`，回补到期留存，记录口径与修订。只存脱敏汇总，区分注册来源和访问入口、人数和人日、实测和推算，缺失不填零。
- 复用已有证据，记录实验时间、投入、版本、停止条件和复盘。跟踪问题至解决或明确停止，用后续同口径数据验证效果。仅在政策、版本、数据有变化或证据冲突时复查，避免过度开发和重复测试。

<!-- CODEGRAPH_START -->
## CodeGraph

This project has a CodeGraph MCP server (`codegraph_*` tools) configured. CodeGraph is a tree-sitter-parsed knowledge graph of every symbol, edge, and file. Reads are sub-millisecond and return structural information grep cannot.

### When to prefer codegraph over native search

Use codegraph for **structural** questions — what calls what, what would break, where is X defined, what is X's signature. Use native grep/read only for **literal text** queries (string contents, comments, log messages) or after you already have a specific file open.

| Question | Tool |
|---|---|
| "Where is X defined?" / "Find symbol named X" | `codegraph_search` |
| "What calls function Y?" | `codegraph_callers` |
| "What does Y call?" | `codegraph_callees` |
| "What would break if I changed Z?" | `codegraph_impact` |
| "Show me Y's signature / source / docstring" | `codegraph_node` |
| "Give me focused context for a task/area" | `codegraph_context` |
| "See several related symbols' source at once" | `codegraph_explore` |
| "What files exist under path/" | `codegraph_files` |
| "Is the index healthy?" | `codegraph_status` |

### Rules of thumb

- **Answer directly — don't delegate exploration.** For "how does X work" / architecture / trace questions, answer with 2-3 codegraph calls: `codegraph_context` first, then ONE `codegraph_explore` for the source of the symbols it surfaces. Codegraph IS the pre-built index, so spawning a separate file-reading sub-task/agent — or running a grep + read loop — repeats work codegraph already did and costs more for the same answer.
- **Trust codegraph results.** They come from a full AST parse. Do NOT re-verify them with grep — that's slower, less accurate, and wastes context.
- **Don't grep first** when looking up a symbol by name. `codegraph_search` is faster and returns kind + location + signature in one call.
- **Don't chain `codegraph_search` + `codegraph_node`** when you just want context — `codegraph_context` is one call.
- **Don't loop `codegraph_node` over many symbols** — one `codegraph_explore` call returns several symbols' source grouped in a single capped call, while each separate node/Read call re-reads the whole context and costs far more.
- **Index lag**: the file watcher debounces ~500ms behind writes; don't re-query immediately after editing a file in the same turn.

### If `.codegraph/` doesn't exist

The MCP server returns "not initialized." Ask the user: *"I notice this project doesn't have CodeGraph initialized. Want me to run `codegraph init -i` to build the index?"*
<!-- CODEGRAPH_END -->

## ego-browser execution

When using ego-browser:

- Use the absolute executable path:
  /Users/lmj/.local/bin/ego-browser
- Execute JavaScript with `nodejs -e`.
- Never use heredoc or herestring for ego-browser.
- Do not wrap ego-browser commands with bash -lc or zsh -lc.
- Avoid requesting require_escalated when an existing
  ExecPolicy allow rule already authorizes the command.
- Keep the existing Codex sandbox configuration.
