# DeskHub

面向 Apple Silicon Mac、Windows x64 和 Windows x86（32 位）的桌面办公工具箱。截图、图片、文档和文字在本地处理。

## 本地运行与构建

使用 Node.js 24 和 npm。macOS 开发与构建还需要带 macOS 14 或更新 SDK 的 Xcode Command Line Tools，用于编译 Fn 全局快捷键和原生取屏模块。以下命令均在仓库根目录执行。

### 初始化项目

首次使用项目或 `package-lock.json` 更新后，运行初始化命令安装锁定的依赖和 Electron 运行时。

```sh
npm run boot
```

### 开发运行

```sh
npm run dev
```

启动 Electron 应用，界面代码支持热更新。macOS 下，开发和预览命令会在 `node_modules/.cache/` 中生成并复用 `DeskHub.app`，让程序坞显示 DeskHub 的名称和图标。更新 `resources/icon.png` 后，完全退出并重新启动应用即可生效。

### 构建与本地预览

```sh
npm run build
npm start
```

`npm run build` 先执行 TypeScript 类型检查，再将构建结果写入 `out/`。构建成功后，运行 `npm start` 启动已构建的应用。

### 生成安装包

先在构建机上执行 `npm ci`。Windows 安装包可以在 Mac 或 Windows 上构建，每条打包命令都会先执行类型检查和编译。

| 命令                                         | 目标平台          | 输出                                          |
| -------------------------------------------- | ----------------- | --------------------------------------------- |
| `npm run pack:win` 或 `npm run pack:win:all` | Windows 10 和 11  | `release/windows/DeskHub-*-Windows-10-11.exe` |
| `npm run pack:win7`                          | Windows 7 SP1     | `release/win7/DeskHub-*-Windows-7-SP1.exe`    |
| `npm run pack:mac`                           | Apple Silicon Mac | `release/*.dmg`                               |

两个 Windows 离线安装包各自包含 32 位和 64 位程序。用户只需按 Windows 版本下载，安装器会自动识别系统位数，仅安装匹配的程序。分发时请使用上表中的文件。旧构建可能在 `release/` 根目录留下 `DeskHub Setup 1.0.0.exe` 等文件，其中可能缺少 Windows 版 `sharp`。请将这些旧包和配套的 `.blockmap` 移到 `release-archive/` 单独保存。

开发时仍可分别构建 64 位或 32 位安装包。运行 `npm run pack:win64`、`npm run pack:win32`、`npm run pack:win7:64` 或 `npm run pack:win7:32`，输出目录依次为 `release/win64/`、`release/win32/`、`release/win7/x64/` 和 `release/win7/ia32/`。

首次构建需要联网下载依赖和 Electron 运行时。Windows 打包脚本在临时目录里按架构依次安装锁定的依赖，分别检查程序、原生模块和 DLL 的实际架构，并核对本地推理所需的文件。两套程序都通过检查后，NSIS 才会把它们打进同一个安装包。

发行包内置独立的 LibreOffice，用户无需另行安装。打包时由 [scripts/office](scripts/office) 下载对应发行文件到 `.cache/libreoffice/`，每次校验 SHA-256 后展开到应用资源目录 `office/`。macOS 使用系统磁盘工具，Windows 使用 MSI 管理映像，按实际架构将随附的 Visual C++ 运行库和字体放入应用私有目录。若在 Mac 上交叉构建 Windows 包，需先安装提供 `msiextract` 的 `msitools`。在目标系统上打包时，脚本还会用内置程序实际转换 Word 和 PPT 样例，检查页数和文字。

开发和预览也只用内置 LibreOffice。`npm run dev` 和 `npm start` 首次启动时准备同版本的引擎，后续复用 `.cache/office-runtime/`。如准备失败，可执行 `node scripts/office/development.mjs` 单独重试。

