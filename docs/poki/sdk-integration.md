# Poki SDK 和技术检查

2026-12-28 核对 [HTML5 SDK](https://developers.poki.com/guide/sdk-html5)、[技术要求](https://developers.poki.com/guide/requirements-quality)、[外部资源政策](https://developers.poki.com/guide/external-resources-policy) 和 [Inspector 指南](https://developers.poki.com/guide/inspector)。

## 构建边界

`npm run build:poki` 在 index.html 的 head 中单独加载 poki.js。它请求官方 https://game-cdn.poki.com/scripts/v2/poki-sdk.js 。微信和独立试玩版都不加载它。没有其他请求源、外链、埋点、账号、应用内购买、广告系统、音频、工作室启动页或广告拦截提示。图标随包提供，字体取自系统。

- 先启动 SDK 加载和 init()。待游戏代码、图标和初始化处理完成后渲染并解除输入锁，报告 gameLoadingFinished()。脚本或初始化失败以及 6 秒未就绪时仍可玩，失败时不伪造事件。
- 首次输入或操作笔记等有效游戏交互后 gameplayStart()。打开菜单、暂停、页面隐藏、离开页面、结束时 gameplayStop()。返回可操作的进行中对局才恢复。状态去重，初次进入无自动开局。
- Esc 暂停。主动从暂停继续或结束后点 Play again 时才提供 commercialBreak() 机会。平台决定是否投放。没有定时请求、激励解锁或局中打断。期间主面板和弹窗均 inert，禁止键盘与动画，屏蔽 SDK 事件。无填充或拒绝仍继续。若 SDK 长时间不返回，120 秒后解除输入锁并停用本会话 SDK，防止继续向未结束的中断发送事件。
- movePill(0, 0) 配合触屏顶部两侧留位。官方宽度分界为 1211px，控件分别为 46×62 和 92×64。实际移动端还需通过 Inspector 二维码核对。适配 16:9、竖屏、动态高度与 safe-area。键盘滚动和滚轮不应传给宿主页。
- 浏览器只保存对局、辅助、笔记、视图、语言和战绩，读写异常降级到内存。无个人资料采集。若将来申请外部服务，应先确认允许范围与隐私政策 UI、托管 URL 要求。

## 复测

1. 用 `npm run package` 生成包，在空目录解压 game-poki.zip。用临时本地 HTTP 服务打开该目录，或在 [Inspector](https://inspector.poki.dev/) 直接选择游戏目录。生产上传前检查最新官方指引。
2. 在 Event Log 检查初始化、加载完成、首次输入、打开及关闭规则、结束、再来一局。分别开关 Force show ads，检查中断期间不能输入，结束后只能恢复一次。观察 Warnings、请求来源和缩放测试。
3. 切到 Mobile 扫码，在真机核对触控、Pill、地址栏变化及旋转。开发者后台再核对上传版本、统计与 QA，勿手动覆盖不通过项。

本轮在真实 Inspector 嵌入本机解压目录，SDK initialized、Game loading finished、Gameplay start → stop → start → stop → Commercial break → Gameplay start 可见。曾在高速操作时观察到第二次 start 的异步消息落在 stop 之后。现已串行调度，重新测试解压包，在同一秒内快速操作时 Inspector 与宿主 postMessage 均收到 start → stop → start → stop → commercialBreak → start，Warnings 显示 No issues detected (yet)。强制测试广告时实际观察到棋盘锁定和后续恢复，未强制时可直接继续。Inspector 外壳的 Cloudflare Insights 请求失败，游戏自身无该依赖。本地 SDK 替身只存在 tests/web.test.js，覆盖去重、无广告、脚本失败和异常。未验证生产广告、后台收入、真实移动端或平台审核。
