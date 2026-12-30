# 桌面宠物维护指南

工具 ID 为 `pets`。庭院和桌面共用猫狗档案与形象宿主。主进程负责校验、保存和广播，两个界面各自管理渲染实例。

[产品需求](../../../docs/桌面宠物.md) · [架构设计](../../../docs/桌面宠物架构设计.md) · [运行参数](../../../conf/pets.json) · [测试目录](../../../tests/)

## 常见改动从哪里开始

| 要改什么                 | 先看哪里                                                                           | 需要一起检查                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 饱腹度、心情、精力       | [状态值](domain/petStats.ts)                                                       | 配置中的 `initial`、`stats`、`actions`，庭院卡片和随机提醒共用状态与动作映射 |
| 喂食、玩耍、睡觉时长     | [时长换算](domain/careDuration.ts)                                                 | 改 `actions.*.durationSeconds`。配置单位为秒，庭院和桌面使用同一个结束时间   |
| 成长与达标               | [成长阶段](domain/getGrowth.ts)                                                    | `stages` 控制阶段门槛，`usage` 控制每日使用要求                              |
| 随机提醒与漏喂扣分       | [提示选择](reminders/main/CarePrompts.ts) · [宽限期](reminders/main/careStatus.ts) | `reminders` 中的间隔、阈值、`feedGraceSeconds` 和 `missedFeedXp`             |
| 桌面大小                 | [大小选项](settings/DesktopSize.tsx) · [桌面角色](desktop/Walker.tsx)              | 阶段基础尺寸乘以单宠缩放比例。调整可选范围时同步检查预览、IPC 校验和旧档解析 |
| 右键移动                 | [监听开关](main/watchDestination.ts) · [落点路线](desktop/planDestination.ts)      | 按宠物保存 `rightClickMove`，仅活泼模式响应，默认关闭                        |
| 桌面位置、拖拽、点击穿透 | [漫游调度](desktop/startRoaming.ts) · [拖拽](desktop/attachPetDrag.ts)             | 移动单只角色，共用浮层保持原位。空白处穿透，命中角色或按钮时接收输入         |
| 走路方向与滑步           | [路线时钟](desktop/animateRoute.ts) · [步态](live2d/motion/stride.ts)              | 先检查位移和步态相位，再检查具体形象的脚部动画                               |
| 外观编辑、预览或保存失败 | [草稿](integration/useAvatarDraft.ts) · [显示组件](integration/AvatarHost.tsx)     | 检查两种尺寸的就绪通知、外观参数、版本和写盘结果                             |

## 运行流程与数据边界

- **启动**　[应用主进程](../../app/main/index.ts) 调用 `registerPets`。庭院由[工具注册表](../../app/registry/tools.tsx)加载，透明浮层由[渲染入口](../../app/renderer/index.tsx)加载。跨工具事项由[应用层](../../app/main/createAgenda.ts)传入。
- **照顾**　庭院请求或通过令牌校验的气泡操作进入 `main/registerHome.ts`。主进程读取最新档案，结算消耗、动作和奖励，写盘成功后通过 `pets:changed` 通知两端。动画结束不重复发奖。
- **编辑外观**　编辑器维护独立草稿。庭院和桌面尺寸的预览都就绪后才能保存。主进程校验外观参数，再把外观合并进最新档案。
- **持久化**　用户数据目录下的 `resources/pets/data.json` 保存猫狗档案。[存储层](../../platform/storage/readData.ts)首次读取时迁移旧文件 `modules/pets/data.json`，两份均存在时以新文件为准。成长值、外观、漫游和缩放按宠物独立保存，使用记录和提醒偏好共享。[Excel 导出](../../app/main/transfer/export/projectAvatar.ts)保留外观参数和种子，[导入合并](domain/mergeHome.ts)保留较高成长值并按日期合并达标记录。
- **会话状态**　拖拽落点、未结束的照顾反馈和漏喂宽限期不写入养成档案。重新挂载时通过 `pets:reaction` 恢复剩余动作时间。补喂成功会取消该宠物的待扣分记录。

## 文件索引

