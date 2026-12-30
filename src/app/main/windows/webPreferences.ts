import {
  join
} from "node:path";

// 主窗口和截图浮层共享隔离配置，只通过预加载脚本访问系统能力。
/**
 * 各窗口共用的预加载入口和渲染进程隔离设置。
 */
const webPreferences = {
  preload: join(__dirname, "../preload/index.js"),
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false
};

export default webPreferences;
