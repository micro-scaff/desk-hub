# DeskHub

桌面工具集散中心，持续增加各种常用工具。

## 本地运行

使用 Node.js 24 和 npm，在仓库根目录执行 `npm ci`，再运行 `npm run dev`。`npm run build` 执行类型检查并构建，`npm start` 运行构建结果。

在 Apple Silicon Mac 上运行 `npm run pack:mac` 生成 DMG，在 Windows x64 上运行 `npm run pack:win` 生成安装程序。产物位于 `release/`。

## 使用

- 默认截图快捷键为 macOS 的 `⌘ Shift 2` 和 Windows 的 `Alt Shift S`。首次在 macOS 截图时，按系统提示授予屏幕录制权限。框选后可直接编辑，按 Esc 取消。
- 图片转文字和证件照换底支持拖放、粘贴或打开本地图片。模型随程序分发，来源和许可见 [NOTICE](resources/models/NOTICE.txt)。
- 中国日历内置 2026、2027 年中国大陆放假调休安排，日程保存在应用用户数据目录。
- 设置中可以调整工具开关、截图快捷键、常驻行为和主题。默认主题色为 `#8050C7`。

### 截图与图片编辑

在「屏幕截图」页点击「打开图片」，或直接拖入、粘贴 PNG、JPG、WebP 图片。导入后默认选中整张图片，可拖动边框调整导出范围。换图成功会重置标注，换图失败会保留当前编辑内容。

- **标注**可选矩形、椭圆、箭头、画笔和文字。用色块切换标注颜色。
- **马赛克**会将拖框内的区域像素化。也可以使用旁边的「图片遮挡」，选好自定义图片后在原图上拖框。遮挡区域会先铺白底，再居中裁切素材填满，透明部分不会露出原图。
- **水印**支持文字和自定义图片。在弹窗内选择、拖入或粘贴图片可保留透明背景。可在预览中点击或拖动定位，调节大小、不透明度、旋转角度，或勾选「平铺水印」。按 Esc 只关闭弹窗。
- **撤销和重做**使用 `⌘/Ctrl + Z` 和 `⌘/Ctrl + Shift + Z`。复制、另存 PNG 和提取文字均使用带标注的选区，按原图像素输出。

## 项目结构

四个工具都在 `src/modules/` 下，各自维护页面和业务逻辑。`src/app/` 负责注册工具和协调跨工具操作。目录树按侧边栏顺序列出工具。

- 一个实现文件只导出一个成员，类型也单独计算。拆分后的文件使用默认导出，由同组的 `index.ts` 统一具名转出。仅供内部使用的辅助函数可以留在实现文件中。
- 例如[日历页面](src/modules/calendar/index.tsx)从 [services](src/modules/calendar/services/index.ts) 引入日程操作，从 [types](src/modules/calendar/types/index.ts) 引入类型。[读取](src/modules/calendar/services/readAppointments.ts)与[保存](src/modules/calendar/services/saveAppointment.ts)直接引用同组的校验函数，避免循环依赖。

- 页面入口 `index.tsx` 负责组合页面。各工具、设置页、应用外壳和公共组件都使用 `components/组件名/组件名.tsx`，专属样式放在同目录的 `组件名.module.css`。页面布局与页内共用样式留在页面目录。
- 页面从 `./components` 引入私有组件，从 `@/shared/components` 引入公共组件。可参考[日历组件入口](src/modules/calendar/components/index.ts)和[月视图](src/modules/calendar/components/MonthGrid/MonthGrid.tsx)。
- 页面内的 `hooks/` 维护交互状态，`services/` 处理数据读写和模型调用，`utils/` 放计算与转换函数。各页面按需创建这些目录。
- 多个页面实际复用的组件放在 `src/shared/components/`，公共 Hook 和工具函数分别放在 `src/shared/hooks/` 和 `src/shared/utils/`。