下表路径相对于本目录。组件旁的同名 `.module.css` 负责该组件的布局和样式。

### 页面、庭院与设置

| 文件                                                                                                                                      | 职责                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [index.tsx](index.tsx) [pets.module.css](pets.module.css)                                                                                 | 组合工具页面、当前宠物选择、加载失败重试和页面布局                   |
| [preload.ts](preload.ts)                                                                                                                  | 向渲染进程暴露 `window.deskHub.pets`，桥接档案、窗口、形象和提醒 IPC |
| [garden/index.ts](garden/index.ts) [garden/hooks/index.ts](garden/hooks/index.ts)                                                         | 分别汇总庭院组件和档案 Hook                                          |
| [garden/hooks/usePetHome.ts](garden/hooks/usePetHome.ts)                                                                                  | 读取档案、订阅更新、提交操作并维护忙碌及错误状态                     |
| [garden/hooks/useReaction.ts](garden/hooks/useReaction.ts) [utils/watchReaction.ts](utils/watchReaction.ts)                               | 前者生成庭院反馈文案，后者供两端恢复和订阅动作，防止旧读取覆盖新反馈 |
| [garden/hooks/useStatus.ts](garden/hooks/useStatus.ts)                                                                                    | 同步浮层故障、临时隐藏和从桌面打开庭院时选中的宠物                   |
| [garden/GardenTools.tsx](garden/GardenTools.tsx) [garden/Dialog.module.css](garden/Dialog.module.css)                                     | 工具栏、弹窗开关与共用布局                                           |
| [garden/AvatarEditor.tsx](garden/AvatarEditor.tsx) [garden/Preview.tsx](garden/Preview.tsx)                                               | 承载形象编辑器，预览方向、动作、阶段和实际桌面大小                   |
| [garden/PetSwitcher/PetSwitcher.tsx](garden/PetSwitcher/PetSwitcher.tsx) [garden/PetGarden/PetGarden.tsx](garden/PetGarden/PetGarden.tsx) | 切换猫狗，展示庭院角色、漫游开关及模式                               |
| [garden/PetProfile/PetProfile.tsx](garden/PetProfile/PetProfile.tsx) [garden/PetCare/PetCare.tsx](garden/PetCare/PetCare.tsx)             | 改名、成长及达标进度，三项状态、照顾按钮和禁用原因                   |
| [settings/PetSettings.tsx](settings/PetSettings.tsx) [settings/DesktopSize.tsx](settings/DesktopSize.tsx)                                 | 陪伴设置、互动开关、临时隐藏和当前宠物的缩放                         |
| [settings/ReminderSettings.tsx](settings/ReminderSettings.tsx) [settings/PetSettings.module.css](settings/PetSettings.module.css)         | 提醒选项、漏喂说明和当前气泡操作，设置面板样式                       |
| [settings/IReminderSettings.ts](settings/IReminderSettings.ts) [settings/readOptions.ts](settings/readOptions.ts)                         | 定义提醒偏好，缺失或无效的开关使用默认值                             |
| [i18/zh-CN/index.json](i18/zh-CN/index.json) [i18/en-US/index.json](i18/en-US/index.json)                                                 | `pets` 命名空间下的中英文文案，新增键时同步维护                      |

### 档案、状态与成长

