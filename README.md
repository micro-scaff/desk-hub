# DeskHub

桌面工具集散中心，持续增加各种常用工具。

## 本地运行

使用 Node.js 24 和 npm，在仓库根目录执行 `npm ci`，再运行 `npm run dev`。`npm run build` 执行类型检查并构建，`npm start` 运行构建结果。

在 Apple Silicon Mac 上运行 `npm run pack:mac` 生成 DMG，在 Windows x64 上运行 `npm run pack:win` 生成安装程序。产物位于 `release/`。

## 使用

- 默认截图快捷键为 macOS 的 `⌘ Shift 2` 和 Windows 的 `Alt Shift S`。首次在 macOS 截图时，按系统提示授予屏幕录制权限。框选后可标注、保存或提取文字，按 Esc 取消。
- 图片转文字和证件照换底支持拖放、粘贴或打开本地图片。模型随程序分发，来源和许可见 [NOTICE](resources/models/NOTICE.txt)。
- 中国日历内置 2026、2027 年中国大陆放假调休安排，日程保存在应用用户数据目录。
- 设置中可以调整工具开关、截图快捷键、常驻行为和主题。默认主题色为 `#8050C7`。

## 项目结构

四个工具都在 `src/modules/` 下，各自维护页面和业务逻辑。`src/app/` 负责注册工具和协调跨工具操作。下图按侧边栏顺序列出工具，包含 Git 跟踪的全部文件。

```text
desk-hub/
├── src/                                      # 应用源码
│   ├── modules/                              # 四个独立工具，按侧边栏顺序排列
│   │   ├── screenshot/                       # 屏幕截图
│   │   │   ├── index.tsx                     # 截图页入口与截图快捷键展示
│   │   │   ├── main.ts                       # 多屏采集、权限检查与浮层管理
│   │   │   ├── preload.ts                    # 截图专用的进程间通信接口
│   │   │   ├── Overlay.tsx                   # 全屏框选窗口
│   │   │   ├── Editor.tsx                    # 标注工具栏、撤销重做与导出
│   │   │   ├── Board.tsx                     # 画布交互、框选与拖动
│   │   │   ├── drawing.ts                    # 图形绘制、马赛克与裁剪
│   │   │   ├── landscape.jpg                 # 编辑器示例图
│   │   │   └── screenshot.module.css
│   │   ├── ocr/                              # 图片转文字
│   │   │   ├── index.tsx                     # 导入图片、编辑与复制识别结果
│   │   │   ├── engine.ts                     # 文字检测、阅读顺序与识别解码
│   │   │   └── Ocr.module.css
│   │   ├── calendar/                         # 中国日历
│   │   │   ├── index.tsx                     # 月视图、日期选择与日程状态
│   │   │   ├── month.ts                      # 农历、节气与年度放假调休数据
│   │   │   ├── Agenda.tsx                    # 日程列表与编辑弹窗
│   │   │   ├── appointments.ts               # 日程类型、读取与校验
│   │   │   ├── calendar.module.css
│   │   │   └── lunar-javascript.d.ts         # 农历库类型声明
│   │   └── id-photo/                         # 证件照换底
│   │       ├── index.tsx                     # 底色切换、预览与导出
│   │       ├── engine.ts                     # MODNet 人像分割
│   │       ├── matte.ts                      # 应用人像蒙版并合成底色
│   │       └── Portrait.module.css
│   ├── app/                                  # 应用启动与工具间协作
│   │   ├── main/                             # Electron 主进程及图像处理进程入口
│   │   │   ├── index.ts                      # 主窗口、托盘、全局快捷键与设置同步
│   │   │   ├── vision.ts                     # 按需启动图像处理进程并分发任务
│   │   │   └── inference.ts                  # 子进程调用 OCR 或人像分割引擎
│   │   ├── preload/
│   │   │   └── index.ts                      # 向页面提供 window.deskHub 接口
│   │   ├── registry/
│   │   │   └── tools.tsx                     # 注册工具图标、懒加载页面并传入回调
│   │   └── renderer/
│   │       ├── index.html
│   │       ├── index.tsx                     # 选择主窗口或截图浮层，应用主题
│   │       ├── App.tsx                       # 侧边栏、页面切换与截图转文字
│   │       ├── App.module.css
│   │       └── env.d.ts                      # 渲染进程全局类型声明
│   ├── platform/                             # 通用系统能力
│   │   ├── images.ts                         # 剪贴板、图片校验与保存对话框
│   │   └── storage.ts                        # 全局设置与各工具的 JSON 文件读写
│   ├── shared/                               # 跨工具复用的类型、组件与方法
│   │   ├── contracts/
│   │   │   └── tools.ts                      # 工具标识、名称与导航顺序
│   │   ├── image/
│   │   │   ├── Image.module.css
│   │   │   ├── ImportArea.tsx                # 文件选择、拖放与粘贴
│   │   │   └── input.ts                      # 图片输入类型、解码与编码
│   │   └── inference/
│   │       └── index.ts                      # ONNX 会话缓存、张量转换与推理
│   ├── settings/                             # 全局设置
│   │   ├── index.tsx                         # 外观、快捷键、常驻行为与工具开关
│   │   ├── schema.ts                         # 配置类型、默认值与读取校验
│   │   └── Settings.module.css
│   └── theme/                                # 主题系统
│       ├── defaults.ts                       # 预设主题色与默认色 #8050C7
│       ├── apply.ts                          # 应用主题模式、主色与按钮文字色
│       └── tokens.css                        # 明暗模式变量与全局基础样式
├── resources/                                # 随应用分发的资源
│   ├── models/                               # 离线模型、字典与许可文件
│   │   ├── ch_PP-OCRv4_det_infer.onnx
│   │   ├── ch_PP-OCRv4_rec_infer.onnx
│   │   ├── LICENSE-Apache-2.0.txt
│   │   ├── LICENSE-GutenOCR.txt
│   │   ├── modnet.onnx
│   │   ├── NOTICE.txt
│   │   └── ppocr_keys_v1.txt
│   ├── icon.png                              # 应用图标
│   └── tray.png                              # 托盘与菜单栏图标
├── package.json                              # 项目脚本与依赖
├── package-lock.json
├── electron.vite.config.ts                   # 主进程、预加载脚本和渲染进程的构建入口
├── electron-builder.yml                      # macOS 与 Windows 打包配置
├── eslint.config.mjs                         # React 代码规范与模块依赖边界检查
├── stylelint.config.mjs                      # CSS 与 CSS Modules 规则
├── .prettierignore                           # 跳过 ESLint 负责的文件和构建产物
├── tsconfig.json                             # TypeScript 配置与 @ 路径别名
├── .gitignore
└── README.md
```

