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

四个工具都在 `src/modules/` 下，各自维护页面和业务逻辑。`src/app/` 负责注册工具和协调跨工具操作。目录树按侧边栏顺序列出工具。

- 页面入口 `index.tsx` 负责组合页面。各工具、设置页、应用外壳和公共组件都使用 `components/组件名/组件名.tsx`，专属样式放在同目录的 `组件名.module.css`。页面布局与页内共用样式留在页面目录。
- 每个 `components/index.ts` 统一具名导出本组组件。页面从 `./components` 引入，跨页面共用的组件从 `@/shared/components` 引入。同组组件之间直接引用实现文件，避免通过自己的入口形成循环依赖。可参考[日历组件入口](src/modules/calendar/components/index.ts)和[月视图](src/modules/calendar/components/MonthGrid/MonthGrid.tsx)。
- 页面内的 `hooks/` 维护交互状态，`services/` 处理数据读写和模型调用，`utils/` 放计算与转换函数。各页面按需创建这些目录。
- 多个页面实际复用的组件放在 `src/shared/components/`，公共 Hook 和工具函数分别放在 `src/shared/hooks/` 和 `src/shared/utils/`。

```text
desk-hub/
├── src/                                             # 应用源码
│   ├── modules/                                     # 四个独立工具，按侧边栏顺序排列
│   │   ├── screenshot/                              # 屏幕截图
│   │   │   ├── index.tsx                            # 截图页入口与截图快捷键展示
│   │   │   ├── components/
│   │   │   │   ├── index.ts                         # 统一导出截图组件
│   │   │   │   ├── Board/
│   │   │   │   │   ├── Board.tsx                    # 绘制画布与标注文字输入
│   │   │   │   │   └── Board.module.css
│   │   │   │   ├── Editor/
│   │   │   │   │   ├── Editor.tsx                   # 组合画布、工具栏与标注状态
│   │   │   │   │   └── Editor.module.css
│   │   │   │   ├── Overlay/
│   │   │   │   │   ├── Overlay.tsx                  # 全屏框选窗口
│   │   │   │   │   └── Overlay.module.css
│   │   │   │   ├── Selection/
│   │   │   │   │   ├── Selection.tsx                # 选区边框、手柄与尺寸
│   │   │   │   │   └── Selection.module.css
│   │   │   │   ├── ToolPicker/
│   │   │   │   │   ├── ToolPicker.tsx               # 标注工具与颜色选择
│   │   │   │   │   └── ToolPicker.module.css
│   │   │   │   └── Toolbar/
│   │   │   │       ├── Toolbar.tsx                  # 撤销、重做、提取文字、复制与保存
│   │   │   │       └── Toolbar.module.css
│   │   │   ├── hooks/
│   │   │   │   ├── useAnnotationHistory.ts          # 标注历史与撤销重做
│   │   │   │   ├── useBoardDrag.ts                  # 指针事件与拖拽状态
│   │   │   │   ├── useEditorActions.ts              # 快捷键和选区导出
│   │   │   │   └── useEditorImage.ts                # 加载图片与初始化选区
│   │   │   ├── utils/
│   │   │   │   ├── drawing.ts                       # 图形绘制、马赛克与裁剪
│   │   │   │   ├── drag.ts                          # 计算选区移动与标注轨迹
│   │   │   │   └── geometry.ts                      # 坐标换算、矩形与边界计算
│   │   │   ├── main/                                # 截图主进程与多屏管理
│   │   │   │   ├── index.ts                         # 截图调度、超时取消与主窗口恢复
│   │   │   │   ├── screens.ts                       # 多屏采集、权限与显示器变化监听
│   │   │   │   └── overlays.ts                      # 浮层创建、显示与销毁
│   │   │   ├── preload.ts                           # 截图专用的进程间通信接口
│   │   │   ├── assets/                              # 本地示例资源
│   │   │   │   └── landscape.jpg                    # 编辑器示例图
│   │   │   └── screenshot.module.css
│   │   ├── ocr/                                     # 图片转文字
│   │   │   ├── index.tsx                            # 图片预览和识别结果界面
│   │   │   ├── components/
│   │   │   │   ├── index.ts                         # 统一导出文字识别组件
│   │   │   │   └── RecognitionResult/
│   │   │   │       ├── RecognitionResult.tsx        # 识别结果编辑、字数与重试
│   │   │   │       └── RecognitionResult.module.css
│   │   │   ├── hooks/
│   │   │   │   └── useRecognition.ts                # 识别任务、结果编辑与复制
│   │   │   └── services/
│   │   │       ├── engine.ts                        # 预处理、模型推理与识别解码
│   │   │       └── regions.ts                       # 提取文字区域并确定阅读顺序
│   │   ├── calendar/                                # 中国日历
│   │   │   ├── index.tsx                            # 组合日历页面与选中日期状态
│   │   │   ├── components/
│   │   │   │   ├── index.ts                         # 统一导出日历组件
│   │   │   │   ├── Agenda/
│   │   │   │   │   ├── Agenda.tsx                   # 当天信息和日程状态
│   │   │   │   │   └── Agenda.module.css
│   │   │   │   ├── AppointmentDialog/
│   │   │   │   │   ├── AppointmentDialog.tsx        # 日程编辑、删除与提交
│   │   │   │   │   └── AppointmentDialog.module.css
│   │   │   │   ├── AppointmentFields/
│   │   │   │   │   ├── AppointmentFields.tsx        # 日程表单字段
│   │   │   │   │   └── AppointmentFields.module.css
│   │   │   │   ├── AppointmentList/
│   │   │   │   │   ├── AppointmentList.tsx          # 日程列表与编辑、删除入口
│   │   │   │   │   └── AppointmentList.module.css
│   │   │   │   ├── DateSelect/
│   │   │   │   │   ├── DateSelect.tsx               # 年份与月份下拉选择器
│   │   │   │   │   └── DateSelect.module.css
│   │   │   │   ├── MonthGrid/
│   │   │   │   │   ├── MonthGrid.tsx                # 星期、日期网格与日程标记
│   │   │   │   │   └── MonthGrid.module.css
│   │   │   │   └── MonthToolbar/
│   │   │   │       ├── MonthToolbar.tsx             # 年月切换与回到今天
│   │   │   │       └── MonthToolbar.module.css
│   │   │   ├── hooks/
│   │   │   │   └── useToday.ts                      # 按中国标准时间更新今天的日期
│   │   │   ├── services/
│   │   │   │   └── appointments.ts                  # 日程校验、增删改与读写
│   │   │   ├── utils/
│   │   │   │   └── month.ts                         # 月历、农历与节气计算
│   │   │   ├── data/
│   │   │   │   └── holidays.ts                      # 年度放假调休安排
│   │   │   ├── types/
│   │   │   │   └── lunar-javascript.d.ts            # 农历库类型声明
│   │   │   └── calendar.module.css                  # 日历布局、调休状态与共用样式
│   │   └── id-photo/                                # 证件照换底
│   │       ├── index.tsx                            # 导入、预览与导出证件照
│   │       ├── components/
│   │       │   ├── index.ts                         # 统一导出证件照组件及默认底色
│   │       │   └── PortraitControls/
│   │       │       ├── PortraitControls.tsx         # 底色、格式和缩放控件
│   │       │       └── PortraitControls.module.css
│   │       ├── hooks/
│   │       │   └── usePortrait.ts                   # 人像提取、预览与资源释放
│   │       ├── services/
│   │       │   └── engine.ts                        # MODNet 人像分割
│   │       ├── utils/
│   │       │   └── matte.ts                         # 应用人像蒙版并合成底色
│   │       └── id-photo.module.css                  # 提取人像时的页面加载状态
│   ├── app/                                         # 应用启动与工具间协作
│   │   ├── main/                                    # Electron 主进程及图像处理进程入口
│   │   │   ├── index.ts                             # 启动应用与连接各项系统服务
│   │   │   ├── windows.ts                           # 创建与加载主窗口和截图浮层
│   │   │   ├── tray.ts                              # 托盘图标、菜单与工具入口
│   │   │   ├── settings.ts                          # 设置读写、全局快捷键与变更通知
│   │   │   ├── vision.ts                            # 推理进程生命周期与各工具的请求队列
│   │   │   └── inference.ts                         # 子进程调用 OCR 或人像分割引擎
│   │   ├── preload/
│   │   │   └── index.ts                             # 向页面提供 window.deskHub 接口
│   │   ├── registry/
│   │   │   └── tools.tsx                            # 注册工具图标、懒加载页面并传入回调
│   │   └── renderer/
│   │       ├── index.html
│   │       ├── index.tsx                            # 选择主窗口或截图浮层，应用主题
│   │       ├── components/
│   │       │   ├── index.ts                         # 统一导出应用外壳组件
│   │       │   ├── App/
│   │       │   │   ├── App.tsx                      # 组合侧边栏、工具页面与快捷键提示
│   │       │   │   └── App.module.css
│   │       │   └── Sidebar/
│   │       │       ├── Sidebar.tsx                  # 侧边栏与工具导航按钮
│   │       │       └── Sidebar.module.css
│   │       ├── hooks/
│   │       │   └── useToolNavigation.ts             # 页面状态、导航事件与截图转文字
│   │       └── env.d.ts                             # 渲染进程全局类型声明
│   ├── platform/                                    # 通用系统能力
│   │   ├── images.ts                                # 剪贴板、图片校验与保存对话框
│   │   └── storage.ts                               # 全局设置与各工具的 JSON 文件读写
│   ├── shared/                                      # 跨工具复用的类型、组件与方法
│   │   ├── components/                              # 跨工具复用的界面组件
│   │   │   ├── index.ts                             # 统一导出公共组件
│   │   │   ├── ImagePanel/
│   │   │   │   ├── ImagePanel.tsx                   # 图片工具的操作面板
│   │   │   │   └── ImagePanel.module.css
│   │   │   ├── ImagePanelRow/
│   │   │   │   ├── ImagePanelRow.tsx                # 面板栏目标题、操作与状态行
│   │   │   │   └── ImagePanelRow.module.css
│   │   │   ├── ImagePreview/
│   │   │   │   ├── ImagePreview.tsx                 # 图片预览、缩放与临时地址回收
│   │   │   │   └── ImagePreview.module.css
│   │   │   ├── ImageWorkspace/
│   │   │   │   ├── ImageWorkspace.tsx               # 图片工具的双栏布局、操作区与错误提示
│   │   │   │   └── ImageWorkspace.module.css
│   │   │   └── ImportArea/
│   │   │       ├── ImportArea.tsx                   # 文件选择、拖放与导入控件
│   │   │       └── ImportArea.module.css
│   │   ├── hooks/                                   # 共用交互逻辑
│   │   │   └── useImagePaste.ts                     # 剪贴板读图与粘贴事件
│   │   ├── utils/                                   # 共用工具函数
│   │   │   └── image.ts                             # 图片输入类型、画布上下文与编解码
│   │   ├── contracts/
│   │   │   └── tools.ts                             # 工具标识、名称与导航顺序
│   │   └── inference/
│   │       └── index.ts                             # ONNX 会话缓存、张量转换与推理
│   ├── settings/                                    # 全局设置
│   │   ├── index.tsx                                # 设置页面组合、保存与错误提示
│   │   ├── components/
│   │   │   ├── index.ts                             # 统一导出设置组件
│   │   │   ├── Appearance/
│   │   │   │   ├── Appearance.tsx                   # 外观模式、预设色与自定义主题色
│   │   │   │   └── Appearance.module.css
│   │   │   ├── General/
│   │   │   │   ├── General.tsx                      # 快捷键录制与常驻行为
│   │   │   │   └── General.module.css
│   │   │   └── ToolSettings/
│   │   │       └── ToolSettings.tsx                 # 工具开关列表
│   │   ├── schema.ts                                # 配置校验、默认值与快捷键标准化
│   │   └── Settings.module.css
│   └── theme/                                       # 主题系统
│       ├── defaults.ts                              # 预设主题色与默认色 #8050C7
│       ├── apply.ts                                 # 应用主题模式、主色与按钮文字色
│       └── tokens.css                               # 明暗模式变量与全局基础样式
├── scripts/
│   └── check-lines.mjs                              # 检查源码文件行数
├── resources/                                       # 随应用分发的资源
│   ├── models/                                      # 离线模型、字典与许可文件
│   │   ├── ch_PP-OCRv4_det_infer.onnx
│   │   ├── ch_PP-OCRv4_rec_infer.onnx
│   │   ├── LICENSE-Apache-2.0.txt
│   │   ├── LICENSE-GutenOCR.txt
│   │   ├── modnet.onnx
│   │   ├── NOTICE.txt
│   │   └── ppocr_keys_v1.txt
│   ├── icon.png                                     # 应用图标
│   └── tray.png                                     # 托盘与菜单栏图标
├── package.json                                     # 项目脚本与依赖
├── package-lock.json
├── electron.vite.config.ts                          # 主进程、预加载脚本和渲染进程的构建入口
├── electron-builder.yml                             # macOS 与 Windows 打包配置
├── eslint.config.mjs                                # React 代码规范与模块依赖边界检查
├── stylelint.config.mjs                             # CSS 与 CSS Modules 规则
├── .prettierignore                                  # 跳过 ESLint 负责的文件和构建产物
├── tsconfig.json                                    # TypeScript 配置与 @ 路径别名
├── .gitignore
└── README.md
```

