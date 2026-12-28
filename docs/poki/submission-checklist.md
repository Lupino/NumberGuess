# Poki 申请与后续上传

核查日期为 2026-12-28。[开发者首页](https://developers.poki.com/) · [官方申请表](https://developers.poki.com/guide/share) · [选品标准](https://developers.poki.com/guide/what-we-look-for) · [内容与安全](https://developers.poki.com/guide/content-player-safety)

## 申请人操作

1. 用新浏览器会话打开 https://guess.huabot.com/ ，确认当地网络可玩。若评审网络不可达，先恢复可达性或按表单要求提供实机玩法视频。
2. 对照 [中文](application-zh.md) 检查 [英文稿](application-en.md)，在官方表单填写姓名、联系邮箱、工作室、注册状态、所在地、团队规模和发行经历。申请阶段允许无需登录的可玩版本或玩法视频。用 Playable browser build 填公开链接。
3. 选择三张实际截图。当前要求为静态 PNG、JPEG 或 WebP，每张最多 5 MiB。依次使用 [桌面](screenshots/desktop.png)、[推理](screenshots/deduction.png)、[手机](screenshots/mobile.png)。前两张 1920×1080，第三张 430×932。勿将整包 ZIP 当截图上传。
4. 已发行选 Yes，在展开的必填项中说明微信小游戏、自有试玩与公开源码。本人阅读内容及品牌规则、核实权利并决定是否勾选和提交。Poki 采用筛选制，重视玩法、用户体验、玩家匹配和技术表现。

## 取得开发者权限之后

- 先读 [上传说明](https://developers.poki.com/guide/adding-your-game) 链接的开发者条款。打开 [Inspector](https://inspector.poki.dev/) 复测 [SDK 清单](sdk-integration.md)，尤其是 Mobile 真机和实际平台控件。
- 上传 `dist/submission/game-poki.zip`，根目录为 index.html。若当前后台文件选择器要求文件夹，先解压后选包含 index.html 的目录。官方公开指南要求 Web build，未规定所有入口只接受 ZIP。申请资料 ZIP 仅供申请人使用，独立站 ZIP 不含 SDK。
- 根据[测试流程](https://developers.poki.com/guide/how-testing-works)进行内容检查、Playtesting、Player fit、Web fit 及发布阶段验证。按官方说明先看 10 条试玩录像再进入玩家匹配测试。Player fit 需缩略图，Web fit 需正确 SDK。按[缩略图指南](https://developers.poki.com/guide/game-thumbnail)另备至少 628×628 的满版正方形静态缩略图，全球发行前还需动画缩略图。三张申请截图仅用于表单。
- 申请、平台 QA、上传、商业签约和正式发布分别确认。当前无开发者后台审核结论。

## 素材与商业授权

- 原仓库含历史 Java、JAR、微信源码及原 Logo，未发现明确覆盖所有代码和素材的许可证。公开可读无法证明商业授权。确认原代码贡献者权利和原 Logo 权属并保留证明。海外只复用玩法代码，本轮新绘 SVG 标记和 CSS 界面，无原微信图、外部字体文件、音乐、引擎或第三方素材。官方 SDK 按平台条款使用。保留原型、代码提交、AI 辅助开发和人工验收记录。
- 公开检索发现 [Crack the Code: Number Puzzle](https://apps.apple.com/us/app/id6773161105) 等近名，改用 Digit Sift。检查了 Poki 数字分类、[可访问的游戏站点地图](https://poki.com/zh/sitemaps/games.xml)、Bing 和 Apple Search。Poki 英文入口在本网络重定向到中文站，抽查未见同名，无法据此确认商标状态或全球唯一性。
- 仓库公开，核查时项目主页为空，Pages API 返回 404，未发现既有网页分发配置。旧网页原型仍在源码中。当前独立站公开且设 noindex，仍应向平台披露。
- [合作模式](https://developers.poki.com/guide/revenue-deal-types)包含 Web 独家与非独家。公开说明把浏览器、Discord 和 YouTube Playables 列入 Web 独家范围，Steam、移动应用商店和主机另列。默认五年仅为示意，未确认实际期限、分成及微信小游戏归类。先用英文稿末尾的问题取得书面答复。
