/** 模拟宠物模块的内存存档、窗口事件与显示器工作区。 */
import {
  EventEmitter
} from "node:events";
import {
  mock
} from "node:test";

/**
 * 生成与 Electron 相同的订阅与移除接口。
 * @returns 独立的事件总线。
 */
function events() {
  // eslint-disable-next-line unicorn/prefer-event-target -- 原生窗口和 WebContents 均使用 EventEmitter。
  return new EventEmitter();
}

const app = events();

const configureMacPanel = mock.fn();

const watchRightClick = mock.fn(() => {
  return mock.fn();
});

const powerMonitor = events();

const screen = events();

screen.getDisplayMatching = bounds => {
  return {
    workArea: bounds
  };
};

const ipcMain = {

  /**
   * 保存被测模块注册的请求处理器。
   * @param channel 请求名称。
   * @param handler 接收请求的函数。
   * @returns {void} 无返回值。
   */
  handle(channel, handler) {
    ipcMain[channel] = handler;
  }
};

const data = {};

/**
 * 在每次读取时模拟从磁盘还原对象。
 * @param key 模块名。
 * @returns 当前存档的副本。
 */
function readData(key) {
  return structuredClone(data[key]);
}

/**
 * 模拟持久化与写入失败。
 * @param key 模块名。
 * @param home 操作后的完整档案。
 * @returns {void} 无返回值。
 */
function writeData(key, home) {
  if (data.readOnly) {
    throw new Error("写入失败");
  }

  data[key] = structuredClone(home);
}

/**
 * 模拟独立消息通道和窗口关闭，并记录是否显示与当前工作区。
 * @param options 主窗口边界或宠物窗口的完整构造参数。
 * @returns 独立的模拟窗口。
 */
function BrowserWindow(options) {
  const win = events();

  const contents = events();

  contents.ipc = events();
  contents.send = mock.fn();
  win.webContents = contents;
  win.options = options;

  win.getBounds = () => {
    return options;
  };

  win.setBounds = mock.fn();
  win.setVisibleOnAllWorkspaces = mock.fn();
  win.setHiddenInMissionControl = mock.fn();
  win.setIgnoreMouseEvents = mock.fn();
  win.opacity = 1;

  win.getOpacity = () => {
    return win.opacity;
  };

  win.setOpacity = mock.fn(value => {
    win.opacity = value;
  });

  win.isDestroyed = () => {
    return Boolean(win.closed);
  };

  win.destroy = () => {
    win.closed = true;
    win.emit("closed");
  };

  win.showInactive = () => {
    win.opacityOnShow = win.opacity;
    win.shown = true;
  };

  win.hide = () => {
    win.opacityOnHide = win.opacity;
    win.shown = false;
    win.emit("hide");
  };

  win.isVisible = () => {
    return Boolean(win.shown);
  };

  return win;
}

export default configureMacPanel;

export {
  app,
  watchRightClick,
  powerMonitor,
  screen,
  ipcMain,
  data,
  readData,
  writeData,
  BrowserWindow
};