```text
desk-hub/
├── src/                                             # 应用源码
│   ├── modules/                                     # 四个独立工具，按侧边栏顺序排列
│   │   ├── screenshot/                              # 屏幕截图
│   │   │   ├── index.tsx                            # 截图、打开图片、拖放及粘贴入口
│   │   │   ├── components/
│   │   │   │   ├── index.ts                         # 统一导出截图组件
│   │   │   │   ├── Board/
│   │   │   │   │   ├── Board.tsx                    # 绘制画布与标注文字输入
│   │   │   │   │   └── Board.module.css
│   │   │   │   ├── CoverPicker/
│   │   │   │   │   └── CoverPicker.tsx              # 选择局部遮挡所用的自定义图片
│   │   │   │   ├── Editor/
│   │   │   │   │   ├── Editor.tsx                   # 组合画布、工具栏与标注状态
│   │   │   │   │   └── Editor.module.css
│   │   │   │   ├── Overlay/
│   │   │   │   │   ├── Overlay.tsx                  # 全屏框选窗口
│   │   │   │   │   └── Overlay.module.css
│   │   │   │   ├── Selection/
│   │   │   │   │   ├── Selection.tsx                # 选区边框、手柄与尺寸
│   │   │   │   │   └── Selection.module.css
│   │   │   │   ├── Toolbar/
│   │   │   │   │   ├── Toolbar.tsx                  # 撤销、重做、提取文字、复制与保存
│   │   │   │   │   └── Toolbar.module.css
│   │   │   │   ├── ToolPicker/
│   │   │   │   │   ├── ToolPicker.tsx               # 标注工具与颜色选择
│   │   │   │   │   └── ToolPicker.module.css
│   │   │   │   ├── WatermarkDialog/
│   │   │   │   │   ├── WatermarkDialog.tsx          # 水印预览与确认，取消时保留原图
│   │   │   │   │   └── WatermarkDialog.module.css
│   │   │   │   ├── WatermarkPreview/
│   │   │   │   │   ├── WatermarkPreview.tsx         # 按当前选区预览水印并拖动定位
│   │   │   │   │   └── WatermarkPreview.module.css
│   │   │   │   ├── WatermarkSliders/
│   │   │   │   │   ├── WatermarkSliders.tsx         # 调节大小、不透明度与旋转角度
│   │   │   │   │   └── WatermarkSliders.module.css
│   │   │   │   └── WatermarkSource/
│   │   │   │       ├── WatermarkSource.tsx          # 文字颜色和水印图片选择
│   │   │   │       └── WatermarkSource.module.css
│   │   │   ├── hooks/
│   │   │   │   ├── index.ts                         # 统一导出截图交互逻辑
│   │   │   │   ├── useAnnotationHistory.ts          # 标注历史与撤销重做
│   │   │   │   ├── useBoardDrag.ts                  # 指针事件与拖拽状态
│   │   │   │   ├── useEditorActions.ts              # 快捷键和选区导出
│   │   │   │   ├── useEditorImage.ts                # 加载图片与初始化选区
│   │   │   │   ├── useEditorNotice.ts               # 管理截图编辑器的操作提示
│   │   │   │   ├── useScreenshotSource.ts           # 导入、粘贴和截图，校验换图并释放旧地址
│   │   │   │   └── useWatermarkSource.ts            # 保留文字及图片草稿，处理异步换图
│   │   │   ├── types/                               # 截图交互类型
│   │   │   │   ├── index.ts                         # 统一导出截图交互类型
│   │   │   │   ├── IBoardControls.ts                # 画布与拖拽共享的状态及回调
│   │   │   │   ├── IToolPickerProps.ts              # 标注工具及颜色选择器参数
│   │   │   │   └── TOutput.ts                       # 选区输出方式
│   │   │   ├── utils/
│   │   │   │   ├── drawing/                         # 画布绘制与裁剪
│   │   │   │   │   ├── index.ts                     # 统一导出画布绘制与裁剪
│   │   │   │   │   ├── cropImage.ts                 # 裁出带标注的选区图片
│   │   │   │   │   ├── IShape.ts                    # 单条标注的几何与样式信息
│   │   │   │   │   ├── IWatermark.ts                # 水印内容、样式和相对位置
│   │   │   │   │   ├── paint.ts                     # 重绘图形、文字和马赛克
│   │   │   │   │   ├── paintCover.ts                # 为局部遮挡铺底并居中裁剪自定义图片
│   │   │   │   │   ├── paintWatermark.ts            # 在原图选区内绘制单枚或平铺水印
│   │   │   │   │   ├── TAnnotation.ts               # 标注历史中的绘图或水印记录
│   │   │   │   │   ├── TDrawingTool.ts              # 标注工具类型
│   │   │   │   │   └── validateSource.ts            # 校验编辑器及标注素材的格式
│   │   │   │   ├── drag/                            # 选区拖拽和标注轨迹
│   │   │   │   │   ├── index.ts                     # 统一导出选区拖拽和标注轨迹
│   │   │   │   │   ├── beginDrag.ts                 # 根据落点和工具确定拖拽行为
│   │   │   │   │   ├── extendMark.ts                # 追加笔迹或更新图形端点
│   │   │   │   │   ├── selectionAt.ts               # 计算移动或缩放后的选区
│   │   │   │   │   └── TDrag.ts                     # 拖拽动作及其初始状态
│   │   │   │   └── geometry/                        # 坐标与几何计算
│   │   │   │       ├── index.ts                     # 统一导出坐标与几何计算
│   │   │   │       ├── clamp.ts                     # 限制数值范围
│   │   │   │       ├── imageBounds.ts               # 计算原图的完整边界
│   │   │   │       ├── IPoint.ts                    # 原图像素坐标
│   │   │   │       ├── IRect.ts                     # 原图矩形范围
│   │   │   │       ├── rectangle.ts                 # 按两个端点构造选区
│   │   │   │       ├── resize.ts                    # 按手柄方向调整选区
│   │   │   │       └── toPoint.ts                   # 将指针坐标映射到原图像素
│   │   │   ├── main/                                # 截图主进程与多屏管理
│   │   │   │   ├── index.ts                         # 截图调度、超时取消与主窗口恢复
│   │   │   │   ├── screens/                         # 屏幕采集与权限
│   │   │   │   │   ├── index.ts                     # 统一导出屏幕采集与权限
│   │   │   │   │   ├── IScreenImage.ts              # 显示器与原始截图的对应关系
│   │   │   │   │   ├── needsPermission.ts           # 判断是否需要屏幕录制权限
│   │   │   │   │   ├── readScreens.ts               # 按物理分辨率采集画面并处理超时
│   │   │   │   │   ├── requestPermission.ts         # 引导用户打开屏幕录制权限设置
│   │   │   │   │   └── watchDisplays.ts             # 监听显示器增减与尺寸变化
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
│   │   │       └── regions/                         # 文字区域检测与排序
│   │   │           ├── index.ts                     # 统一导出文字区域检测与排序
│   │   │           ├── cropText.ts                  # 按原图位置裁剪并旋转识别区域
│   │   │           ├── IRawImage.ts                 # 解码后的图像数据与像素格式
│   │   │           ├── isVertical.ts                # 根据文字框宽高判断阅读方向
│   │   │           ├── lineGroups.ts                # 对文字区域分行并按阅读顺序排列
│   │   │           └── textRegions.ts               # 查找文字连通区域并补齐边缘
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
│   │   │   │   ├── index.ts                         # 统一导出日程服务
│   │   │   │   ├── isAppointment.ts                 # 校验日期、时间和日程字段
│   │   │   │   ├── newAppointment.ts                # 创建带唯一编号的日程草稿
│   │   │   │   ├── readAppointments.ts              # 读取日程并检查重复编号
│   │   │   │   └── saveAppointment.ts               # 校验并写入增删改后的日程列表
│   │   │   ├── utils/
│   │   │   │   ├── index.ts                         # 统一导出日期计算
│   │   │   │   ├── chinaToday.ts                    # 按北京时间计算今天的日期
│   │   │   │   ├── dateRange.ts                     # 日历和日程支持的日期范围
│   │   │   │   ├── monthGrid.ts                     # 构建月历并标记农历、节气与调休
│   │   │   │   ├── solarDate.ts                     # 将日期字符串转为公历日期
│   │   │   │   └── titleLimit.ts                    # 新增和编辑日程的标题长度上限
│   │   │   ├── data/
│   │   │   │   └── holidays.ts                      # 年度放假调休安排
│   │   │   ├── types/
│   │   │   │   ├── index.ts                         # 统一导出日历类型
│   │   │   │   ├── lunar-javascript.d.ts            # 农历库类型声明
│   │   │   │   ├── IAppointment.ts                  # 日程存储字段
│   │   │   │   ├── ICalendarDay.ts                  # 月视图与日程侧栏共用的日期信息
│   │   │   │   └── IEditor.ts                       # 日程编辑动作与当前草稿
│   │   │   └── calendar.module.css                  # 日历布局、调休状态与共用样式
│   │   └── id-photo/                                # 证件照换底
│   │       ├── index.tsx                            # 导入、预览与导出证件照
│   │       ├── components/
│   │       │   ├── index.ts                         # 统一导出证件照组件及默认底色
│   │       │   └── PortraitControls/
│   │       │       ├── PortraitControls.tsx         # 底色、格式和缩放控件
│   │       │       ├── defaultColor.ts              # 默认照片底色，独立于应用主题色
│   │       │       └── PortraitControls.module.css
│   │       ├── hooks/
│   │       │   └── usePortrait.ts                   # 人像提取、预览与资源释放
│   │       ├── services/
│   │       │   └── engine.ts                        # MODNet 人像分割
│   │       ├── utils/
│   │       │   ├── index.ts                         # 统一导出人像处理
│   │       │   ├── composite.ts                     # 导出时合成底色和人像
│   │       │   └── separatePortrait.ts              # 根据灰度蒙版生成人像透明通道
│   │       └── id-photo.module.css                  # 提取人像时的页面加载状态
│   ├── app/                                         # 应用启动与工具间协作
│   │   ├── main/                                    # Electron 主进程及图像处理进程入口
│   │   │   ├── index.ts                             # 启动应用与连接各项系统服务
│   │   │   ├── windows/                             # 窗口创建和加载
│   │   │   │   ├── index.ts                         # 统一导出窗口创建和加载
│   │   │   │   ├── createMainWindow.ts              # 创建主窗口并处理关闭与常驻行为
│   │   │   │   ├── createNavigation.ts              # 页面就绪后投递跳转和截图识别请求
│   │   │   │   ├── createOverlay.ts                 # 按显示器边界创建截图浮层
│   │   │   │   ├── loadWindow.ts                    # 加载开发或生产入口并限制窗口导航
│   │   │   │   └── webPreferences.ts                # 主窗口和浮层的预加载与隔离配置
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
│   │   ├── images/                                  # 系统图片操作
│   │   │   ├── index.ts                             # 统一导出系统图片操作
│   │   │   ├── registerImageIo.ts                   # 注册剪贴板与保存对话框操作
│   │   │   └── validateImage.ts                     # 检查输入图片的字节大小
│   │   └── storage/                                 # 本地数据读写
│   │       ├── index.ts                             # 统一导出本地数据读写
│   │       ├── pathFor.ts                           # 区分全局设置与各工具的数据路径
│   │       ├── readData.ts                          # 读取并解析本地存档
│   │       ├── TDataKey.ts                          # 可持久化的数据类别
│   │       └── writeData.ts                         # 先写临时文件再替换原存档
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
│   │   │   └── image/                               # 公共图像处理
│   │   │       ├── index.ts                         # 统一导出公共图像处理
│   │   │       ├── canvasBytes.ts                   # 将画布编码为 PNG 或 JPG
│   │   │       ├── decodeImage.ts                   # 解码图片并检查像素上限
│   │   │       ├── describeError.ts                 # 提取便于展示的错误信息
│   │   │       ├── getCanvasContext.ts              # 获取并检查二维绘图上下文
│   │   │       └── IImageInput.ts                   # 导入图片的二进制数据和名称
│   │   ├── contracts/
│   │   │   └── tools/                               # 工具标识与名称
│   │   │       ├── index.ts                         # 统一导出工具标识与名称
│   │   │       ├── toolIds.ts                       # 侧边栏与托盘共用的工具顺序
│   │   │       ├── toolNames.ts                     # 工具标识与中文名称
│   │   │       ├── TPage.ts                         # 工具页面与设置页标识
│   │   │       └── TToolId.ts                       # 根据工具名称表推导的工具标识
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
│   │   ├── schema/                                  # 设置校验与默认值
│   │   │   ├── index.ts                             # 统一导出设置校验与默认值
│   │   │   ├── defaultSettings.ts                   # 按系统初始化快捷键和工具开关
│   │   │   ├── ISettings.ts                         # 主进程和页面间的设置结构
│   │   │   ├── normalizeShortcut.ts                 # 校验快捷键并统一修饰键顺序
│   │   │   └── parseSettings.ts                     # 读取有效字段并补齐默认值
│   │   └── Settings.module.css
│   └── theme/                                       # 主题系统
│       ├── defaults/                                # 主题预设与颜色校验
│       │   ├── index.ts                             # 统一导出主题预设与颜色校验
│       │   ├── defaultAppearance.ts                 # 默认显示模式与主题色
│       │   ├── isHex.ts                             # 校验六位十六进制色值
│       │   └── presets.ts                           # 预设主题色，首项为 #8050C7
│       ├── apply.ts                                 # 应用主题模式、主色与按钮文字色
│       └── tokens.css                               # 明暗模式变量与全局基础样式
├── scripts/
│   └── check-lines.mjs                              # 检查源码文件行数
├── tests/                                           # Node 内置回归测试
│   ├── app.test.mjs                                 # 设置校验与启动时的页面跳转
│   ├── calendar.test.mjs                            # 日历边界、时区与日程增删改
│   ├── ocr.test.mjs                                 # 识别框分组、裁剪和阅读方向
│   ├── portrait.test.mjs                            # 人像蒙版、换底合成和取消任务
│   ├── register.mjs                                 # 为 Node 测试解析源码别名与 TypeScript 扩展名
│   ├── screenshot.test.mjs                          # 截图选区、坐标换算与自定义图片遮挡
│   └── watermark.test.mjs                           # 文字和图片水印的布局、旋转与裁剪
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
├── eslint.config.mjs                                # React 代码规范、单导出与模块依赖边界检查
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
- **本地数据**由 [本地存储模块](src/platform/storage/index.ts) 分开保存。应用用户数据目录下的 `settings.json` 存放全局设置，`modules/calendar/data.json` 存放日程。

新增工具时，在 `src/modules/` 下创建工具目录，在 [toolNames.ts](src/shared/contracts/tools/toolNames.ts) 声明标识和名称，再到 [tools.tsx](src/app/registry/tools.tsx) 注册图标、按需加载的页面和所需回调。

## 代码检查

项目使用 [micro-tools 的 packages-dev](https://github.com/micro-scaff/micro-tools/tree/main/packages-dev) 发布的四个配置包。运行 `npm run lint` 检查文件行数、脚本、样式和文档，`npm run lint:fix` 自动修复格式并重新检查行数。类型检查可通过 `npm run typecheck` 单独执行。

`src/` 内单个源码文件的上限为 **200 行**，包含空行和注释。使用中文注释说明关键约束和边界情况。`deskhub/singleExport` 检查实现文件的导出数量，允许在 `index.ts` 中集中转出，跳过 `.d.ts` 声明文件。

`@/*` 在 [tsconfig.json](tsconfig.json) 中直接映射到 `./src/*`，与 [Electron Vite 配置](electron.vite.config.ts) 的别名保持一致。

| 命令                    | 配置或脚本                                 | 检查范围                                          |
| ----------------------- | ------------------------------------------ | ------------------------------------------------- |
| `npm test`              | [tests](tests/register.mjs)                | 主窗口和四个工具的业务回归测试                    |
| `npm run lint:lines`    | [check-lines.mjs](scripts/check-lines.mjs) | `src/` 下的脚本、组件、样式和 HTML                |
| `npm run lint:eslint`   | `@mt-kit/eslint-config` 的 `REACT` 预设    | JS、TS、TSX、JSON、单文件导出数量和模块边界       |
| `npm run lint:css`      | `@mt-kit/stylelint-config/react`           | CSS 与 CSS Modules，包括样式格式化                |
| `npm run lint:prettier` | `@mt-kit/prettier-config`                  | Markdown、HTML 和 YAML                            |
| `npm run typecheck`     | `@mt-kit/ts-config/base.json`              | Electron 主进程、预加载脚本、React 页面和构建配置 |

编辑器保存时，脚本和 JSON 交给 ESLint 修复，样式交给 Stylelint 修复。Prettier 配置在 [package.json](package.json) 中，Stylelint 也会读取这份配置。