| 文件                                                                                                                                                                                | 职责                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [types/index.ts](types/index.ts) [types/IPetHome.ts](types/IPetHome.ts) [types/IPet.ts](types/IPet.ts)                                                                              | 业务类型入口、家庭档案、单只宠物档案                             |
| [types/IPetStats.ts](types/IPetStats.ts) [types/IPetUsage.ts](types/IPetUsage.ts) [types/IPetReaction.ts](types/IPetReaction.ts)                                                    | 三项状态字段、共享达标记录、会话内动作反馈                       |
| [types/TPetKind.ts](types/TPetKind.ts) [types/TPetAction.ts](types/TPetAction.ts) [types/TCareAction.ts](types/TCareAction.ts)                                                      | 身份槽位、宠物操作及照顾动作子集                                 |
| [domain/index.ts](domain/index.ts) [domain/petRules.ts](domain/petRules.ts)                                                                                                         | 业务规则入口，读取配置并推导阶段和玩耍门槛                       |
| [domain/petStats.ts](domain/petStats.ts) [domain/settlePet.ts](domain/settlePet.ts)                                                                                                 | 定义状态与动作映射、校验和增减范围，按完整周期结算消耗并保留余时 |
| [domain/carePet.ts](domain/carePet.ts) [domain/careLimits.ts](domain/careLimits.ts)                                                                                                 | 应用照顾、改名和漫游操作，统一按钮和主进程的操作限制             |
| [domain/isCareAction.ts](domain/isCareAction.ts) [domain/careDuration.ts](domain/careDuration.ts) [domain/validName.ts](domain/validName.ts)                                        | 识别照顾动作、换算展示时长、校验名字                             |
| [domain/parseHome.ts](domain/parseHome.ts) [domain/parseUsage.ts](domain/parseUsage.ts) [domain/mergeHome.ts](domain/mergeHome.ts)                                                  | 初始化和校验档案、解析使用记录、合并导入数据并保留已获进度       |
| [domain/localDate.ts](domain/localDate.ts) [domain/recordUse.ts](domain/recordUse.ts) [domain/usageProgress.ts](domain/usageProgress.ts) [domain/getGrowth.ts](domain/getGrowth.ts) | 本地日期、有效使用计数、陪伴进度、阶段判定                       |
| [growth/index.ts](growth/index.ts) [growth/createUsageRecorder.ts](growth/createUsageRecorder.ts)                                                                                   | 提供应用层调用入口，在其他业务成功后记录一次使用                 |

### 主进程与桌面

| 文件                                                                                                                                                                     | 职责                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [main/index.ts](main/index.ts) [main/IPetWindowHost.ts](main/IPetWindowHost.ts)                                                                                          | 注册宠物服务，协调存储、广播及窗口启停，定义应用提供的窗口能力                                                                                                                    |
| [main/registerHome.ts](main/registerHome.ts)                                                                                                                             | 校验请求来源，处理档案读写、照顾、漏喂扣分、反应恢复和缩放                                                                                                                        |
| [main/prepareSelection.ts](main/prepareSelection.ts)                                                                                                                     | 校验主窗口通过 `pets:avatar` 提交的外观配置                                                                                                                                       |
| [main/createPet.ts](main/createPet.ts) [main/createDesktop.ts](main/createDesktop.ts)                                                                                    | 创建无焦点透明窗口，管理加载、显示、关闭与截图期间的隐藏                                                                                                                          |
| [main/registerDesktopCommands.ts](main/registerDesktopCommands.ts)                                                                                                       | 打开庭院、临时隐藏、恢复和浮层故障状态                                                                                                                                            |
| [main/watchCursor.ts](main/watchCursor.ts) [main/watchSleep.ts](main/watchSleep.ts)                                                                                      | 同步指针并控制窗口穿透，协调锁屏和休眠的嵌套暂停                                                                                                                                  |
| [desktop/index.tsx](desktop/index.tsx) [desktop/desktop.module.css](desktop/desktop.module.css)                                                                          | 读取与订阅档案，挂载桌面角色后报告浮层就绪，定义浮层样式                                                                                                                          |
| [desktop/Walker.tsx](desktop/Walker.tsx) [desktop/useHover.ts](desktop/useHover.ts)                                                                                      | 装配单只宠物、尺寸、形象和气泡，处理悬停菜单与提醒优先级                                                                                                                          |
| [desktop/watchDesktopInput.ts](desktop/watchDesktopInput.ts) [desktop/attachPetDrag.ts](desktop/attachPetDrag.ts)                                                        | 判断命中区域，捕获指针、保留抓取偏移并清理拖拽状态                                                                                                                                |
| [main/watchDestination.ts](main/watchDestination.ts) · [平台右键观察器](../../platform/pointer/watchRightClick.ts)                                                       | 仅在浮层可见且启用时观察右键。macOS 使用 [AppKit](../../platform/pointer/macRightClick.m)，Windows 使用系统 PowerShell 读取右键状态。坐标转换后通过 `pets:destination` 发送给桌面 |
| [desktop/IRoamingController.ts](desktop/IRoamingController.ts) · [desktop/planDestination.ts](desktop/planDestination.ts) · [desktop/roamDelay.ts](desktop/roamDelay.ts) | 定义漫游控制接口，从当前位置规划右键路线，计算自动漫游停留时间                                                                                                                    |
| [desktop/startRoaming.ts](desktop/startRoaming.ts) [desktop/roamTransform.ts](desktop/roamTransform.ts)                                                                  | 调度移动和暂停，将归一化位置转换为可用区域内的坐标                                                                                                                                |
| [desktop/planQuiet.ts](desktop/planQuiet.ts) [desktop/planRun.ts](desktop/planRun.ts) [desktop/animateRoute.ts](desktop/animateRoute.ts)                                 | 规划安静和活泼路线，按路程分配关键帧时间并提供步态相位                                                                                                                            |

