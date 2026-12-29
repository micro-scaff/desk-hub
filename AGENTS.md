# Agents

## 项目结构与模块边界

- 一个工具一个目录，统一入口为 `src/modules/<工具 ID>/index.tsx`，默认导出页面组件。目前 28 个工具对应 28 个目录，新增工具时保持一一对应。
- 工具专属组件、样式、方法、Hooks、类型、配置和资源就近维护。按需创建 `components/`、`hooks/`、`services/`、`utils/`、`types/`、`constants/`、`assets/`、`workers/` 等目录，专属主进程逻辑放在 `main/`，IPC 桥接放在 `preload.ts`。
- 有实际跨模块复用的能力才提取到 `src/shared/`。工具各自维护业务规则和处理策略，公共代码通过参数或回调复用。
- `src/platform/` 负责文件、存储、取屏、快捷键等系统能力。`src/app/` 负责应用启动、窗口装配、工具注册和跨工具联动。`src/settings/` 和 `src/theme/` 分别负责全局设置与主题。
- `src/i18/` 是应用级多语言目录，统一维护初始化、资源汇总和注册。仅允许导入各工具 `i18/<语言>/index.json` 翻译资源，禁止导入工具业务代码。
- 工具之间禁止直接导入，公共层禁止反向依赖具体工具，工具禁止依赖应用层。跨工具操作统一由 `app` 协调。
- 大模块在自身目录内继续划分职责。桌面宠物位于 `src/modules/pets/`，按 `garden/`、`desktop/`、`domain/`、`animation/`、`main/` 组织，宠物内部共用代码仍归宠物模块。

## 交互和UI规范

- UI 设计 和 交互遵循 `.agents/skills/ui-ux-pro-max` 规范，组件样式采用 CSS Modules，保持工具间视觉一致性。
- 生成宠物时（包括绘制形象、制作模型和设计动作），不使用 `ui-ux-pro-max`。庭院、外观编辑器等界面设计与交互仍遵循上述规范。

## 代码规范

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

1. 创建同名模块及页面入口。
2. 在 `src/shared/contracts/tools/toolNames.ts`、`toolGroups.ts` 登记名称、分组和顺序。
3. 在 `src/app/registry/icons.ts`、`tools.tsx` 注册图标及懒加载入口，保证注册完整。
4. 执行 `npm test`、`npm run lint`、`npm run build` 验证。涉及兼容性或构建配置时，同时执行 `npm run build:win7`。

README 保持简洁，详细使用说明、产品需求及构建说明放在 `docs/`。
