# DeskHub

桌面工具集散中心，持续增加各种常用工具。

## 本地运行

使用 Node.js 24 和 npm，在仓库根目录执行 `npm ci`，再运行 `npm run dev`。使用 `npm run lint` 检查模块依赖，`npm run build` 执行类型检查并构建，`npm start` 运行构建结果。

在 Apple Silicon Mac 上运行 `npm run pack:mac` 生成 DMG，在 Windows x64 上运行 `npm run pack:win` 生成安装程序。产物位于 `release/`。

## 使用

- 默认截图快捷键为 macOS 的 `⌘ Shift 2` 和 Windows 的 `Alt Shift S`。首次在 macOS 截图时，按系统提示授予屏幕录制权限。框选后可标注、保存或提取文字，按 Esc 取消。
- 图片转文字和证件照换底支持拖放、粘贴或打开本地图片。模型随程序分发，来源和许可见 [NOTICE](resources/models/NOTICE.txt)。
- 中国日历内置 2026、2027 年中国大陆放假调休安排，日程保存在应用用户数据目录。
- 设置中可以调整工具开关、截图快捷键、常驻行为和主题。默认主题色为 `#8050C7`。

## 模块边界

各工具位于 `src/modules/`，独立维护页面和业务逻辑。新增工具时，在 `src/shared/contracts/tools.ts` 声明名称与标识，在 `src/app/registry/tools.tsx` 注册按需加载的页面。跨模块操作由应用层传递回调，工具之间的直接导入由 ESLint 检查。

系统接口放在 `src/platform/`，渲染进程通过 `src/app/preload/` 提供的接口访问。跨工具复用的图片和推理方法位于 `src/shared/`，主题变量由 `src/theme/` 统一管理。
