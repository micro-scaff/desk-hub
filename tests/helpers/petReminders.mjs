/** 使用与窗口模拟器相同的事件生命周期，额外提供电源和空闲状态。 */
import {
  EventEmitter
} from "node:events";

// eslint-disable-next-line unicorn/prefer-event-target -- Electron 的消息和电源监听器均采用 EventEmitter。
const powerMonitor = new EventEmitter();

// eslint-disable-next-line unicorn/prefer-event-target -- 使用与 Electron 一致的事件签名。
const ipcMain = new EventEmitter();

powerMonitor.getSystemIdleTime = () => {
  return 0;
};

powerMonitor.getSystemIdleState = () => {
  return "active";
};

export {
  ipcMain, powerMonitor
};
export {
  app,
  data,
  BrowserWindow,
  pathFor,
  readData,
  writeData
} from "./petDesktop.mjs";
