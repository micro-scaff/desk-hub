# Agents

## 项目结构与模块边界

- 一个工具一个目录，统一入口为 `src/modules/<工具 ID>/index.tsx`，默认导出页面组件。工具清单以 `src/shared/contracts/tools/toolGroups.ts` 为准，由 `tests/tool-modules.test.mjs` 检查目录和入口是否一一对应。
- 工具专属组件、样式、方法、Hooks、类型、配置和资源就近维护。按需创建 `components/`、`hooks/`、`services/`、`utils/`、`types/`、`constants/`、`assets/`、`workers/` 等目录，专属主进程逻辑放在 `main/`，IPC 桥接放在 `preload.ts`。
- 有实际跨模块复用的能力才提取到 `src/shared/`。工具各自维护业务规则和处理策略，公共代码通过参数或回调复用。
- `src/platform/` 负责文件、存储、取屏、快捷键等系统能力。`src/app/` 负责应用启动、窗口装配、工具注册和跨工具联动。`src/settings/` 和 `src/theme/` 分别负责全局设置与主题。
- `src/i18/` 是应用级多语言目录，统一维护初始化、资源汇总和注册。仅允许导入各工具 `i18/<语言>/index.json` 翻译资源，禁止导入工具业务代码。
- 工具之间禁止直接导入，公共层禁止反向依赖具体工具，工具禁止依赖应用层。跨工具操作统一由 `app` 协调。
- 大模块在自身目录内继续划分职责。桌面宠物需要支持单独抽离。`src/modules/pets/` 仅通过相对路径引用模块内部代码，外部依赖限于 Node 内置模块和自身 `package.json` 声明的包。工具函数、控件、样式、翻译、渲染、存储和系统辅助都在模块内维护，禁止使用项目别名、宿主全局对象或项目公共方法。应用通过 `types/host/` 定义的接口和 `ipc/bridge.ts` 接入。

## 桌面宠物模型

- 新增或重制的物种以 `src/modules/pets/model/<宠物 ID>/` 为唯一目录。定义、原画、补绘、分件、蒙版、图集、离线制图、骨架、表情、外观、分龄参数、动作和专属预览逻辑就近维护。参考 `model/cat/` 和 [桌面宠物开发指南](docs/桌面宠物开发指南.md)。
- 每种宠物独立设计姿势、步序、关节运动、接触点、动作过渡和行为节奏。物种之间只复用宠物模块内的路由、时钟接口、数学方法、渲染、存档及 IPC 基础能力。新物种不得调用另一物种的姿态或共用步态模板。
- 图鉴、模型注册、主进程装配、资源加载入口和多语言等宿主只负责登记和分发。物种制图入口为 `model/<宠物 ID>/art/generate.ts`。通用离线制图和资源调度放在 `src/modules/pets/scripts/`，应用运行时不得加载制图代码。`scripts/pets/` 只保留命令和 Vite 插件入口，测试放在 `tests/`。调整独立运行边界时执行 `npm run pets:isolated`，完整双宠验证用 `npm run pets:isolated -- --smoke`。
- 验证要覆盖各阶段真实图集、关节衔接、落脚滑移、动作切换、换色、庭院与桌面联动、双宠同屏和渲染降级。独立模型修改后执行 `npm run pets:art -- <宠物 ID>` 检查可重建性。

## 交互和UI规范

- UI 设计 和 交互遵循 `.agents/skills/ui-ux-pro-max` 规范，组件样式采用 CSS Modules，保持工具间视觉一致性。
- 生成宠物时（包括绘制形象、制作模型和设计动作），不使用 `ui-ux-pro-max`。庭院、外观编辑器等界面设计与交互仍遵循上述规范。

## 代码规范

- `src/modules/pets/` 和 `scripts/` 中能用 TypeScript 实现的代码统一使用 TypeScript。普通文件使用 `.ts`，React 组件使用 `.tsx`，需要显式声明 ES 模块时可用 `.mts`。
- `index.tsx` 负责页面组合，专属样式采用 CSS Modules，组件及其样式就近放置。
- `src/` 下单个源码文件最多 200 行。实现文件只导出一个成员，多个成员由同组 `index.ts` 统一具名转出。
- 保持现有工具 ID、存档格式及 IPC 协议兼容，跨工具切换需保留各自编辑状态。
- 所有注释都适用中文，必要时可附英文。注释内容应简明扼要，避免重复代码逻辑。函数、类、接口、类型、枚举等导出成员必须有 JSDoc 注释，描述其用途、参数和返回值。
  - 注释要遵循 JSDoc 规范，使用 `/** ... */` 格式，多行描述和标签。

```JSDoc
/**
  * 描述
 */
```

## 新增与维护工具

执行 `npm test`、`npm run lint`、`npm run build` 验证。涉及兼容性或构建配置时，同时执行 `npm run build:win7`。

README 保持简洁，详细使用说明、产品需求及构建说明放在 `docs/`。