## 模块边界

工具之间不直接导入，公共层也不依赖具体工具。运行 `npm run lint` 可检查这些依赖规则。

- **截图转文字**由 [App.tsx](src/app/renderer/App.tsx) 接收截图、切换到 OCR 页面，再通过[工具注册表](src/app/registry/tools.tsx)把图片传给 OCR。
- **图片转文字和证件照换底**共用 [图片导入组件](src/shared/image/ImportArea.tsx) 和 [ONNX 推理方法](src/shared/inference/index.ts)。[图像处理子进程](src/app/main/inference.ts)按任务调用各自的 `engine.ts`，文字识别和人像分割算法分别维护。
- **系统能力**通过 [预加载脚本](src/app/preload/index.ts) 提供给页面。剪贴板、图片保存和本地存储放在 `src/platform/`，屏幕采集和框选浮层由截图模块维护。
- **本地数据**由 [storage.ts](src/platform/storage.ts) 分开保存。应用用户数据目录下的 `settings.json` 存放全局设置，`modules/calendar/data.json` 存放日程。

新增工具时，在 `src/modules/` 下创建工具目录，在 [tools.ts](src/shared/contracts/tools.ts) 声明标识和名称，再到 [tools.tsx](src/app/registry/tools.tsx) 注册图标、按需加载的页面和所需回调。

## 代码检查

项目使用 [micro-tools 的 packages-dev](https://github.com/micro-scaff/micro-tools/tree/main/packages-dev) 发布的四个配置包。运行 `npm run lint` 依次执行前三项检查，`npm run lint:fix` 自动修复可处理的问题。

| 命令                    | 共享配置                                | 检查范围                                          |
| ----------------------- | --------------------------------------- | ------------------------------------------------- |
| `npm run lint:eslint`   | `@mt-kit/eslint-config` 的 `REACT` 预设 | JS、TS、TSX、JSON 和工具间的依赖                  |
| `npm run lint:css`      | `@mt-kit/stylelint-config/react`        | CSS 与 CSS Modules，包括样式格式化                |
| `npm run lint:prettier` | `@mt-kit/prettier-config`               | Markdown、HTML 和 YAML                            |
| `npm run typecheck`     | `@mt-kit/ts-config/base.json`           | Electron 主进程、预加载脚本、React 页面和构建配置 |

编辑器保存时，脚本和 JSON 交给 ESLint 修复，样式交给 Stylelint 修复。Prettier 配置在 [package.json](package.json) 中，Stylelint 也会读取这份配置。