Apple Silicon 和常规 Windows x64 使用 LibreOffice 26.8.3，常规 Windows 32 位使用 25.8.7，Win7 SP1 使用 25.2.7。旧版只建议处理可信文件。更新引擎时同步更新 [发行信息与校验值](scripts/office/release.mjs)。原始许可文件随程序保留，`office/NOTICE.txt` 中提供对应版本源码地址。参见 [LibreOffice 许可](https://www.libreoffice.org/licenses/)。

文字识别和证件照抠图均可离线使用。Apple Silicon Mac 支持 macOS 12 及以上。macOS 12 至 13.3、普通 Windows 32 位版和 Win7 兼容版直接使用随包提供的单线程 WebAssembly。macOS 13.4 及以上和普通 Windows x64 版优先使用原生 ONNX Runtime，原生模块加载失败时自动切换到 WebAssembly。兼容模式可能较慢，模型文件损坏等错误仍会正常报告。

### GitHub 自动发布

每次推送到 `main` 时，[发布工作流](.github/workflows/release.yml) 会自动测试和打包。本地 `git commit` 不会触发构建。一次推送包含多个提交时，只为最后一个提交生成一份 Release。标题使用 `DeskHub` 和 `package.json` 中的版本号，例如 `DeskHub 1.0.0`。同一版本的多次构建通过 Git 标签 `build-运行编号-提交短哈希` 区分。

在 [Actions](https://github.com/micro-scaff/desk-hub/actions/workflows/release.yml) 查看进度和错误日志，也可以选择 `main` 手动运行。两个平台都成功且安装包齐全后，工作流会公开发布到 [Releases](https://github.com/micro-scaff/desk-hub/releases)。展开 **Assets**，按系统选择 Windows 10 和 11、Windows 7 SP1 或 macOS Apple Silicon 安装包。

仓库需要启用 GitHub Actions，并允许发布任务使用内置的 `GITHUB_TOKEN` 写入仓库内容（`contents: write`）。构建任务只需要读取权限。

### Windows 7 兼容版

Windows 7 SP1 用户请下载「Windows 7 SP1」安装包。普通 Windows 包使用 Electron 42，安装器会在卸载已有版本之前检查系统，低于 Windows 10 时停止安装。静默安装时返回退出码 `1150`。

Windows 10/11 N 版的 64 位用户如果在文档转换时遇到 `mfplat.dll`、`mfplay.dll` 或 `mfreadwrite.dll` 缺失，请按[微软的说明](https://support.microsoft.com/en-us/windows/experience/platform-variants/media-feature-pack-for-windows-10-11-n-february-2023)添加可选功能“媒体功能包”并重启。这些系统组件由内置 LibreOffice 调用，无需另装 Office 软件。

Win7 版的图片处理和文档转换仍需系统提供通用 C 运行库。若提示缺少 `api-ms-win-crt-*.dll`，请在 Win7 SP1 上通过 Windows Update 安装[微软通用 C 运行库更新 KB2999226](https://support.microsoft.com/en-us/servicing/os/windows/2020/04/update-for-universal-c-runtime-in-windows)。

兼容版由现代构建机执行 `npm run build:win7`，将代码编译到 `dist/win7/`。打包时使用 `scripts/win7/` 下的独立锁文件，校验原生模块架构和最低 Windows 子系统版本。[Electron 22.3.27 已停止维护](https://releases.electronjs.org/release/v22.3.27)，兼容版仅建议在必须使用 Win7 时处理可信的本地文件。

## 使用

点击左上角的 DeskHub 标志返回首页，即「全部」列表中第一个已启用的工具（默认是「屏幕截图」）。调整收藏顺序不会改变首页。点击「设置」标题左侧的返回箭头可回到刚才使用的工具。若该工具已停用，则返回首页。

侧边栏底部可直接展开或收起工具名称，也可在「设置 → 外观 → 侧边栏显示方式」中选择「仅图标」或「图标 + 名称」，切换后立即生效并自动保存。默认使用「仅图标」，悬停或用键盘聚焦图标可查看工具名。选择「图标 + 名称」后，侧边栏会展开，在图标右侧显示工具名。

侧边栏默认收藏「屏幕截图」「滚动截图」和「图片转文字」。点击「全部」（展开时为「全部工具」）按分类浏览工具，点名称打开工具，点星标收藏或取消收藏。面板会保持打开，方便连续操作。

在「全部 → 已收藏」中点上下箭头调整顺序，可点底部的「撤销」恢复上一步。取消所有收藏后，点侧栏的加号可重新添加。工具的启用状态仍在「设置 → 工具管理」中调整。停用后，工具从「全部」、侧栏和托盘中隐藏，重新启用后恢复原收藏位置。

按 `⌘ K`（Windows 上按 `Ctrl K`）打开搜索框，输入工具名、分类或英文标识（如 OCR）查找已启用的工具。也可以搜索「长截图」「识别文字」「备忘录」等常用说法。用 ↑ 和 ↓ 进入结果列表，用方向键选择工具，按 Home 或 End 跳到首尾，按 Enter 打开，按 Esc 关闭面板。若已将这组快捷键用于截图，搜索时再加按 Shift。

| 分类       | 工具                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| 截图与识别 | 屏幕截图、滚动截图、图片转文字                                                                                            |
| 图片处理   | 证件照制作、身份证排版、批量加水印、图片拼接、扫描件优化、签名提取                                                        |
| 文档处理   | Word 转 PDF、Word 转图片、PPT 转图片、图片转 PDF、PDF 合并、PDF 拆分、PDF 加水印、PDF 提取文字、PDF 转 Word、PDF 转 Excel |
| 文字与文件 | 批量重命名、文字格式清理、信息提取、敏感信息脱敏、身份证信息校验                                                          |
| 日常办公   | 日历、桌面便签、待办事项                                                                                                  |
| 桌面美化   | 桌面宠物                                                                                                                  |

- 默认截图快捷键为 macOS 的 `⌘ Shift 2` 和 Windows 的 `Alt Shift S`。首次在 macOS 截图时，按系统提示授予屏幕录制权限。框选后可直接编辑，按 Esc 取消。
- 在「设置 → 通用 → 截图快捷键」点击当前按键即可录制，按 Esc 取消。也可以点「手动设置」选择修饰键和主键。普通单键可能影响其他应用输入，需确认后才会启用。注册失败时保留原快捷键。
- 在「设置 → 通用 → 刷新截图快捷键」可以录制、手动设置或恢复默认的 `F5`。此键仅在普通截图浮层内生效，不能与唤起截图或已有编辑操作冲突。旧配置若已用 `F5` 唤起截图，刷新键会自动使用 `F6`。
- 在 Mac 上可直接点「手动设置 → Fn + 2 → 应用」。按住 Fn 再按数字行的 2 即可截图。该组合与 F2、单独的数字 2 和数字小键盘的 2 分开处理。Fn 可搭配字母、数字行和常用标点。将含 Fn 的设置导入 Windows 时保留本机快捷键。
- 图片转文字和证件照制作支持拖放、粘贴或打开本地图片。模型随程序分发，来源和许可见 [NOTICE](resources/models/NOTICE.txt)。
- 日历内置 2026、2027 年中国大陆放假调休安排，日程保存在应用用户数据目录。
- 设置中可以调整工具开关、截图快捷键、常驻行为和主题。默认主题色为 `#8050C7`。发现新版本后，设置图标旁会显示圆点，可在「设置 → 关于」查看版本并前往下载。
- 安装 DeskHub 后，可在「设置 → 通用 → 开机启动」开启或关闭自动启动。默认关闭。开启后，下次登录系统时 DeskHub 会常驻 macOS 菜单栏或 Windows 系统托盘，不弹出主窗口。点击「打开 DeskHub」即可进入主界面。此开关只对本机生效，不随 CSV 迁移。

### 换机与 CSV 数据迁移

1. 在原电脑打开「设置 → 数据迁移」，点击「导出 CSV」。DeskHub 会将已保存的待办、日程、便签、应用设置和已有的宠物档案写入一个文件。
2. 把文件复制到新电脑，在同一位置点击「导入 CSV」。核对预览中的新增、更新和相同数量，勾选需要的类别后点击「确认导入」。
3. 导入后所选工具会重新载入数据。迁移前请保存草稿，关闭需要更新的桌面便签。此功能用于手动迁移，两台电脑之间不会自动传输数据。

待办、日程和便签按编号合并。同编号以文件中的内容为准，本机独有条目保留，删除操作不会传播。选中的应用设置、宠物档案会整体替换。文件中的截图快捷键与当前系统不兼容时，保留本机快捷键。

CSV 保存 Markdown 原文和图片相对路径，图片文件需单独复制。在两台电脑的「设置 → 数据迁移」中点击「打开图片目录」，将原电脑的图片复制到新电脑的对应目录。遇到同名文件请先核对内容，避免覆盖。导入旧版 CSV 时，缺省的日程副标题和待办描述会沿用本机内容。

侧栏收藏及顺序、标注调色板、各工具笔色和笔尖随设置一起迁移。旧 CSV 缺少收藏或标注设置时保留对应的本机值，文件中明确保存的空收藏列表会清空本机收藏。截图历史、贴图组、保存目录和自动保存规则只在本机保留。

请使用 DeskHub 导出的 UTF-8 CSV 原文件（最大 32 MB）。文件包含明文数据，建议妥善保管，避免用表格软件重新保存后改变编号、时间或换行。导入前会在应用用户数据目录下保存一份 `backups/before-import.csv`，仅保留最近一次。可通过「导入 CSV」重新合并该备份，导入后新增的条目仍会保留。

### 截图与图片编辑

在「屏幕截图」首页点击「新建白板」「截图历史」或「贴图管理」可展开对应面板，再次点击即可收起。首页可直接开始截图，也可以点击导入区选择图片，或拖入、粘贴 PNG、JPG、WebP 图片。编辑时可直接点击顶部的按钮换图、打开白板、查看历史或管理贴图。换图成功会重置标注，换图失败会保留当前编辑内容。

普通截图、滚动截图和全局快捷键截图共用平铺工具栏。主窗口顶部提供识别、贴图、导出、保存和复制操作，第二行放置标注工具。全局截图框选后，工具栏跟随选区。悬停可查看按钮用途，聚焦标注栏后可以按左右方向键移动焦点。

普通图片与白板默认显示整图。底栏可切换「适宽」「整图」或逐级缩放，点击百分比回到 100%。缩放只影响预览，导出使用原图像素。

- **截图时隐藏主窗口**在「设置 → 截屏与贴图」中开启后，普通截图会显示 DeskHub 主窗口背后的内容。此选项默认关闭，仅保存在本机。滚动截图始终收起主窗口。
- **截图选项**点击「开始截图」旁的箭头，可以设定 0 至 60 秒倒计时、固定尺寸或重复上次确认的选区。重复选区会重新获取屏幕画面。显示器布局变化后需要重新框选。
- **精确框选**方向键移动十字光标，每次 1 像素。按住 Shift 加速到 10 像素，用 Enter 或空格先后确定两个端点。点击选区尺寸可更改宽高、锚点和比例。切换 px 和 DIP 只改变读数。点击刷新按钮或按刷新快捷键（默认 F5）可更新当前屏幕，已有标注时先确认。
- **白板**可自定尺寸、背景色或选择透明背景。透明区域的棋盘格只用于预览。
- **绘制**直接点击形状、线条、画笔、文字或遮挡工具，在下方调整当前工具的属性。Shift 可约束正方形和正圆。折线单击添加节点，双击或 Enter 完成。文字双击编辑，Shift + Enter 换行。序号、放大镜、箭头方向、虚线、文字背景与描边均可调整。
- **裁剪**默认导出整张图片。点击「裁剪」后拖出选区，拖动内部移动选区，拖动边缘手柄调整尺寸。点击底栏「取消裁剪」恢复整图。
- **编辑**主窗口默认使用「选中标注」，可单击或框选标注。套索和水印可从标注栏直接使用。普通截图和截屏浮层还可选中「放大镜」后拖动，绘制局部放大标注。框选与套索按对象中心判断。选中单个对象后可在属性栏修改样式，非线条标注可旋转。多选后可以一起移动、用 `⌘/Ctrl + D` 复制或按 Delete 删除。橡皮擦只擦除标注层。
- **配色**可为各工具分别记住颜色，滚轮调整透明度，拖动色块排序。可设置 1 至 5 个常用笔尖，调色板支持 JSON 导出与预览导入。
- **马赛克**会将拖框内的区域像素化。也可以使用旁边的「图片遮挡」，选好自定义图片后在原图上拖框。遮挡区域会先铺白底，再居中裁切素材填满，透明部分不会露出原图。
- **水印**支持文字和自定义图片。在弹窗内选择、拖入或粘贴图片可保留透明背景。可在预览中点击或拖动定位，调节大小、不透明度、旋转角度，或勾选「平铺水印」。按 Esc 只关闭弹窗。
- **清空标注**点击重做旁的清扫按钮，保留原图和选区。可一次撤销恢复全部标注。清空后请检查敏感内容是否重新可见。
- **清空图片**点击「屏幕截图」顶部的「清空画板」或「滚动截图」顶部的「清空长图」。确认后移除当前图片、选区、全部标注和编辑历史，返回开始页。此操作无法撤销，已保存的文件、剪贴板、截图历史和桌面贴图不受影响。
- **撤销和重做**使用 `⌘/Ctrl + Z` 和 `⌘/Ctrl + Shift + Z`，保留最近 150 步。

### 截图保存、历史与识别

- **保存目录**默认为系统「图片」文件夹下的 `desk-hub`，首次保存或打开时自动创建。在「设置 → 截屏与贴图 → 截图保存目录」中可打开、更改或恢复默认目录。此前指定的自定义目录会保留。
- **图片命名**按本地时间生成 14 位文件名 `yyyyMMddHHmmss`，例如 `20261217183001.png`。同名时顺延到下一个可用秒。图片另存为会预填目录和文件名，仍可自行修改。批量水印 ZIP 内的图片也按此格式命名。
- **导出**按 Enter 复制，`⌘/Ctrl + S` 另存 PNG，`⌘/Ctrl + Shift + S` 快速保存。快存目录不可用时打开另存为。点击「导出样式」预览圆角、边框、阴影和留白，应用后复制、保存和贴图使用同一张成图。
- **自动保存**在「设置 → 截屏与贴图」中可为复制、贴图和提取文字分别开启，无需先选择目录。Windows 可启用「配合 Listary 保存」，另存时暂时隐藏浮层或当前贴图。
- **历史**默认只在本次运行中保留。开启「退出后保留截图历史」后，后续成图保存在用户数据目录的 `modules/screenshot/history/`，按保留天数清理。历史总量上限为 24 条、128 MiB。关闭保留后，已有磁盘记录可在「历史」中清空。清空不会删除另存或自动保存的图片。
- **可编辑副本**点击工具栏上的「副本」并确认。它会保留选区底图和与选区相交的完整标注，可能包含遮挡前的信息、图片素材和跨出选区的内容。副本仅在本次运行中可用，退出后清除。要分享请使用导出的 PNG。
- **本地识别**提取文字和「识别二维码 / 条形码」使用带标注的可见选区，忽略装饰边框。识码器随包提供，支持 QR、EAN-13、Code 128 等。结果可复制，网页链接需点击并确认后才在默认浏览器打开。

### 桌面贴图

框选后点击图钉「钉在桌面」，或在截图编辑器中按 `⌘/Ctrl + P` 或 `F3`。屏幕截图尽量贴在原选区位置，导入图片和滚动长图居中显示。可以同时打开多张贴图，每张独立置顶。

图片贴到桌面后，工具条会常驻。点击画笔或按 `E` 可在原窗口内继续标注，拖动「贴图标注」标题栏可移动窗口。小图会临时扩大编辑区域。点击「完成」把本次标注合并到贴图，点击「取消」丢弃本次修改。编辑中可以直接复制或另存带标注的原分辨率图片。旋转会先应用当前标注，之后可按 `⌘/Ctrl + Z` 分步撤销旋转和标注。

| 操作                        | 效果                                                          |
| --------------------------- | ------------------------------------------------------------- |
| 按住图片拖动                | 移动贴图                                                      |
| 滚轮或触控板上下滑动        | 围绕光标缩放                                                  |
| `Shift` + 滚轮              | 调整窗口不透明度，范围为 20% 至 100%                          |
| `T`                         | 取消或恢复置顶                                                |
| `E` / `R`                   | 打开图片标注 / 顺时针旋转 90°                                 |
| `0` / `1`                   | 还原初始大小和不透明度 / 按原图大小显示，超大图会限制窗口尺寸 |
| `⌘/Ctrl + C` / `⌘/Ctrl + S` | 复制或保存带标注的原分辨率 PNG                                |
| 双击图片或按 `Esc`          | 关闭当前贴图                                                  |

也可从托盘或「屏幕截图 → 贴图」直接粘贴图片、文字、文件或颜色。普通文件显示为卡片。网页图片优先使用浏览器提供的图片内容。只有地址时需确认来源，仅接受公网 IPv4 HTTPS 图片直链，最大 20 MB，不跟随重定向。

右键打开完整菜单。裁剪、旋转、镜像、灰度和反色影响导出，可撤销或还原。缩放、窗口透明度、全图或局部缩略和透明区域的预览背景只影响显示。输入宽高或百分比可调整窗口尺寸。可从图中取色并把色卡加入调色板。

按住 `⌘/Ctrl` 点选多张贴图，也可在「贴图管理」里多选、批量移动、调整透明度或临时用 Solo 只看选中的贴图。选择贴图后输入组名，点击「选中项建组」即可创建新组。「保存组」在本机 `modules/screenshot/pin-groups/` 保存成图、卡片内容和布局。未保存的贴图退出后清除。

### 滚动截图

在「滚动截图」里框选正文，避开页眉、导航等固定区域。回到原窗口手动连续向下滚动，每次约半页（选区高度的一半）。若提示「画面未对齐」，先向上回滚半页，看到已截区域或向下提示后再继续下滚。经过已截区域时不会重复拼接，越过原来的末尾后高度会继续增加。

点击「完成」会检查最后一屏。如果末屏未对齐，可以回滚补截，或再次点击「完成」仅保留已拼接部分。满 3 分钟后自动保留已拼接部分。遇到大段空白、重复图案或动态画面时，建议检查拼接位置。

长图默认适宽，从顶部开始显示。滚动时工具栏和底栏保持可见。使用底栏的「＋」「－」缩放预览，点击百分比恢复到 100%。点击「整图」可查看全貌，点击「适宽」返回长图顶部。取消重新截图时会保留上一张图及标注。

### 图片处理与打印

- **证件照制作**支持换底、缩放和移动。可选一寸、二寸、小二寸、原始尺寸或自定义像素，保存为 PNG、JPG 或六寸排版 PDF。
- **身份证排版**先裁去证件四周多余的背景，再按正反面顺序导入，生成 A4 版面。打印时选择实际大小。
- **批量加水印**可复用文字或图片水印，多图结果导出为 ZIP。**图片拼接**支持横排、竖排和网格布局。
- **签名提取**可调整笔迹和背景分离效果，导出透明 PNG。

### 扫描件优化

1. 拖入、粘贴或选择文档照片。每张照片尽量拍全一张平整纸的四角，纸张与桌面有色差时更容易识别。
2. 工具自动裁去纸外背景并拉正透视。切换「原图」「裁剪」「扫描效果」检查结果。在「裁剪」中可拖动四角或用方向键微调。无法可靠判断边缘时保留整图。对已裁好的文件可关闭自动裁纸。
3. 默认使用「彩色增强」，可调去阴影、背景提白和清晰度，保留红章、彩色批注等内容。也可切换原色、灰度、黑白模式。角度、裁剪范围分别按页保存，可把增强设置应用到所有页面。
4. 调整页面顺序后导出 PNG、JPG 或 PDF。多张图片会打包为 ZIP，PDF 使用横向或纵向 A4 按比例合并。单批最多 100 页，编码后的图片合计不超过 120 MB。

### 文档处理

- **Word 转 PDF、Word 转图片**接受 DOC、DOCX，**PPT 转图片**接受 PPT、PPTX。可以批量拖入，单份最大 100 MB。先预览排版，选择当前文档并输入页码，如 `1-3,5`，留空则导出全部。转换只使用临时副本，结束或取消时清理。受密码保护的文档请先解密。
- 图片可选 PNG 或 JPG，标准、高清、超清的长边分别为 1600、2400、3840 像素。逐页导出时文件名带原页码，长图按每份文档等宽拼接，超过画布上限时自动缩小。单个结果直接另存，多个结果可打包 ZIP 或选文件夹。同名文件自动加序号。ZIP 内容达到 240 MB 时请使用文件夹。
- 幻灯片按静态页面输出，不包含动画和音视频。缺少原字体、复杂图表或特殊排版可能造成差异，请核对预览。转换只使用 DeskHub 内置的 LibreOffice，文件缺失时请修复安装。
- 图片转 PDF 和 PDF 合并按队列顺序处理。拆分时可以输入 `1-3,5,7`，输出选页 PDF 或逐页打包的 ZIP。PDF 加水印支持为指定页面添加文字水印。请先解密受密码保护的文件。
- 提取文字、转 Word 和转 Excel 时优先读取文字层，缺少文字时使用本地 OCR，也可以强制识别。Word 输出带分页的可编辑文字，图片和复杂版式不会保留。Excel 每页生成一张工作表，按文字位置推断列，扫描页按识别出的空白分列。复杂表格需要复核。

### 文字、文件与日常办公

- 文字工具支持粘贴内容，也可以将单个 TXT、CSV 或 TSV 文件拖入原文区。清空或导入后，在下次手动编辑前可恢复上一次的原文。信息提取和脱敏使用匹配规则，分享前请复核遗漏和误匹配。身份证信息校验只检查 18 位号码的格式、出生日期与校验码，不能核实身份。
- 批量重命名和撤销都会在列表上方显示核对栏。检查原名、新名和冲突后点击确认，按 Esc 可取消核对。当前批次支持撤销上一次操作。为避免覆盖同名文件，改名需要所在文件系统支持硬链接。
- 在日历中用 Tab 聚焦选中日期，按 ← 和 → 逐日切换，按 ↑ 和 ↓ 逐周切换。新建或编辑日程时，点左侧月历可更换日期。标题下可选填 Markdown 副标题，点击日程查看全文，点铅笔直接编辑。
- 设置了截止时间的待办会按本地截止日期显示在日历中。月历用圆点标出日程、空心圆标出待完成、对勾标出已完成，顶部统计所选月份的数量。选中日期后，可在「当日待办」查看截止时间、展开描述，或勾选完成和恢复待办。即使截止时间与日程相同，两者也分开显示和保存。
- 在待办页改期、清除截止时间或删除事项后，日历会同步更新。无截止时间的事项只在待办页显示。在「设置 → 工具管理」停用待办后，日历隐藏待办，原有数据保留。
- 桌面便签的正文直接支持 Markdown，输入后自动保存。打开已有内容的便签时默认预览，点「编辑」继续写。便签可独立打开、改色和置顶，可按内容搜索，按 Esc 取消删除确认。
- 在待办事项中输入标题后按 Enter 添加，或点「描述」填写 Markdown。点击列表摘要预览全文，编辑时按 Esc 取消。可按标题或描述搜索，也可按完成状态筛选。点击「截止时间」可展开月历、选择快捷时间或手动输入时分。应用运行且系统允许通知时才会提醒。

### Markdown 编辑和插图

- 日程、待办和便签共用「编辑 / 预览」工具栏，支持标题、粗体、引用、清单、表格、代码块和链接。日程和待办可以点「展开编辑区」专注写作，编辑时按 ⌘ S 或 Ctrl S 保存。
- 点击上传图片按钮，或将 PNG、JPEG、WebP 粘贴或拖入正文。每张图片最大 16 MB、1600 万像素，单边不超过 16384 像素。图片自动转为 PNG，转换后最大 32 MB，动图只取首帧。
- 图片写入应用用户数据目录下的 `resources/images/yyyyMMddHHmmss.png`，按本地时间命名。同一秒上传多张时会依次顺延，避免覆盖。正文只记录相对路径，例如 `![方案](images/20261221090530.png)`。
- 预览只读取本地图片。网页链接需核对地址后再打开。插图时文件已写入磁盘，取消编辑、删除记录或移除图片引用都会保留图片文件，便于其他文档继续引用。

### 桌面宠物

在「日常办公 → 桌面宠物」右上角切换猫咪和狗狗，点击名字旁的铅笔改名。点击庭院里的宠物可以摸摸它。

- 喂食、玩耍和休息会改变饱腹度、心情和精力。三项状态随时间缓慢下降，离线时间也会计入。每只宠物单独积累成长值，累计达到 40 时进入成长期，达到 160 时进入成年期。
- 「桌面漫游」默认关闭。可以单独开启，也可以让两只一起在主窗口所在屏幕的工作区跑动。鼠标点击会穿透宠物，使用 DeskHub 截图时宠物会暂时隐藏。重启应用后会恢复上次的漫游设置。

## 项目结构

25 个工具入口按业务放在 `src/modules/` 下的 11 个模块中。相近的工具共用模块内的输入、预览和导出逻辑，各自维护操作状态。`src/app/` 负责注册工具和协调跨工具操作。

- 一个实现文件只导出一个成员，类型也单独计算。拆分后的文件使用默认导出，由同组的 `index.ts` 统一具名转出。仅供内部使用的辅助函数可以留在实现文件中。
- 例如[日历页面](src/modules/calendar/index.tsx)从 [services](src/modules/calendar/services/index.ts) 引入日程操作，从 [types](src/modules/calendar/types/index.ts) 引入类型。[读取](src/modules/calendar/services/readAppointments.ts)与[保存](src/modules/calendar/services/saveAppointment.ts)直接引用同组的校验函数，避免循环依赖。

- 页面入口 `index.tsx` 负责组合页面。各工具、设置页、应用外壳和公共组件都使用 `components/组件名/组件名.tsx`，专属样式放在同目录的 `组件名.module.css`。页面布局与页内共用样式留在页面目录。
- 页面从 `./components` 引入私有组件，从 `@/shared/components` 引入公共组件。可参考[日历组件入口](src/modules/calendar/components/index.ts)和[月视图](src/modules/calendar/components/MonthGrid/MonthGrid.tsx)。
- 页面内的 `hooks/` 维护交互状态，`services/` 处理数据读写和模型调用，`utils/` 放计算与转换函数。各页面按需创建这些目录。
- 多个页面实际复用的组件放在 `src/shared/components/`，公共 Hook 和工具函数分别放在 `src/shared/hooks/` 和 `src/shared/utils/`。

```text
desk-hub/
├── src/                                             # 应用源码
│   ├── modules/                                     # 按用途划分的独立业务模块
│   │   ├── screenshot/                              # 截图、标注、桌面贴图和滚动截图
│   │   │   ├── index.tsx                            # 截图、打开图片、拖放及粘贴入口
│   │   │   ├── components/
│   │   │   │   ├── index.ts                         # 统一导出截图组件
│   │   │   │   ├── Board/
│   │   │   │   │   ├── Board.tsx                    # 原图、已提交标注和独立拖动预览层
│   │   │   │   │   ├── notifyOverlayReady.ts        # 首帧绘制后通知主进程，处理隐藏窗口停帧
│   │   │   │   │   └── Board.module.css
│   │   │   │   ├── ClearBoard/
│   │   │   │   │   ├── ClearBoard.tsx               # 清空画板或长图前确认
│   │   │   │   │   └── ClearBoard.module.css
│   │   │   │   ├── CoverPicker/
│   │   │   │   │   └── CoverPicker.tsx              # 选择局部遮挡所用的自定义图片
│   │   │   │   ├── Editor/
│   │   │   │   │   ├── Editor.tsx                   # 组合画布、工具栏与标注状态
│   │   │   │   │   ├── Editor.module.css
│   │   │   │   │   └── toolbarPosition.ts           # 根据选区位置避让截图正文
│   │   │   │   ├── Overlay/
│   │   │   │   │   ├── Overlay.tsx                  # 全屏框选窗口
│   │   │   │   │   └── Overlay.module.css
│   │   │   │   ├── PinToolbar/
│   │   │   │   │   ├── PinToolbar.tsx               # 常驻工具条、手动折叠与小窗口菜单
│   │   │   │   │   └── PinToolbar.module.css
│   │   │   │   ├── PinWindow/
│   │   │   │   │   ├── PinWindow.tsx                # 显示桌面贴图并管理图片资源
│   │   │   │   │   └── PinWindow.module.css
│   │   │   │   ├── ScrollBar/
│   │   │   │   │   ├── ScrollBar.tsx                # 滚动时显示拼接进度和完成、取消按钮
│   │   │   │   │   └── ScrollBar.module.css
│   │   │   │   ├── ScrollSelection/
│   │   │   │   │   ├── ScrollSelection.tsx          # 框选滚动截图的采集区域
│   │   │   │   │   └── ScrollSelection.module.css
│   │   │   │   ├── Selection/
│   │   │   │   │   ├── Selection.tsx                # 选区边框、手柄与尺寸
│   │   │   │   │   └── Selection.module.css
│   │   │   │   ├── Toolbar/
│   │   │   │   │   ├── Toolbar.tsx                  # 标注、撤销、重做、清空、贴图和导出
│   │   │   │   │   └── Toolbar.module.css
│   │   │   │   └── ToolPicker/
│   │   │   │       ├── ToolPicker.tsx               # 平铺的标注工具
│   │   │   │       └── InkPanel.tsx                 # 当前工具属性与颜色选择
│   │   │   ├── hooks/
│   │   │   │   ├── index.ts                         # 统一导出截图交互逻辑
│   │   │   │   ├── useAnnotationHistory.ts          # 标注历史与撤销重做
│   │   │   │   ├── useBoardDrag.ts                  # 指针事件与拖拽状态
│   │   │   │   ├── useEditorActions.ts              # 快捷键和选区导出
│   │   │   │   ├── useEditorImage.ts                # 加载图片与初始化选区
│   │   │   │   ├── useEditorNotice.ts               # 管理截图编辑器的操作提示
│   │   │   │   ├── usePinCommands.ts                # 处理贴图快捷键、复制与保存
│   │   │   │   ├── usePinGestures.ts                # 按刷新频率合并拖动、缩放和透明度调节
│   │   │   │   └── useScreenshotSource.ts           # 导入、粘贴、截图和清理画板，管理图片地址
│   │   │   ├── types/                               # 截图交互类型
│   │   │   │   ├── index.ts                         # 统一导出截图交互类型
│   │   │   │   ├── IBoardControls.ts                # 画布与拖拽共享的状态及回调
│   │   │   │   ├── IToolPickerProps.ts              # 标注工具及颜色选择器参数
│   │   │   │   ├── TOutput.ts                       # 选区输出方式
│   │   │   │   ├── IPinView.ts                      # 贴图显示参数
│   │   │   │   └── TPinCommand.ts                   # 贴图操作类型
│   │   │   ├── utils/
│   │   │   │   ├── drawing/                         # 画布绘制与裁剪
│   │   │   │   │   ├── index.ts                     # 统一导出画布绘制与裁剪
│   │   │   │   │   ├── annotationHistory.ts         # 单条标注和整组清空的撤销、重做逻辑
│   │   │   │   │   ├── createDraft.ts               # 拖动中的临时画布和分段画笔预览
│   │   │   │   │   ├── cropImage.ts                 # 裁出带标注的选区图片
│   │   │   │   │   ├── IShape.ts                    # 单条标注的几何与样式信息
│   │   │   │   │   ├── paint.ts                     # 重绘图形、文字和马赛克
│   │   │   │   │   ├── paintCommitted.ts            # 增量绘制标注，撤销时重建画面
│   │   │   │   │   ├── paintCover.ts                # 为局部遮挡铺底并居中裁剪自定义图片
│   │   │   │   │   ├── TAnnotation.ts               # 标注历史中的绘图或水印记录
│   │   │   │   │   └── TDrawingTool.ts              # 标注工具类型
│   │   │   │   ├── drag/                            # 选区拖拽和标注轨迹
│   │   │   │   │   ├── index.ts                     # 统一导出选区拖拽和标注轨迹
│   │   │   │   │   ├── beginDrag.ts                 # 根据落点和工具确定拖拽行为
│   │   │   │   │   ├── extendMark.ts                # 追加笔迹或更新图形端点
│   │   │   │   │   ├── selectionAt.ts               # 计算移动或缩放后的选区
│   │   │   │   │   ├── TDrag.ts                     # 拖拽动作及其初始状态
│   │   │   │   │   └── trackDrag.ts                 # 收集手写轨迹并按刷新频率合并预览
│   │   │   │   └── geometry/                        # 坐标与几何计算
│   │   │   │       ├── index.ts                     # 统一导出坐标与几何计算
│   │   │   │       ├── imageBounds.ts               # 计算原图的完整边界
│   │   │   │       ├── rectangle.ts                 # 按两个端点构造选区
│   │   │   │       ├── resize.ts                    # 按手柄方向调整选区
│   │   │   │       └── toPoint.ts                   # 将指针坐标映射到原图像素
│   │   │   ├── main/                                # 截图主进程与多屏管理
│   │   │   │   ├── index.ts                         # 截图调度、超时取消与主窗口恢复
│   │   │   │   ├── ICaptureHost.ts                  # 应用提供的窗口管理和文字识别接口
│   │   │   │   ├── combineSignals.ts                # 兼容旧版 Electron 的截图中止信号
│   │   │   │   ├── overlayPool.ts                   # 按显示器预加载、分配和释放空白浮层
│   │   │   │   ├── screens/                         # 屏幕采集与权限
│   │   │   │   │   ├── captureTiming.ts             # 可选的截图唤起分段计时
│   │   │   │   │   ├── hideOverlay.ts               # 刷新或结束截图时收起浮层
│   │   │   │   │   ├── index.ts                     # 统一导出屏幕采集与权限
│   │   │   │   │   ├── IScreenImage.ts              # 显示器与原始截图的对应关系
│   │   │   │   │   ├── loadMacCapture.ts            # 按系统版本加载原生取屏模块
│   │   │   │   │   ├── macCapture.m                 # 用 ScreenCaptureKit 排除指定窗口并按屏取图
│   │   │   │   │   ├── macScreens.ts                # 匹配系统窗口编号并校验各屏像素
│   │   │   │   │   ├── needsPermission.ts           # 判断是否需要屏幕录制权限
│   │   │   │   │   ├── overlayBitmap.ts             # 构造无压缩预览位图并校正分数缩放尺寸
│   │   │   │   │   ├── readScreens.ts               # 按物理分辨率采集画面并处理超时
│   │   │   │   │   ├── refreshOverlay.ts            # 刷新指定屏幕并保留选区
│   │   │   │   │   ├── requestPermission.ts         # 引导用户打开屏幕录制权限设置
│   │   │   │   │   ├── showOverlays.ts              # 同步显示各屏幕截图浮层并聚焦目标屏幕
│   │   │   │   │   ├── takeScreens.ts               # 按窗口可见性和截图入口安排取屏时机
│   │   │   │   │   └── watchDisplays.ts             # 监听显示器增减与尺寸变化
│   │   │   │   ├── overlays.ts                      # 并行加载各屏幕浮层，统一显示与释放
│   │   │   │   ├── registerActions.ts               # 注册截图动作和控制条事件
│   │   │   │   ├── pin/                             # 桌面贴图窗口管理
│   │   │   │   │   ├── index.ts                     # 统一导出贴图管理入口
│   │   │   │   │   ├── geometry/                    # 贴图位置与缩放计算
│   │   │   │   │   │   ├── index.ts                 # 统一导出贴图布局计算方法
│   │   │   │   │   │   ├── initialLayout.ts         # 高分屏原位贴图和居中布局
│   │   │   │   │   │   ├── IPinLayout.ts            # 窗口位置和原图缩放比例
│   │   │   │   │   │   └── zoomLayout.ts            # 围绕光标缩放并保留可拖动区域
│   │   │   │   │   ├── adjustPin.ts                 # 调整窗口比例、透明度与置顶状态
│   │   │   │   │   ├── IPin.ts                      # 贴图窗口状态和原图尺寸
│   │   │   │   │   ├── pinLayout.ts                 # 校验图片并换算选区的桌面坐标
│   │   │   │   │   ├── pinMenu.ts                   # 贴图右键菜单与快捷操作
│   │   │   │   │   ├── registerPins.ts              # 按发送窗口隔离贴图、接收图片并清理资源
│   │   │   │   │   ├── setPinned.ts                 # 配置置顶层级和跨桌面显示
│   │   │   │   │   └── waitForPin.ts                # 等待贴图解码，失败时保留原选区
│   │   │   │   └── scroll/                          # 连续采集和拼接
│   │   │   │       ├── index.ts                     # 统一导出滚动截图处理方法
│   │   │   │       ├── captureScroll.ts             # 定时采集选区并拼接长图
│   │   │   │       ├── controlBounds.ts             # 计算控制条位置与遮挡范围
│   │   │   │       ├── createStrip.ts               # 裁切采样帧，合成新增的图像区域
│   │   │   │       ├── cropBitmap.ts                # 从后续位图直接提取选区像素
│   │   │   │       ├── findHistory.ts               # 识别回滚到的已截位置
│   │   │   │       ├── findOffset.ts                # 比对相邻帧，定位重叠区域
│   │   │   │       ├── localChange.ts               # 排除光标闪动等局部差异
│   │   │   │       ├── unaligned.ts                 # 未对齐时的回滚提示
│   │   │   │       └── waitForControls.ts           # 等待控制条加载或超时退出
│   │   │   ├── bitmapCanvas.ts                      # 直接将首帧 BGRA 位图画到原分辨率画布
│   │   │   ├── pinPreload.ts                        # 贴图专用的进程间通信接口
│   │   │   ├── preload.ts                           # 截图专用的进程间通信接口
│   │   │   ├── screenshot.module.css
│   │   │   └── scroll/                              # 滚动截图工具页
│   │   │       ├── index.tsx                        # 开始滚动截图与操作指引
│   │   │       └── scroll.module.css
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
│   │   ├── id-photo/                                # 证件照制作与打印排版
│   │   │   ├── index.tsx                            # 导入、调整与导出证件照
│   │   │   ├── components/
│   │   │   │   ├── index.ts                         # 统一导出证件照组件及默认底色
│   │   │   │   ├── PortraitControls/
│   │   │   │   │   ├── PortraitControls.tsx         # 底色、格式和缩放控件
│   │   │   │   │   ├── defaultColor.ts              # 默认照片底色，独立于应用主题色
│   │   │   │   │   └── PortraitControls.module.css
│   │   │   │   ├── PortraitAdjust/
│   │   │   │   │   ├── PortraitAdjust.tsx           # 调整人像缩放比例和位置
│   │   │   │   │   └── PortraitAdjust.module.css
│   │   │   │   └── PortraitSize/
│   │   │   │       ├── PortraitSize.tsx             # 选择证件规格和自定义尺寸
│   │   │   │       └── PortraitSize.module.css
│   │   │   ├── hooks/
│   │   │   │   ├── index.ts                         # 统一导出交互逻辑
│   │   │   │   └── usePortrait.ts                   # 人像提取、预览与资源释放
│   │   │   ├── services/
│   │   │   │   └── engine.ts                        # MODNet 人像分割
│   │   │   ├── utils/
│   │   │   │   ├── index.ts                         # 统一导出人像处理
│   │   │   │   ├── composite.ts                     # 导出时合成底色和人像
│   │   │   │   ├── separatePortrait.ts              # 根据灰度蒙版生成人像透明通道
│   │   │   │   ├── framePortrait.ts                 # 按目标尺寸定位和裁切人物
│   │   │   │   └── printSheet.ts                    # 将多张证件照排在六寸相纸上
│   │   │   ├── id-photo.module.css                  # 提取人像时的页面加载状态
│   │   │   └── types/                               # 类型定义
│   │   │       ├── index.ts                         # 统一导出类型定义
│   │   │       ├── IControls.ts                     # 证件照操作面板属性
│   │   │       └── IPortraitSettings.ts             # 证件照裁剪与输出参数
│   │   ├── image-tools/                             # 多图处理、扫描件与签名
│   │   │   ├── index.tsx                            # 按工具选择多图或文档处理页面
│   │   │   ├── image-tools.module.css
│   │   │   ├── components/                          # 页面组件
│   │   │   │   ├── index.ts                         # 统一导出页面组件
│   │   │   │   ├── BatchOptions/
│   │   │   │   │   └── BatchOptions.tsx             # 选择批量水印与预览方式
│   │   │   │   ├── CardOptions/
│   │   │   │   │   └── CardOptions.tsx              # 设置身份证正反面排版
│   │   │   │   ├── CollectionTool/
│   │   │   │   │   └── CollectionTool.tsx           # 多图导入、预览和导出
│   │   │   │   ├── DocumentTool/
│   │   │   │   │   └── DocumentTool.tsx             # 签名提取工作区
│   │   │   │   ├── Gallery/
│   │   │   │   │   ├── Gallery.tsx                  # 多图预览与选择
│   │   │   │   │   └── Gallery.module.css
│   │   │   │   ├── ImageList/
│   │   │   │   │   ├── ImageList.tsx                # 管理已导入的图片及顺序
│   │   │   │   │   └── ImageList.module.css
│   │   │   │   ├── ScanTool/                        # 多页扫描工作区
│   │   │   │   ├── ScanCrop/                        # 拖动纸张四角
│   │   │   │   ├── ScanPreview/                     # 原图、裁剪和扫描结果
│   │   │   │   ├── ScanOptions/
│   │   │   │   │   └── ScanOptions.tsx              # 调整扫描件颜色与角度
│   │   │   │   ├── SignatureOptions/
│   │   │   │   │   └── SignatureOptions.tsx         # 配置签名背景过滤和笔迹颜色
│   │   │   │   └── StitchOptions/
│   │   │   │       └── StitchOptions.tsx            # 设置拼接方式与间距
│   │   │   ├── hooks/                               # 交互逻辑
│   │   │   │   ├── index.ts                         # 统一导出交互逻辑
│   │   │   │   ├── useCollection.ts                 # 管理图片集合和文件导入
│   │   │   │   ├── useScanQueue.ts                  # 按页管理纸张检测与调整
│   │   │   │   ├── useScanExport.ts                 # 保存图片、图片包和多页 PDF
│   │   │   │   └── useComposition.ts                # 根据参数生成排版预览
│   │   │   ├── scan/                                # 纸张识别、透视采样和彩色增强 Worker
│   │   │   ├── types/                               # 类型定义
│   │   │   │   ├── index.ts                         # 统一导出类型定义
│   │   │   │   ├── IAsset.ts                        # 已导入的图片及尺寸信息
│   │   │   │   ├── IFilterProps.ts                  # 图像过滤选项的组件属性
│   │   │   │   ├── IFilters.ts                      # 签名处理参数
│   │   │   │   ├── IMontage.ts                      # 多图排版参数
│   │   │   │   └── ITool.ts                         # 图片工具页面属性
│   │   │   └── utils/                               # 工具函数
│   │   │       ├── index.ts                         # 统一导出工具函数
│   │   │       ├── archiveImages.ts                 # 将多张水印图片打包为 ZIP
│   │   │       ├── cards.ts                         # 按证件大小排版正反面
│   │   │       ├── filterDocument.ts                # 将签名处理应用到画布
│   │   │       ├── exportScans.ts                   # 顺序编码和合并扫描页
│   │   │       ├── layout.ts                        # 计算多图排版的位置和尺寸
│   │   │       ├── markImage.ts                     # 向单张图片绘制选定水印
│   │   │       ├── readAsset.ts                     # 读取并校验图片素材
│   │   │       ├── scanPixels.ts                    # 增强对比度及处理灰度、黑白效果
│   │   │       ├── signaturePixels.ts               # 分离签名笔迹与纸张背景
│   │   │       ├── skewAngle.ts                     # 估计扫描件倾斜角度
│   │   │       └── stitch.ts                        # 在画布上拼接多张图片
│   │   ├── office/                                  # Word 转 PDF、Word 和 PPT 转图片
│   │   │   ├── components/                          # 文件队列、页面预览和输出设置
│   │   │   ├── hooks/                               # 管理转换进度、取消和引擎状态
│   │   │   ├── main/                                # 内置排版引擎与文件夹保存
│   │   │   ├── services/                            # 选页、逐页渲染、长图与 ZIP
│   │   │   └── preload.ts                           # 文档转换桥接
│   │   ├── pdf/                                     # PDF 合并、拆分、水印与格式转换
│   │   │   ├── index.tsx                            # 组合文件队列、选项与页面预览
│   │   │   ├── components/                          # 页面组件
│   │   │   │   ├── index.ts                         # 统一导出页面组件
│   │   │   │   ├── FileQueue/
│   │   │   │   │   ├── FileQueue.tsx                # 管理输入文件与顺序
│   │   │   │   │   └── FileQueue.module.css
│   │   │   │   ├── FileRow/
│   │   │   │   │   ├── FileRow.tsx                  # 文件信息与单项操作
│   │   │   │   │   └── FileRow.module.css
│   │   │   │   ├── OptionsPanel/
│   │   │   │   │   ├── OptionsPanel.tsx             # 页码范围与转换选项
│   │   │   │   │   └── OptionsPanel.module.css
│   │   │   │   ├── PagePreview/
│   │   │   │   │   ├── PagePreview.tsx              # 查看文档页面和文字结果
│   │   │   │   │   └── PagePreview.module.css
│   │   │   │   ├── TextResult/
│   │   │   │   │   ├── TextResult.tsx               # 显示文字提取结果
│   │   │   │   │   └── TextResult.module.css
│   │   │   │   └── WatermarkFields/
│   │   │   │       └── WatermarkFields.tsx          # PDF 文字水印参数
│   │   │   ├── hooks/                               # 交互逻辑
│   │   │   │   ├── index.ts                         # 统一导出交互逻辑
│   │   │   │   ├── usePdfJob.ts                     # 管理文件选择、任务进度和保存
│   │   │   │   └── usePdfPreview.ts                 # 按需加载预览页并清理旧请求
│   │   │   ├── types/                               # 类型定义
│   │   │   │   ├── index.ts                         # 统一导出类型定义
│   │   │   │   ├── IPdfOptions.ts                   # PDF 处理与输出选项
│   │   │   │   ├── IQueueItem.ts                    # 文件队列项
│   │   │   │   ├── IRunContext.ts                   # 任务状态和进度回调
│   │   │   │   ├── ITextPage.ts                     # 单页文字识别结果
│   │   │   │   ├── ITextRun.ts                      # 带位置的文本片段
│   │   │   │   └── TPdfMode.ts                      # PDF 工具标识
│   │   │   ├── services/                            # 业务处理方法
│   │   │   │   ├── index.ts                         # 统一导出业务处理方法
│   │   │   │   ├── convertFiles.ts                  # 按工具类型调度文档转换
│   │   │   │   ├── loadPdf.ts                       # 读取待修改的 PDF 文件
│   │   │   │   ├── mergeFiles.ts                    # 按顺序合并 PDF 或图片
│   │   │   │   ├── queueItems.ts                    # 检查输入文件并构建队列
│   │   │   │   ├── readPages.ts                     # 提取原生文字或调用本地 OCR
│   │   │   │   ├── splitFile.ts                     # 提取页码范围或逐页打包
│   │   │   │   ├── watermarkPdf.ts                  # 将文字水印写入指定页
│   │   │   │   ├── writeExcel.ts                    # 将识别的表格行写入 XLSX
│   │   │   │   └── writeWord.ts                     # 将分段文本与分页写入 DOCX
│   │   │   └── utils/                               # 工具函数
│   │   │       ├── index.ts                         # 统一导出工具函数
│   │   │       ├── actions.ts                       # 各工具的操作和导出提示
│   │   │       ├── normalizeText.ts                 # 清理导出文本中的特殊字符
│   │   │       ├── options.ts                       # PDF 工具默认选项
│   │   │       └── textRows.ts                      # 按文字位置推断行列
│   │   ├── rename/                                  # 批量重命名
│   │   │   ├── index.tsx                            # 选择文件、预览和应用改名
│   │   │   ├── components/                          # 页面组件
│   │   │   │   ├── index.ts                         # 统一导出页面组件
│   │   │   │   ├── RenamePreview/
│   │   │   │   │   ├── RenamePreview.tsx            # 预览文件名与冲突信息
│   │   │   │   │   └── RenamePreview.module.css
│   │   │   │   └── RenameRules/
│   │   │   │       ├── RenameRules.tsx              # 配置文件名替换和编号
│   │   │   │       └── RenameRules.module.css
│   │   │   ├── hooks/                               # 交互逻辑
│   │   │   │   ├── index.ts                         # 统一导出交互逻辑
│   │   │   │   └── useRename.ts                     # 管理批次、预览和撤销状态
│   │   │   ├── types/                               # 类型定义
│   │   │   │   ├── index.ts                         # 统一导出类型定义
│   │   │   │   ├── IRenameBatch.ts                  # 批次标识和重命名预览
│   │   │   │   ├── IRenameRow.ts                    # 单个文件的改名计划
│   │   │   │   └── IRenameRule.ts                   # 批量改名规则
│   │   │   ├── main/                                # 主进程逻辑
│   │   │   │   ├── index.ts                         # 统一导出文件选择与改名注册方法
│   │   │   │   ├── files/                           # 文件名生成、安全检查与提交
│   │   │   │   │   ├── index.ts                     # 统一导出文件操作方法
│   │   │   │   │   ├── buildNames.ts                # 根据规则生成文件名
│   │   │   │   │   ├── checkName.ts                 # 检查跨平台文件名限制
│   │   │   │   │   ├── commitNames.ts               # 执行改名并在失败时回滚
│   │   │   │   │   ├── inspectNames.ts              # 检查源文件和目标冲突
│   │   │   │   │   ├── IRenameFile.ts               # 源文件路径与身份信息
│   │   │   │   │   └── readIdentity.ts              # 读取文件标识，防止误改已替换文件
│   │   │   │   ├── pickFiles.ts                     # 选择本批次可处理的文件
│   │   │   │   └── registerRename.ts                # 注册重命名、确认和撤销操作
│   │   │   ├── preload.ts                           # 批量重命名通信接口
│   │   │   └── page.module.css
│   │   ├── text-tools/                              # 文字清理、信息提取、脱敏与号码校验
│   │   │   ├── index.tsx                            # 原文、处理选项与结果预览
│   │   │   ├── components/                          # 页面组件
│   │   │   │   ├── index.ts                         # 统一导出页面组件
│   │   │   │   ├── TextOptions/
│   │   │   │   │   ├── TextOptions.tsx              # 配置清理、提取与脱敏规则
│   │   │   │   │   └── TextOptions.module.css
│   │   │   │   └── TextPanel/
│   │   │   │       ├── TextPanel.tsx                # 编辑原文和查看处理结果
│   │   │   │       └── TextPanel.module.css
│   │   │   ├── hooks/                               # 交互逻辑
│   │   │   │   ├── index.ts                         # 统一导出交互逻辑
│   │   │   │   └── useTextActions.ts                # 导入文本、复制与保存
│   │   │   ├── types/                               # 类型定义
│   │   │   │   ├── index.ts                         # 统一导出类型定义
│   │   │   │   ├── ITextResult.ts                   # 文字处理结果与统计
│   │   │   │   └── TTextMode.ts                     # 文字工具标识
│   │   │   ├── services/                            # 业务处理方法
│   │   │   │   ├── index.ts                         # 统一导出业务处理方法
│   │   │   │   ├── checkId.ts                       # 检查身份证格式、出生日期与校验码
│   │   │   │   ├── checkIds.ts                      # 逐行校验身份证号码
│   │   │   │   ├── cleanText.ts                     # 清理空白、换行和重复内容
│   │   │   │   ├── extractFields.ts                 # 提取指定类型的字段
│   │   │   │   ├── fieldPatterns.ts                 # 常用信息匹配规则
│   │   │   │   ├── loadText.ts                      # 读取本地文本文件
│   │   │   │   ├── maskFields.ts                    # 按字段规则隐藏敏感内容
│   │   │   │   └── textTools.ts                     # 调度不同的文字处理方法
│   │   │   └── page.module.css
│   │   ├── calendar/                                # 日历
│   │   │   ├── index.tsx                            # 组合日历页面与选中日期状态
│   │   │   ├── components/
│   │   │   │   ├── index.ts                         # 统一导出日历组件
│   │   │   │   ├── Agenda/
│   │   │   │   │   ├── Agenda.tsx                   # 当天信息和日程状态
│   │   │   │   │   └── Agenda.module.css
│   │   │   │   ├── AppointmentEditor/
│   │   │   │   │   ├── AppointmentEditor.tsx        # 页内日程编辑、删除与提交
│   │   │   │   │   └── AppointmentEditor.module.css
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
│   │   ├── notes/                                   # 桌面便签
│   │   │   ├── index.tsx                            # 搜索、新建与管理便签
│   │   │   ├── notes.module.css
│   │   │   ├── components/                          # 页面组件
│   │   │   │   ├── index.ts                         # 统一导出页面组件
│   │   │   │   ├── NoteCard/
│   │   │   │   │   ├── NoteCard.tsx                 # 便签预览、打开与删除确认
│   │   │   │   │   └── NoteCard.module.css
│   │   │   │   └── StickyWindow/
│   │   │   │       ├── StickyWindow.tsx             # 独立桌面便签编辑窗
│   │   │   │       └── StickyWindow.module.css
│   │   │   ├── hooks/                               # 交互逻辑
│   │   │   │   ├── index.ts                         # 统一导出交互逻辑
│   │   │   │   └── useNotes.ts                      # 读取便签列表并同步窗口变更
│   │   │   ├── types/                               # 类型定义
│   │   │   │   ├── index.ts                         # 统一导出类型定义
│   │   │   │   └── INote.ts                         # 便签内容、颜色和置顶状态
│   │   │   ├── main/                                # 主进程逻辑
│   │   │   │   └── index.ts                         # 便签编辑窗管理和本地保存
│   │   │   ├── preload.ts                           # 便签窗口通信与同步接口
│   │   │   └── utils/                               # 工具函数
│   │   │       ├── index.ts                         # 统一导出工具函数
│   │   │       ├── tones.ts                         # 便签可选底色
│   │   │       └── validNotes.ts                    # 校验本地便签记录
│   │   ├── pets/                                    # 桌面宠物
│   │   │   ├── index.tsx                            # 宠物切换、成长与互动反馈
│   │   │   ├── pets.module.css
│   │   │   ├── assets/                              # 庭院、互动道具与宠物动作图集
│   │   │   ├── components/                          # 养成页组件、角色动画与桌面漫游
│   │   │   ├── hooks/                               # 订阅档案并刷新宠物状态
│   │   │   ├── main/                                # 校验并保存操作、管理桌面窗口
│   │   │   ├── preload.ts                           # 宠物档案与桌面窗口通信
│   │   │   ├── types/                               # 养成档案与操作类型
│   │   │   └── utils/                               # 状态结算、成长阶段与档案校验
│   │   └── tasks/                                   # 待办事项
│   │       ├── index.tsx                            # 待办筛选、编辑与列表
│   │       ├── tasks.module.css
│   │       ├── components/                          # 页面组件
│   │       │   ├── index.ts                         # 统一导出页面组件
│   │       │   ├── DeadlinePicker/                  # 快捷选择、自定义或清除截止时间
│   │       │   ├── TaskEmpty/                       # 空列表和无搜索结果提示
│   │       │   ├── TaskFilters/                     # 状态计数、筛选与搜索
│   │       │   ├── TaskForm/
│   │       │   │   ├── TaskForm.tsx                 # 新增或编辑待办事项
│   │       │   │   └── TaskForm.module.css
│   │       │   └── TaskList/
│   │       │       ├── TaskList.tsx                 # 查看和操作待办列表
│   │       │       └── TaskList.module.css
│   │       ├── hooks/                               # 交互逻辑
│   │       │   ├── index.ts                         # 统一导出交互逻辑
│   │       │   ├── useTaskEditor.ts                 # 编辑状态与保存后的列表定位
│   │       │   ├── useTasks.ts                      # 订阅待办数据和保存状态
│   │       │   └── useTaskTime.ts                   # 刷新日期与逾期状态
│   │       ├── services/
│   │       │   └── taskStore.ts                     # 日历和待办共用的存档读写及导入更新
│   │       ├── types/                               # 类型定义
│   │       │   └── index.ts                         # 导出共享待办类型
│   │       ├── main/                                # 主进程逻辑
│   │       │   └── index.ts                         # 应用运行期间的到期提醒
│   │       └── utils/                               # 工具函数
│   │           ├── index.ts                         # 统一导出工具函数
│   │           ├── formatDeadline.ts                # 按本地日期显示截止时间
│   │           ├── parseTasks.ts                    # 校验本地待办记录
│   │           ├── quickDeadline.ts                 # 计算快捷选项的本地时间
│   │           └── sortTasks.ts                     # 按完成状态和时间排列待办
│   ├── app/                                         # 应用启动与工具间协作
│   │   ├── main/                                    # Electron 主进程及图像处理进程入口
│   │   │   ├── index.ts                             # 启动应用与连接各项系统服务
│   │   │   ├── loginItem.ts                         # 系统登录项与主窗口启动行为
│   │   │   ├── windows/                             # 窗口创建和加载
│   │   │   │   ├── index.ts                         # 统一导出窗口创建和加载
│   │   │   │   ├── createMainWindow.ts              # 创建主窗口并处理关闭与常驻行为
│   │   │   │   ├── createNavigation.ts              # 页面就绪后投递跳转和截图识别请求
│   │   │   │   ├── createNote.ts                    # 创建桌面便签窗口
│   │   │   │   ├── createOverlay.ts                 # 按显示器边界创建截图浮层
│   │   │   │   ├── createPet.ts                     # 创建不拦截鼠标的透明宠物窗口
│   │   │   │   ├── createPin.ts                     # 创建独立、无边框的桌面贴图窗口
│   │   │   │   ├── createScrollBar.ts               # 创建滚动截图控制条
│   │   │   │   ├── loadWindow.ts                    # 加载开发或生产入口并限制窗口导航
│   │   │   │   └── webPreferences.ts                # 主窗口和浮层的预加载与隔离配置
│   │   │   ├── transfer/                           # 数据迁移
│   │   │   │   ├── index.ts                         # 迁移服务入口
│   │   │   │   ├── ISnapshot.ts                     # 五类本地存档
│   │   │   │   ├── csv/                             # 版本化 CSV 格式、字段编解码与逐行解析
│   │   │   │   ├── readSnapshot.ts                  # 读取迁移数据
│   │   │   │   ├── validateSnapshot.ts              # 使用各工具的存档规则校验
│   │   │   │   ├── planImport.ts                    # 按编号合并并统计预览
│   │   │   │   ├── verifySelection.ts               # 校验勾选项和预览后的数据变更
│   │   │   │   ├── replaceFiles.ts                  # 暂存新文件及失败回滚
│   │   │   │   ├── transferFile.ts                  # 原生文件选择与 CSV 读写
│   │   │   │   └── registerTransfer.ts              # 主窗口导出、预览和确认导入
│   │   │   ├── tray.ts                              # 托盘图标、菜单与工具入口
│   │   │   ├── settings.ts                          # 设置读写、全局快捷键与变更通知
│   │   │   ├── vision.ts                            # 推理进程生命周期与各工具的请求队列
│   │   │   └── inference.ts                         # 子进程调用 OCR 或人像分割引擎
│   │   ├── preload/
│   │   │   ├── transfer.ts                          # 数据迁移接口
│   │   │   └── index.ts                             # 向页面提供 window.deskHub 接口
│   │   ├── registry/
│   │   │   ├── CalendarPage.tsx                     # 将已启用的待办和完成状态操作接入日历
│   │   │   ├── tools.tsx                            # 按需加载并组合工具页面
│   │   │   └── icons.ts                             # 工具和分类图标
│   │   └── renderer/
│   │       ├── index.tsx                            # 主窗口、便签、贴图、截图浮层和滚动控制条入口
│   │       ├── index.html
│   │       ├── components/
│   │       │   ├── index.ts                         # 统一导出应用外壳组件
│   │       │   ├── App/
│   │       │   │   ├── App.tsx                      # 组合侧边栏、工具页面与快捷键提示
│   │       │   │   └── App.module.css
│   │       │   ├── Sidebar/
│   │       │   │   ├── Sidebar.tsx                  # 侧边栏、收藏与设置入口
│   │       │   │   ├── SidebarError.tsx             # 收藏保存失败提示
│   │       │   │   ├── SidebarError.module.css
│   │       │   │   └── Sidebar.module.css
│   │       │   ├── ToolSearch/
│   │       │   │   ├── ToolSearch.tsx               # 全部工具、搜索与收藏管理
│   │       │   │   └── ToolSearch.module.css
│   │       │   └── Brand/
│   │       │       ├── Brand.tsx                    # 侧边栏品牌标识
│   │       │       └── Brand.module.css
│   │       ├── hooks/
│   │       │   ├── useSearchShortcut.ts             # 工具搜索快捷键与冲突避让
│   │       │   └── useToolNavigation.ts             # 页面状态、导航事件与截图转文字
│   │       └── env.d.ts                             # 渲染进程全局类型声明
│   ├── platform/                                    # 通用系统能力
│   │   ├── windows/
│   │   │   └── onDocumentNavigation.ts              # 兼容不同版本的主文档导航事件
│   │   ├── images/                                  # 系统图片操作
│   │   │   ├── index.ts                             # 统一导出系统图片操作
│   │   │   ├── registerImageIo.ts                   # 注册剪贴板与保存对话框操作
│   │   │   └── validateImage.ts                     # 检查输入图片的字节大小
│   │   ├── storage/                                 # 本地数据读写
│   │   │   ├── index.ts                             # 统一导出本地数据读写
│   │   │   ├── pathFor.ts                           # 区分全局设置与各工具的数据路径
│   │   │   ├── readData.ts                          # 读取并解析本地存档
│   │   │   ├── TDataKey.ts                          # 可持久化的数据类别
│   │   │   └── writeData.ts                         # 先写临时文件再替换原存档
│   │   └── files/                                   # 文件导出与系统保存对话框
│   │       ├── index.ts                             # 统一导出文件操作方法
│   │       └── registerFileExport.ts                # 检查导出格式并打开系统保存对话框
│   ├── shared/                                      # 跨工具复用的类型、组件与方法
│   │   ├── components/                              # 跨工具复用的界面组件
│   │   │   ├── index.ts                             # 统一导出公共组件
│   │   │   ├── FileArea/
│   │   │   │   ├── FileArea.tsx                     # 图片与 PDF 的选择、拖放及队列操作
│   │   │   │   └── FileArea.module.css
│   │   │   ├── FileDrop/
│   │   │   │   ├── FileDrop.tsx                     # 空白导入区与粘贴入口
│   │   │   │   ├── FileDrop.module.css
│   │   │   │   └── FileArtwork.tsx                  # 图片与文档插图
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
│   │   │   ├── ImportArea/
│   │   │   │   └── ImportArea.tsx                   # 单张图片校验与导入
│   │   │   ├── CanvasPreview/
│   │   │   │   ├── CanvasPreview.tsx                # 按容器大小预览画布
│   │   │   │   └── CanvasPreview.module.css
│   │   │   ├── WatermarkDialog/
│   │   │   │   ├── WatermarkDialog.tsx              # 水印预览与确认，取消时保留原图
│   │   │   │   └── WatermarkDialog.module.css
│   │   │   ├── WatermarkPreview/
│   │   │   │   ├── WatermarkPreview.tsx             # 按当前选区预览水印并拖动定位
│   │   │   │   └── WatermarkPreview.module.css
│   │   │   ├── WatermarkSliders/
│   │   │   │   ├── WatermarkSliders.tsx             # 调节大小、不透明度与旋转角度
│   │   │   │   └── WatermarkSliders.module.css
│   │   │   └── WatermarkSource/
│   │   │       ├── WatermarkSource.tsx              # 文字颜色和水印图片选择
│   │   │       └── WatermarkSource.module.css
│   │   ├── hooks/                                   # 共用交互逻辑
│   │   │   ├── useImagePaste.ts                     # 剪贴板读图与粘贴事件
│   │   │   ├── useImageExport.ts                    # 管理图片导出与保存反馈
│   │   │   ├── useImageResult.ts                    # 管理图像预览结果和释放资源
│   │   │   └── useWatermarkSource.ts                # 保留文字及图片草稿，处理异步换图
│   │   ├── markdown/                                # 日程、待办与便签的 Markdown 编辑、预览和图片存储
│   │   ├── utils/                                   # 共用工具函数
│   │   │   ├── pdf/                                 # 共享页码解析、PDF.js 生命周期、预览和渲染
│   │   │   ├── image/                               # 公共图像处理
│   │   │   │   ├── index.ts                         # 统一导出公共图像处理
│   │   │   │   ├── canvasBytes.ts                   # 将画布编码为 PNG 或 JPG
│   │   │   │   ├── decodeImage.ts                   # 解码图片并检查像素上限
│   │   │   │   ├── describeError.ts                 # 提取便于展示的错误信息
│   │   │   │   ├── getCanvasContext.ts              # 获取并检查二维绘图上下文
│   │   │   │   ├── IImageInput.ts                   # 导入图片的二进制数据和名称
│   │   │   │   ├── canvasPage.ts                    # 将画布按指定纸张尺寸写入 PDF
│   │   │   │   ├── createSurface.ts                 # 检查像素上限并创建画布
│   │   │   │   └── validateSource.ts                # 校验编辑器及标注素材的格式
│   │   │   ├── geometry/                            # 图像几何与坐标
│   │   │   │   ├── index.ts                         # 统一导出图像几何与坐标
│   │   │   │   ├── clamp.ts                         # 限制数值范围
│   │   │   │   ├── IPoint.ts                        # 原图像素坐标
│   │   │   │   └── IRect.ts                         # 原图矩形范围
│   │   │   └── watermark/                           # 图片水印绘制与配置
│   │   │       ├── index.ts                         # 统一导出图片水印绘制与配置
│   │   │       ├── IWatermark.ts                    # 水印内容、样式和相对位置
│   │   │       └── paintWatermark.ts                # 在原图选区内绘制单枚或平铺水印
│   │   ├── contracts/
│   │   │   ├── tasks/                               # 待办标题、描述、时间和完成状态
│   │   │   ├── transfer/                            # 数据迁移类别和预览统计类型
│   │   │   └── tools/                               # 工具标识与名称
│   │   │       ├── index.ts                         # 统一导出工具标识与名称
│   │   │       ├── toolIds.ts                       # 从工具分组生成导航顺序
│   │   │       ├── filterTools.ts                   # 侧边栏与设置页共用的工具搜索
│   │   │       ├── toolNames.ts                     # 工具标识与中文名称
│   │   │       ├── TPage.ts                         # 工具页面与设置页标识
│   │   │       ├── TToolId.ts                       # 根据工具名称表推导的工具标识
│   │   │       └── toolGroups.ts                    # 侧边栏、托盘与设置共用的工具分组
│   │   └── inference/
│   │       └── index.ts                             # ONNX 运行时选择、离线回退、会话缓存与推理
│   ├── settings/                                    # 全局设置
│   │   ├── index.tsx                                # 设置页面组合、保存与错误提示
│   │   ├── components/
│   │   │   ├── index.ts                             # 统一导出设置组件
│   │   │   ├── Appearance/
│   │   │   │   ├── Appearance.tsx                   # 外观模式、预设色与自定义主题色
│   │   │   │   └── Appearance.module.css
│   │   │   ├── DataTransfer/
│   │   │   │   ├── DataTransfer.tsx                 # CSV 导出导入与结果提示
│   │   │   │   └── DataTransfer.module.css
│   │   │   ├── ImportPreview/
│   │   │   │   ├── ImportPreview.tsx                # 比对统计、选择类别和确认
│   │   │   │   └── ImportPreview.module.css
│   │   │   ├── General/
│   │   │   │   ├── General.tsx                      # 快捷键录制与常驻行为
│   │   │   │   ├── Shortcut.tsx                     # 截图与刷新快捷键设置
│   │   │   │   ├── useShortcutRecorder.ts           # 录制和校验按键组合
│   │   │   │   ├── LoginItem.tsx                    # 开机启动开关与系统授权提示
│   │   │   │   └── General.module.css
│   │   │   ├── ModePicker/
│   │   │   │   ├── ModePicker.tsx                   # 主题和侧边栏显示方式选择
│   │   │   │   ├── SidebarPreview.tsx               # 两种侧边栏布局预览
│   │   │   │   └── ModePicker.module.css
│   │   │   └── ToolSettings/
│   │   │       ├── ToolSettings.tsx                 # 工具开关列表
│   │   │       └── ToolSettings.module.css
│   │   ├── schema/                                  # 设置校验与默认值
│   │   │   ├── index.ts                             # 统一导出设置校验与默认值
│   │   │   ├── defaultSettings.ts                   # 按系统初始化快捷键和工具开关
│   │   │   ├── ISettings.ts                         # 主进程和页面间的设置结构
│   │   │   ├── TLoginItem.ts                        # 本机登录项状态
│   │   │   ├── keyCombination.ts                    # 按物理键和修饰键识别快捷键
│   │   │   ├── normalizeRefreshShortcut.ts          # 校验浮层刷新键和已有编辑操作的冲突
│   │   │   ├── normalizeShortcut.ts                 # 校验快捷键并统一修饰键顺序
│   │   │   └── parseSettings.ts                     # 读取有效字段并补齐默认值
│   │   ├── SettingsNav.tsx                          # 设置分类导航
│   │   ├── SettingsNav.module.css
│   │   └── Settings.module.css
│   └── theme/                                       # 主题系统
│       ├── defaults/                                # 主题预设与颜色校验
│       │   ├── index.ts                             # 统一导出主题预设与颜色校验
│       │   ├── defaultAppearance.ts                 # 默认显示模式与主题色
│       │   ├── isHex.ts                             # 校验六位十六进制色值
│       │   └── presets.ts                           # 预设主题色，首项为 #8050C7
│       ├── apply.ts                                 # 应用主题模式、主色与按钮文字色
│       ├── controls.css                            # 按钮、输入提示与选择状态
│       └── tokens.css                               # 明暗模式变量与全局基础样式
├── scripts/
│   ├── office/                                      # 获取、校验、内置和自检 LibreOffice
│   ├── win7/                                        # Win7 运行时依赖、锁文件和 PDF Worker 入口
│   ├── run-electron.mjs                             # 启动开发或预览环境，设置 macOS 应用名称和图标
│   ├── mac-native.ts                                # 构建 macOS 全局快捷键和截图模块
│   ├── prepare-win7-sharp.mjs                        # 获取并校验 Win7 版原生图像处理依赖
│   ├── check-lines.mjs                              # 检查源码文件行数
│   ├── check-win.mjs                                # 生成安装包前检查 Windows 运行时文件
│   ├── require-windows-10.nsh                        # 普通版安装前检查 Windows 版本
│   └── pack-win.mjs                                 # 按目标架构安装依赖并生成 Windows 安装包
├── tests/                                           # Node 内置回归测试
│   ├── app.test.mjs                                 # 设置校验与启动时的页面跳转
│   ├── login-item.test.mjs                          # 登录项读写与主窗显示时机
│   ├── transfer-csv.test.mjs                        # CSV 往返、转义和格式校验
│   ├── transfer-import.test.mjs                     # 合并、选择、跨平台和回滚保护
│   ├── calendar.test.mjs                            # 日历边界、时区与日程增删改
│   ├── calendar-tasks.test.mjs                      # 按本地截止日期和完成状态统计待办
│   ├── task-store.test.mjs                          # 跨页面读写、导入更新和失败恢复
│   ├── inference.test.mjs                           # 原生推理库选择、缺少 DLL 时回退及离线模型推理
│   ├── windows-package.test.mjs                     # Windows 架构、系统版本和随包依赖校验
│   ├── ocr.test.mjs                                 # 识别框分组、裁剪和阅读方向
│   ├── portrait.test.mjs                            # 人像蒙版、换底合成和取消任务
│   ├── register.mjs                                 # 为 Node 测试解析源码别名与 TypeScript 扩展名
│   ├── screenshot.test.mjs                          # 截图选区、坐标换算与自定义图片遮挡
│   ├── watermark.test.mjs                           # 文字和图片水印的布局、旋转与裁剪
│   ├── image-print.test.mjs                         # 证件照与打印版式测试
│   ├── image-tools.test.mjs                         # 多图处理、扫描和签名提取测试
│   ├── office.test.mjs                              # 工具分组、便签与待办测试
│   ├── office-engine.test.mjs                       # 引擎选择、打包校验、取消和文件输出
│   ├── office-export.test.mjs                       # 文档选页与图片导出
│   ├── document-scan.test.mjs                       # 识别纸张、矫正和增强
│   ├── scan-output.test.mjs                         # 扫描页交互和导出
│   ├── pdf-office.test.mjs                          # Word 与 Excel 输出测试
│   ├── pdf.test.mjs                                 # 文档合并、拆分与文字处理测试
│   ├── pets-desktop.test.mjs                        # 桌面窗口启停、跨屏与截图避让测试
│   ├── pets-growth.test.mjs                         # 养成状态、成长阶段与存档测试
│   ├── pets-roaming.test.mjs                        # 跑动边界与互动恢复测试
│   ├── rename.test.mjs                              # 批量改名、冲突与撤销测试
│   ├── scroll.test.mjs                              # 滚动截图重叠区域匹配测试
│   ├── scroll-session.test.mjs                      # 连续取帧节奏、末屏检查和取消测试
│   ├── sidebar-appearance.test.mjs                  # 侧边栏显示方式、旧设置和数据迁移测试
│   ├── text.test.mjs                                # 文字清理、提取、脱敏与证件校验测试
│   ├── annotation-history.test.mjs                  # 清空标注、整组恢复与历史分支测试
│   ├── board-render.test.mjs                        # 标注增量绘制和历史回放测试
│   ├── board.test.mjs                               # 拖动采样、帧合并和取消测试
│   ├── capture-preload.test.mjs                     # 首帧画布、颜色通道和图像地址回退
│   ├── capture-ready.test.mjs                       # 首帧通知、停帧与取消清理
│   ├── capture-start.test.mjs                       # 截图浮层并行加载、多屏匹配与取消清理
│   ├── mac-capture.test.mjs                         # 原生取屏的窗口过滤、多屏回退和刷新测试
│   ├── overlay-bitmap.test.mjs                      # 位图方向、像素通道与分数缩放校验
│   ├── overlay-pool.test.mjs                        # 浮层预加载、故障回退和退出清理
│   ├── refresh-shortcut.test.mjs                    # 刷新快捷键匹配、输入保护与按键冲突
│   ├── screen-acquisition.test.mjs                  # 截图时序、隐藏失败与图像格式回退
│   ├── pin-geometry.test.mjs                        # 多屏贴图布局与滚轮缩放测试
│   └── pin-window.test.mjs                          # 贴图隔离、解码确认与窗口清理测试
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
- **截图启动**时才读取屏幕。每块屏幕预加载一个空白浮层，所有画布就绪后一起显示，截图结束后销毁。macOS 在取屏完成后同步准备透明浮层和绘制首帧。连续截图时可在 10 秒内复用显示器信息，每次都重新取图。详见[截图唤起计时](scripts/screenshot/README.md#普通截图唤起)。
- **截图时隐藏主窗口**默认关闭，普通截图保留各窗口当前的遮挡关系。开启后，macOS 14 及以上优先通过 ScreenCaptureKit 排除主窗口，其他情况下临时收起主窗口或将其设为透明。刷新时沿用本次截图的隐藏设置，排除截图浮层，只更新当前屏幕并保留选区。
- **截图与贴图**共用编辑器的裁剪结果。拖动时按刷新频率更新预览，松手后在原分辨率画布上追加标注。每个贴图窗口只接收自己的 PNG，解码完成后才关闭原截图浮层。
- **图片转文字和证件照制作**共用 [图片导入](src/shared/components/ImportArea/ImportArea.tsx)、[预览](src/shared/components/ImagePreview/ImagePreview.tsx) 和 [ONNX 推理方法](src/shared/inference/index.ts)。[图像处理子进程](src/app/main/inference.ts)按任务调用各自的 `services/engine.ts`，文字识别和人像分割算法分别维护。
- **截图与批量加水印**共用[水印面板](src/shared/components/WatermarkDialog/WatermarkDialog.tsx)和[画布绘制方法](src/shared/utils/watermark/index.ts)。PDF 模块通过应用层调用文字识别，构建时复制 PDF.js 所需的本地字体、字符映射和解码资源。
- **系统能力**通过 [预加载脚本](src/app/preload/index.ts) 提供给页面。剪贴板、图片保存和本地存储放在 `src/platform/`，屏幕采集和框选浮层由截图模块维护。
- **本地数据**由 [本地存储模块](src/platform/storage/index.ts) 分开保存。应用用户数据目录下的 `settings.json` 存放全局设置，`modules/` 下的 `calendar`、`notes`、`tasks`、`pets` 目录各自用 `data.json` 保存日程、便签、待办和宠物档案。

新增工具时，在 `src/modules/` 中实现页面，在 [toolNames.ts](src/shared/contracts/tools/toolNames.ts) 声明标识和名称，在 [toolGroups.ts](src/shared/contracts/tools/toolGroups.ts) 选择分组，再到 [icons.ts](src/app/registry/icons.ts) 和 [tools.tsx](src/app/registry/tools.tsx) 注册图标、按需加载的页面和所需回调。

## 代码检查

[截屏验证记录](scripts/screenshot/README.md)说明了性能基准、离线样张测试及仍需真机验证的项目。

项目使用 [micro-tools 的 packages-dev](https://github.com/micro-scaff/micro-tools/tree/main/packages-dev) 发布的四个配置包。运行 `npm run lint` 检查文件行数、脚本、样式和文档，`npm run lint:fix` 自动修复格式并重新检查行数。类型检查可通过 `npm run typecheck` 单独执行。

`src/` 内单个源码文件的上限为 **200 行**，包含空行和注释。使用中文注释说明关键约束和边界情况。`deskhub/singleExport` 检查实现文件的导出数量，允许在 `index.ts` 中集中转出，跳过 `.d.ts` 声明文件。

`@/*` 在 [tsconfig.json](tsconfig.json) 中直接映射到 `./src/*`，与 [Electron Vite 配置](electron.vite.config.ts) 的别名保持一致。

| 命令                    | 配置或脚本                                 | 检查范围                                          |
| ----------------------- | ------------------------------------------ | ------------------------------------------------- |
| `npm test`              | [tests](tests/register.mjs)                | 主窗口、工具注册与各模块的业务回归测试            |
| `npm run lint:lines`    | [check-lines.mjs](scripts/check-lines.mjs) | `src/` 下的脚本、组件、样式和 HTML                |
| `npm run lint:eslint`   | `@mt-kit/eslint-config` 的 `REACT` 预设    | JS、TS、TSX、JSON、单文件导出数量和模块边界       |
| `npm run lint:css`      | `@mt-kit/stylelint-config/react`           | CSS 与 CSS Modules，包括样式格式化                |
| `npm run lint:prettier` | `@mt-kit/prettier-config`                  | Markdown、HTML 和 YAML                            |
| `npm run typecheck`     | `@mt-kit/ts-config/base.json`              | Electron 主进程、预加载脚本、React 页面和构建配置 |

编辑器保存时，脚本和 JSON 交给 ESLint 修复，样式交给 Stylelint 修复。Prettier 配置在 [package.json](package.json) 中，Stylelint 也会读取这份配置。
