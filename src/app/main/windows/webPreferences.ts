import {
  join
} from "node:path";

// 主窗口和截图浮层共享隔离配置，只通过预加载脚本访问系统能力。
const webPreferences = {
  preload: join(__dirname, "../preload/index.js"),
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false
};

export default webPreferences;
