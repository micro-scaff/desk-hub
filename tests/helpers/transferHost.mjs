/**
 * 数据迁移测试使用独立的 Electron 事件和系统文件对话框。
 */
import {
  EventEmitter
} from "node:events";
import {
  mock
} from "node:test";

/**
 * 收集迁移 IPC 请求处理器并转发测试事件。
 */
const ipcMain = new EventEmitter(); // eslint-disable-line unicorn/prefer-event-target -- Electron 的 IPC 接口使用 EventEmitter。

ipcMain.handlers = new Map();

/**
 * 按通道保存迁移请求处理器，供测试主动触发。
 * @param channel 迁移请求的通道名。
 * @param handler 待调用的主进程处理函数。
 * @returns {void} 无返回值。
 */
ipcMain.handle = (channel, handler) => {
  ipcMain.handlers.set(channel, handler);
};

/**
 * 为迁移测试提供可替换的应用目录查询。
 */
const app = {
  getPath: mock.fn()
};

/**
 * 模拟导入和导出时的文件选择对话框。
 */
const dialog = {
  showOpenDialog: mock.fn(),
  showSaveDialog: mock.fn()
};

export {
  ipcMain, app, dialog
};