### 外观与动画

庭院、头像、桌面和编辑预览统一由 [AvatarHost](integration/AvatarHost.tsx) 选择渲染器。加载期间保留透明画布，首帧直接显示当前外观。WebGL 不可用、初始化失败或上下文恢复超时时改用 Canvas 2D。仅当两种渲染器都失败或外观配置无效时才显示默认 PNG。两套动画不会同时运行。

外观沿用 `avatar.configs.procedural2d`，缺少配置时使用物种预设。`avatar.active` 固定为 `procedural2d`，仅用于兼容旧档和 Excel。渲染器选择只在当前实例生效。

| 文件                                                                                                                                      | 职责                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| [输入契约](contracts/IAvatarProps.ts) · [外观存档](contracts/IAvatarSelection.ts)                                                         | 描述阶段、朝向、动作、路线时钟、回调及外观数据         |
| [花色编辑器](garden/CoatEditor/CoatEditor.tsx) · [草稿](integration/useAvatarDraft.ts) · [版本校验](integration/resolveConfig.ts)         | 管理预设、局部配色、斑纹和保存                         |
| [共用外观规则](../../shared/avatar/config/index.ts) · [姿态](../../shared/avatar/poseFrame.ts) · [步态](../../shared/avatar/walkCycle.ts) | 提供可独立校验的外观参数和四足节律                     |
| [LiveAvatar](live2d/LiveAvatar.tsx) · [运行时](live2d/runtime/)                                                                           | 延迟加载、资源复用、上下文恢复、帧率调节和释放         |
| [框架](live2d/framework/open.ts) · [模型](live2d/model/PetModel.ts)                                                                       | 管理窗口内的框架生命周期，按实例加载动作、表情和物理   |
| [外观](live2d/appearance/palette.ts) · [动作](live2d/motion/actor.ts) · [绘制](live2d/renderer/createRenderer.ts)                         | 绑定染色区、同步步态，选择官方或兼容绘制路径           |
| [Canvas 2D](../../shared/avatar2d/index.ts)                                                                                               | 独立封装二维绘制、生成和帧循环，通过同一份输入接管显示 |

### 提醒系统

