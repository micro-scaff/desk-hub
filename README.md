# DeskHub

DeskHub 是一款本地处理文件的桌面工具箱，支持 Apple Silicon Mac 和 Windows（x64、x86）。从 [Releases](https://github.com/micro-scaff/desk-hub/releases) 下载对应系统的安装包。

## 工具

点击侧栏底部的「搜索工具」查找工具，点星标固定到侧栏。在「设置 → 工具管理」中启停工具、管理收藏和调整顺序。

默认截图快捷键为 macOS 的 `Fn + F1` 和 Windows 的 `Alt + F1`，单按 `F1` 不会截图。macOS 需要键盘分别上报 `Fn` 和 `F1` 的按下状态。

普通截图时按 `F5` 刷新画面。普通截图和滚动截图均可按 `Esc` 取消，用方向键逐像素移动取点光标，单击确定起点，再单击确定终点。以上按键均可在「设置 → 通用」中单独修改或恢复默认。升级后保留已保存的快捷键。

| 分类       | 工具                                                                           |
| ---------- | ------------------------------------------------------------------------------ |
| 截图与识别 | 屏幕截图、滚动截图、[屏幕录制](docs/屏幕录制.md)、图片转文字                   |
| 图片处理   | 证件照制作、身份证排版、批量加水印、图片拼接、扫描件优化、签名提取、图片转 PDF |
| 文档处理   | Word 工具、PPT 工具、PDF 工具                                                  |
| 文字与文件 | 批量重命名、文字格式清理、信息提取、敏感信息脱敏、身份证信息校验               |
| 日常办公   | 日历、桌面便签、待办事项                                                       |
| 桌面美化   | 桌面宠物                                                                       |

## 本地开发

使用 Node.js 和 npm。macOS 还需安装带 macOS 14 或更新 SDK 的 Xcode Command Line Tools。

```sh
npm run boot    # 首次安装依赖和 Electron
npm run dev     # 启动开发环境
npm test        # 运行回归测试
npm run lint    # 检查模块边界、文件行数和格式
npm run build   # 类型检查并构建到 out/
```

## 项目结构

**23 个工具对应 23 个目录**，页面入口统一为 `src/modules/<工具 ID>/index.tsx`。设置页独立维护。

| 目录                                                   | 职责                                           |
| ------------------------------------------------------ | ---------------------------------------------- |
| [src/modules](src/modules)                             | 各工具的页面、组件、方法、类型、样式和专属资源 |
| [src/app](src/app)                                     | Electron 启动、窗口装配、工具注册和跨工具联动  |
| [src/shared](src/shared)                               | 多个工具实际共用的组件、方法和通信协议         |
| [src/platform](src/platform)                           | 取屏、文件、存储、快捷键等系统能力             |
| [src/settings](src/settings) 和 [src/theme](src/theme) | 全局设置、主题和样式变量                       |

### 代码放在哪里

- **工具专属代码就近维护。** 按需创建 `components/`、`hooks/`、`services/`、`utils/`、`types/` 等目录。专属主进程逻辑放在 `main/`，通信桥接放在 `preload.ts`。
- **有实际复用再提取。** 例如 [PDF 工具](src/modules/pdf)维护拆分和合并规则，Word、PPT 和 PDF 共用[文档队列和预览](src/shared/office)。普通截图与滚动截图共用[标注编辑器](src/shared/capture)，[滚动拼接](src/modules/scroll/main)由滚动截图维护。
- **大模块在内部划分职责。** [桌面宠物](src/modules/pets)按庭院 `garden/`、桌面漫游 `desktop/`、养成规则 `domain/`、动画 `animation/` 和窗口管理 `main/` 组织。只在宠物内部共用的代码留在该目录。
- **跨工具操作由应用层协调。** 工具之间不直接导入，公共层不依赖工具。例如[日历与待办联动](src/app/registry/CalendarPage.tsx)和[截图转文字](src/app/renderer/hooks/useToolNavigation.ts)。
