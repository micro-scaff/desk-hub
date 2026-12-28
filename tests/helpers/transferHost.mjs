/** 数据迁移测试使用独立的 Electron 事件和系统文件对话框。 */
import {
  EventEmitter
} from "node:events";
import {
  mock
} from "node:test";

// eslint-disable-next-line unicorn/prefer-event-target -- Electron 的 IPC 接口使用 EventEmitter。
const ipcMain = new EventEmitter();

ipcMain.handlers = new Map();

ipcMain.handle = (channel, handler) => {
  ipcMain.handlers.set(channel, handler);
};

const app = {
  getPath: mock.fn()
};

const dialog = {
  showOpenDialog: mock.fn(),
  showSaveDialog: mock.fn()
};

export {
  ipcMain, app, dialog
};
