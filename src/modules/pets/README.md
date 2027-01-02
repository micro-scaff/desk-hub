# 桌面宠物

开启桌面互动、触发手势和双宠玩法、玩小游戏与收集礼物的方法见[桌面宠物互动](../../../docs/桌面宠物互动.md)。

## 目录与入口

本目录可以随素材一起复制到其他 Electron 工程。依赖见 [package.json](./package.json)。模块内部使用相对路径，语言、窗口和通信接口由宿主接入。

| 目录                                                              | 职责                                             |
| ----------------------------------------------------------------- | ------------------------------------------------ |
| [index.tsx](./index.tsx)、[garden/](./garden/)                    | 庭院页面、组件、外观编辑器、动作试播和 Hooks     |
| [desktop/](./desktop/)、`interaction/`、`reminders/`、`settings/` | 桌面浮层、漫游、输入、双宠互动、提醒和设置       |
| `components/`、`styles/`、`i18/`、`assets/`                       | 模块专用控件、局部主题、中英文文案和界面资源     |
| `domain/`、`config/`、`types/`、`utils/`                          | 档案、照顾、成长与漫游规则，配置、类型和工具函数 |
| `species/`、`model/`、`animation/`、`renderer/`                   | 图鉴、模型、动画和渲染降级                       |
| `main/`、`preload.ts`、`ipc/`、`services/`、`platform/`           | 主进程、预加载、消息订阅、存储和系统接口         |
| [scripts/](./scripts/)                                            | 离线制图、资源检查和 Vite 构建插件               |

在主进程调用 [registerPets](./main/index.ts)，由宿主提供 [窗口参数](./types/host/IPetWindowHost.ts)，按启用状态调用返回的 `setEnabled`。预加载向页面暴露 [pets](./preload.ts)。渲染入口在挂载页面前调用 [bridge.connect](./ipc/bridge.ts)，只传入宠物接口。主进程和渲染进程分别用 [language.set](./i18/language.ts) 同步语言，默认简体中文。

## 添加和验证模型

从[图鉴目录](./species/catalog.ts)进入每只宠物的定义。19 种宠物都在 `model/<宠物 ID>/` 独立维护原画、分层制图、骨架和动作。[模型注册表](./model/registry.ts)负责选择实现，[AvatarHost](./renderer/components/AvatarHost.tsx) 负责选择 PixiJS、二维渲染或静态图。

[奶糖](./model/cat/)保留手绘分件流程。其余 18 种宠物参考[布丁](./model/dog/)，用 `art/landmarks.json` 和 `motion/illustrate.ts` 维护常规分件与关节。每个年龄的主图集和二维兼容图集共用一份 `atlas.json`。

`art/actions.png` 按幼年、成长、成年三行绘制行走、奔跑、翻滚和睡觉。`art/roll.png` 每行另画六个翻滚视角，制图时写入同一图集的 `Base_ActionRoll.views`。各物种用 `motion/action.ts` 驱动动作骨链，另在 `motion/roll.ts` 校准每龄翻滚的角度与节奏。`art/materials.json` 按每张分图的宽高记录归一化的虹膜、躯干和局部染色区域，标注时保留四周两像素透明边。

[养成规则](./config/rules.json)维护成长、照顾、桌面尺寸和提醒。宠物名称、初始状态、速度与配色由各物种定义。[存档服务](./services/storage/)读写 `<userData>/resources/pets/v2/home.json`，[解析入口](./domain/home/parseHome.ts)校验当前版本，旧档案原位保留。奶糖从幼年期开始养成，庭院动作预览默认展示成长期。

在本目录执行 `node scripts/generate.ts dog` 可独立重建布丁的资源。省略 ID 仅补齐缺失的资源。渲染构建可使用 [artPlugin](./scripts/artPlugin.mts)，macOS 主进程构建可使用 [macNative](./scripts/macNative.mts)。

在 DeskHub 根目录执行 `npm run pets:art -- dog` 重建指定物种，`npm run pets:smoke` 检查双宠渲染，`npm run pets:isolated -- --smoke` 验证抽离后的制图、类型、构建与渲染。详见[桌面宠物开发指南](../../../docs/桌面宠物开发指南.md)。