| 文件                                                                                                                                                                                                           | 职责                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [reminders/index.ts](reminders/index.ts) [reminders/preload.ts](reminders/preload.ts)                                                                                                                          | 桌面气泡组件入口、提醒设置与气泡操作桥接                                   |
| [reminders/domain/policy.ts](reminders/domain/policy.ts) [reminders/domain/RestClock.ts](reminders/domain/RestClock.ts) [reminders/domain/AgendaQueue.ts](reminders/domain/AgendaQueue.ts)                     | 换算策略时间、判断连续工作和休息、合并到期事项及延后提醒                   |
| [reminders/domain/ICard.ts](reminders/domain/ICard.ts) [reminders/domain/IDueItem.ts](reminders/domain/IDueItem.ts) [reminders/domain/TDecision.ts](reminders/domain/TDecision.ts)                             | 定义气泡内容、到期事项和用户选择                                           |
| [reminders/main/IReminderHost.ts](reminders/main/IReminderHost.ts) [reminders/main/registerPetReminders.ts](reminders/main/registerPetReminders.ts)                                                            | 接收应用层能力，协调事项、休息和照顾提醒，同一时间只展示一个主动气泡       |
| [reminders/main/registerIdle.ts](reminders/main/registerIdle.ts) [reminders/main/registerDecisions.ts](reminders/main/registerDecisions.ts) [reminders/main/notifyWindows.ts](reminders/main/notifyWindows.ts) | 监听空闲和休眠、核验操作来源与令牌、同步两端气泡                           |
| [reminders/main/CarePrompts.ts](reminders/main/CarePrompts.ts) [reminders/main/careStatus.ts](reminders/main/careStatus.ts) [reminders/markCare.ts](reminders/markCare.ts)                                     | 选择待照顾宠物、管理漏喂宽限期和动作状态，写盘成功后同步并取消已补喂的计时 |
| [reminders/components/ReminderBubble.tsx](reminders/components/ReminderBubble.tsx) [reminders/components/reminder.module.css](reminders/components/reminder.module.css)                                        | 桌面气泡定位、交互和样式                                                   |
| [reminders/components/CardContent.tsx](reminders/components/CardContent.tsx) [reminders/components/CarePrompt.tsx](reminders/components/CarePrompt.tsx)                                                        | 通用事项和休息内容、照顾提示与操作按钮                                     |

## 内置资源

- [庭院背景](assets/garden/garden.webp)和[照顾图标](assets/garden/care.webp)由庭院组件使用。
- [猫咪](assets/live2d/cat/)和[狗狗](assets/live2d/dog/)各自包含模型清单、MOC3、纹理图集、七个动作、表情和物理配置。修改[分层原画或动作](../../../scripts/pets/live2d/)后，在仓库根目录执行 `node --import ./tests/register.mjs scripts/pets/live2d/generate.mjs`，会同时重建两套模型和[默认 PNG](assets/2D/)。
- 应用使用 [Cubism SDK for Web 5-r.6](../../../vendor/cubism/)，Core、Framework 和着色器随仓库提供。构建和测试无需访问下载目录。版本、源码改动及发布注意事项见[架构设计](../../../docs/桌面宠物架构设计.md#cubism-源码与构建)。
- [Mochi2D](https://github.com/waifucave/Mochi2D) 仅用于离线生成模型、预览图和生成器测试。更新[开发依赖](../../../vendor/mochi2d/package.json)时需将其上游仓库切到 `gitHead` 指定的提交，保持上游工作区干净，再在本项目根目录执行 `node scripts/pets/live2d/vendor.mjs /path/to/Mochi2D`。

## 修改后如何验证

在仓库根目录运行。单独运行 Node 测试前先编译框架，`npm test` 和 `npm run typecheck` 会自动完成此步骤。`smoke.mjs` 使用临时配置和隐藏的 Electron 透明窗口，检查双宠、减少动态、着色器延迟与缺失、WebGL 1、故障降级和资源释放。可传入截图目录，省略时会打印临时目录路径。查看 `poses.png`，对照七种动作的左右朝向。

```sh
npm run build:cubism
node --import ./tests/register.mjs --test "tests/pets-*.test.mjs"
node scripts/pets/smoke.mjs
npm test
npm run lint
npm run build
```

涉及兼容性或构建配置时加跑 `npm run build:win7`，再在目标设备验收。新增源码遵守[仓库规范](../../../AGENTS.md)，单文件最多 200 行。

| 改动             | 对应测试与人工检查                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------- |
| 状态、成长和导入 | `pets-growth`、`pets-usage`、`pets-storage`。检查离线结算、跨日计数和旧档恢复                                  |
| 形象与资源       | `pets-integration`、`pets-art`、`pets-avatars`、`pets-live2d`、`pets-moc`、`pets-webgl`。检查预览、取消和保存  |
| 桌面与窗口       | `pets-desktop`、`pets-drag`、`pets-roaming`。检查拖动不抢主窗焦点、空白穿透、缩放持久化和 macOS 切换桌面       |
| 提醒与扣分       | `pets-reminders`、`pets-reminder-service`、`pets-care-prompts`。检查关闭喂食提示后及时补喂不扣分，超时只扣一次 |
