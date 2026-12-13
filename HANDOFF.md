# 《蘑菇大暴走》开发交接

更新于 2026-12-13。**V1.0「蘑菇传说」** 离线发行候选包已在本地完成，未公开发布。

## 新对话直接粘贴

在同一个项目目录打开新对话，发送下面这段话即可。

> 请先读项目根目录的 HANDOFF.md、ROADMAP.md 和 README.md，检查 Git 状态，再从 V1.0「蘑菇传说」接续。先确认本次任务是试玩反馈、修复还是发行准备。保留中文像素风、键盘优先、电脑离线单文件，以及冒险、试炼和沙盒隔离。更新游戏前先备份当前单文件，完成测试、打包及文档更新。没有明确授权时只做本地交付。

## 接手先看

- 工作区名称为 `00-肉鸽小游戏`。在本地 Windows PowerShell 中，从包含 `index.html`、`bundle.cjs` 和本文件的目录执行命令。若版本已经变化，以当前源码、用户最新要求和 Git 状态为准。
- [双击游玩的单文件](蘑菇大暴走.html) 已内嵌脚本、样式和两张场景图。[源码入口](index.html) 用于开发，改源码后运行 `node bundle.cjs` 再交付。直接修改生成文件会在下次打包时丢失。
- [README.md](README.md) 记录操作、玩法数值和存档说明。[ROADMAP.md](ROADMAP.md) 记录历版进度、验收和规划。[美术说明.md](美术说明.md) 记录场景来源。截图在 [screenshots](screenshots/)。
- 当前分支 `main`，远端为 [Rendwq/mushroom-rampage](https://github.com/Rendwq/mushroom-rampage)。交接时本地跟踪引用 `origin/main` 指向 `9e417c5`，对应 V0.3。V0.4～V1.0 都有本地提交，尚未推送。新对话应打开现有本地目录，单独从 GitHub 克隆可能缺少后续版本。这里记录的是本地引用，未联网核对远端。
- 用户习惯用中文交流，按路线图逐版直接开发。电脑端单人、优先键盘和大屏显示，Chrome 和 Edge 双击 HTML 断网可玩。保留原创角色、美术和地图，已有素材可复用。运行游戏无需服务器、安装依赖或登录。

## V1.0 已经能玩什么

| 模块 | 已有内容与入口 |
| --- | --- |
| 冒险指南 | F1 看动态演示，K 清爽画面，指南按 L 开关新手提示。战斗中显示下一阶段倒计时、危险落点和冲刺回充。 |
| 无尽试炼 | 主菜单 J，1～4 选择每日、一命、极速或首领连战，Enter 出发，R 继续。每日 Q / E 查往期。每题独立前五，首次通关点亮皇冠。 |
| 核心战斗 | 自动攻击，WASD / 方向键移动，空格冲刺。拾取经验升级三选一，1～3 选卡，R 刷新。有限模式约 4 分钟出现蛛后，10 分钟出现树王，击败树王获胜。 |
| 冒险 | 简单、普通、困难、噩梦、无尽五种模式。青苔森林、月辉晶窟、熔火遗城三张地图，包含商人、奇遇、宝匣和传送门。V 查看地图，E 互动。 |
| 战斗搭配 | 30 种基础升级内容、6 种进化、6 件遗物、6 件神器、4 组元素共鸣。模式页 N 切换可选菌丝网络。Tab 看属性，I 看装备，G 看魔物。 |
| 英雄 | 红帽、薄荷、星夜、蜜铃、磐岩五位英雄。H 选择或查看英雄，战斗中 Q 释放大招。B 免费试用，沙盒按 F2 控制。 |
| 永久天赋 | 主菜单 T 打开战斗、生存、财富三系，12 个节点共 24 级。点满 2,250 金币，R 洗点全额返还。模式页 T 可关闭，战斗中 T 只读查看。 |
| 收集册 | 主菜单或正式结算 C 打开。73 项收集，五档奖励共 880 金币，每档只领一次。选卡标记待收集，结算可查本局新增。 |

## 修改入口

| 想改的地方 | 先读这些文件 |
| --- | --- |
| 引导、清爽画面与战报 | [manual.js](manual.js) 管动态指南和战场提示，[render.js](render.js) 的 drawFooting 与 drawPodium 管危险描边和结算画面。显示偏好独立保存在 `mushrun.display.v1`。 |
| 主循环、按键、菜单与战斗界面 | [ui.js](ui.js) 的 `start`、`action`、`frame` 和键盘监听。关注 `screen` 与 `run.state` 的切换，以及 Esc、Tab 返回路径。 |
| 时间、怪潮、伤害、胜负 | [game.js](game.js) 的 `Run`、`step`、`director`、`die`、`hurtBy`、`events`。每秒 60 个固定步长。配置、选卡和模式在 [data.js](data.js)。 |
| 试炼与本地榜 | [trials.js](trials.js) 负责固定配置、首领波次、排名与首胜。[arena.js](arena.js) 负责页面、历史、覆盖和重赛。战斗及快照另见 Run 和 checkpoint.js。 |
| 模式入口、纪录、结算 | [panels.js](panels.js) 的 `modePanel`、`recordKey`、`finish`、`resultPanel`。模式按钮和 1～5 快捷键已对应现有难度。 |
| 存档与局外成长 | [checkpoint.js](checkpoint.js) 负责编解码和续玩。[growth.js](growth.js) 负责天赋、收集和领奖，[garden.js](garden.js) 负责对应界面。 |
| 地图与事件 | [expedition.js](expedition.js) 生成布局、商品与奇遇，[terrain.js](terrain.js) 绘制地形，[atlas.js](atlas.js) 处理地图与互动。 |
| 战斗子系统 | [monsters.js](monsters.js) 管首领和词缀，[heroes.js](heroes.js) 管英雄，[resonance.js](resonance.js) 管元素、神器和菌丝。 |
| 图鉴与调试 | [roster.js](roster.js)、[journal.js](journal.js)、[guide.js](guide.js)、[lab.js](lab.js) 分别对应英雄、装备、魔物和沙盒。 |
| 美术与打包 | [art.js](art.js) 绘制像素精灵，[render.js](render.js) 绘制场景与特效，[style.css](style.css) 使用 16∶9 容器布局。[bundle.cjs](bundle.cjs) 按入口顺序内嵌资源。 |

项目使用普通脚本共享全局作用域。新增脚本要检查 [index.html](index.html) 的加载顺序和全局重名。供无界面模拟使用的模块还要列入 [test.cjs](test.cjs) 的 `source`，避免加载时访问 DOM。新增外部资源时同步修改打包与离线检查。

## 存档和经济边界

1. `localStorage` 的 `mushrun.v1` 保存永久进度，包括金币、解锁、成就、纪录、天赋、收集和领奖。`mushrun.adventure.v1` 是唯一普通冒险槽。保留现有文件名、路径和浏览器。开发入口、备份文件和正式单文件可能使用不同存储空间。
2. V1.0 快照格式为 **8**，读取器接受 1～8，对应 V0.3～V1.0。旧档和试炼 kingScale 固定为 1，只有新开的困难和噩梦冒险提高树王生命。`decodeRun` 会按新 `Run` 的字段校验旧数据。若新增持久化字段，给旧版本补默认值并测试迁移。保留英雄序号和已有道具、模式、地图 ID。
3. 战斗每 300 个模拟步自动保存。`play`、`draft`、`relic`、`visit` 可续玩，暂停按 `play` 保存。V0.3～V0.7 对局按零永久天赋继续。新局保存 `run.growth` 快照，续玩不应重发星砂、刷新、能量或额外复活。先消耗不死之花，再消耗新芽。
4. 试炼槽为 `mushrun.trial.v1`，独立于冒险。榜单使用 `mushrun.ranks.v1.` 加规则 ID，每日题再加点和日期。每榜保留结算局数和前五，使用局次拦截重复结算。试炼与沙盒均跳过普通收集、金币、成就和纪录。不要将试炼结果传入普通结算路径。
5. 已有区域通关和首领成就可补记，旧版无法推断全部装备、魔物和具体通关英雄。不要用测试数据填充真实玩家档。浏览器测试用独立临时配置，迁移测试可将旧版生成的原始存档复制到隔离的新版本测试页。

## 后续维护与公开发行

1. **保持同题可复现。** 每日挑战使用本地日历日期，开局后锁定。地图使用 freshTrip 的种子，战斗用 Run.random()，特效继续用 Math.random()。试炼快照包含算法版本、种子、当前随机状态、场间冷却和待执行冲刺。普通冒险沿用原随机规则。调整平衡时评估榜单可比性，若改变试炼规则或随机算法，需要区分新旧榜，并处理旧快照。
2. **平衡与长局。** 使用 `node test.cjs --balance` 跑 98 局，使用 `node --expose-gc test.cjs --soak` 检查高密度怪潮。条件、基准与局限见 ROADMAP.md。特别检查双倍速技能预警、首领连战场间掉落、无尽模式怪物上限与长期内存变化。极速按两倍频率执行相同的固定模拟步，HUD 通过 clockRate 与 elapsed 换算战斗时间。
3. **发行检查。** 检查大屏和小窗口的文字、引导、关键预警和各页返回路径。覆盖 V0.3～V1.0 普通档与 V0.9～V1.0 试炼档，检查本地存储不足和跨午夜。保留原文件名，整理离线包、截图与变更记录。未经用户授权不要进行远端操作。

## 开工与交付命令

以下命令在项目根目录运行。交接时 Node.js 为 v24.15.0，打包和逻辑测试只用 Node 内置库。

~~~powershell
git status --short --branch
git log -3 --oneline
node --version
~~~

本地已有 V0.1～V0.9 的单文件备份。**开始修改下一版前**，确认当前单文件仍是 V1.0，再运行以下备份命令。版本备份匹配 `.gitignore`，正式单文件随仓库提交。

~~~powershell
if (-not (Test-Path -LiteralPath '蘑菇大暴走-V1.0.html')) {
    Copy-Item -LiteralPath '蘑菇大暴走.html' -Destination '蘑菇大暴走-V1.0.html'
}
~~~

改完源码后依次执行。`--heroes` 包含常规测试、四种试炼、五位英雄零天赋模拟和红帽菇满天赋模拟。

~~~powershell
node test.cjs --heroes
if ($LASTEXITCODE -ne 0) { throw '测试失败，请先排查' }
./release.ps1
git diff --check
git status --short
~~~

- PowerShell 7 运行 [release.ps1](release.ps1) 会调用 bundle.cjs，在 dist 下生成蘑菇大暴走-V1.0.zip 和 .sha256 文件，校验包内 HTML 和游玩说明。dist 不进入 Git，公开发行前请明确确认授权。下版需同步修改脚本中的版本号。
- 使用 Chrome 和 Edge 在断网状态打开**重新打包的单文件**，检查开局、战斗、升级、暂停、继续、结算与重开。另查键盘和鼠标、窗口缩放、版本迁移和新增功能。上一轮采用临时 Playwright 环境，浏览器自动化脚本未提交，`node test.cjs` 不包含浏览器验证。
- V1.0 已通过常规与英雄回归、98 局模拟、两轮无尽压力检查及双浏览器离线验收。V0.3～V0.9 冒险和 V0.9 连战存档迁移成功。详见 ROADMAP.md。待收集真人试玩反馈并决定公开发布安排。
- 同步更新标题、版本角标、README、ROADMAP、截图和本交接文档。确认生成文件与源码一致后再做本地提交。对外发布前另行确认用户本次发布意图。