## 模块边界

工具之间不直接导入，公共层也不依赖具体工具。运行 `npm run lint` 可检查这些依赖规则。

- **截图转文字**由 [useToolNavigation.ts](src/app/renderer/hooks/useToolNavigation.ts) 接收截图、切换到 OCR 页面，再通过[工具注册表](src/app/registry/tools.tsx)把图片传给 OCR。
- **图片转文字和证件照换底**共用 [图片导入](src/shared/components/ImportArea/ImportArea.tsx)、[预览](src/shared/components/ImagePreview/ImagePreview.tsx) 和 [ONNX 推理方法](src/shared/inference/index.ts)。[图像处理子进程](src/app/main/inference.ts)按任务调用各自的 `services/engine.ts`，文字识别和人像分割算法分别维护。
- **系统能力**通过 [预加载脚本](src/app/preload/index.ts) 提供给页面。剪贴板、图片保存和本地存储放在 `src/platform/`，屏幕采集和框选浮层由截图模块维护。
- **本地数据**由 [storage.ts](src/platform/storage.ts) 分开保存。应用用户数据目录下的 `settings.json` 存放全局设置，`modules/calendar/data.json` 存放日程。

新增工具时，在 `src/modules/` 下创建工具目录，在 [tools.ts](src/shared/contracts/tools.ts) 声明标识和名称，再到 [tools.tsx](src/app/registry/tools.tsx) 注册图标、按需加载的页面和所需回调。

