/**
 * 使用与窗口模拟器相同的事件生命周期，额外提供电源和空闲状态。
 */
import {
  EventEmitter
} from "node:events";

/**
 * 提供可替换的系统空闲时间和状态查询，供提醒调度测试使用。
 */
const powerMonitor = new EventEmitter(); // eslint-disable-line unicorn/prefer-event-target -- Electron 的消息和电源监听器均采用 EventEmitter。

/**
 * 模拟宠物提醒模块收发主进程消息的事件源。
 */
const ipcMain = new EventEmitter(); // eslint-disable-line unicorn/prefer-event-target -- 使用与 Electron 一致的事件签名。

/**
 * 模拟用户刚刚操作过电脑的情况。
 * @returns 系统空闲秒数，默认返回零。
 */
powerMonitor.getSystemIdleTime = () => {
  return 0;
};

/**
 * 为提醒测试提供默认的用户活动状态。
 * @returns 表示用户活跃的状态值。
 */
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
  readData,
  writeData
} from "./petDesktop.mjs";