## 代码检查

项目使用 [micro-tools 的 packages-dev](https://github.com/micro-scaff/micro-tools/tree/main/packages-dev) 发布的四个配置包。运行 `npm run lint` 检查文件行数、脚本、样式和文档，`npm run lint:fix` 自动修复格式并重新检查行数。类型检查可通过 `npm run typecheck` 单独执行。

`src/` 内单个源码文件的上限为 **200 行**，包含空行和注释。页面入口负责组合组件。交互状态放到对应的 Hook，计算逻辑和数据读写按职责拆分，工具专用代码留在工具目录内。

| 命令                    | 配置或脚本                                 | 检查范围                                          |
| ----------------------- | ------------------------------------------ | ------------------------------------------------- |
| `npm run lint:lines`    | [check-lines.mjs](scripts/check-lines.mjs) | `src/` 下的脚本、组件、样式和 HTML                |
| `npm run lint:eslint`   | `@mt-kit/eslint-config` 的 `REACT` 预设    | JS、TS、TSX、JSON 和工具间的依赖                  |
| `npm run lint:css`      | `@mt-kit/stylelint-config/react`           | CSS 与 CSS Modules，包括样式格式化                |
| `npm run lint:prettier` | `@mt-kit/prettier-config`                  | Markdown、HTML 和 YAML                            |
| `npm run typecheck`     | `@mt-kit/ts-config/base.json`              | Electron 主进程、预加载脚本、React 页面和构建配置 |

编辑器保存时，脚本和 JSON 交给 ESLint 修复，样式交给 Stylelint 修复。Prettier 配置在 [package.json](package.json) 中，Stylelint 也会读取这份配置。
