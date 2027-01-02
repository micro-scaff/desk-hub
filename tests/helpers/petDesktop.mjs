/**
 * 模拟宠物模块的内存存档、窗口事件与显示器工作区。
 */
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

/**
 * 模拟应用生命周期事件的独立事件源。
 */
const app = events();

/** 通过内存事件验证隔离桥的消息传递和解除订阅。 */
const ipcRenderer = events();

/**
 * 记录桌面宠物窗口的 macOS 面板配置请求。
 */
const configureMacPanel = mock.fn();

/**
 * 模拟桌面右键监听，并为每次注册生成独立的取消监听函数。
 */
const watchRightClick = mock.fn(() => {
  return mock.fn();
});

/**
 * 模拟系统休眠和唤醒等电源事件。
 */
const powerMonitor = events();

/**
 * 模拟显示器工作区查询及屏幕变更事件。
 */
const screen = events();

/**
 * 将测试指定的窗口边界作为匹配显示器的工作区。
 * @param bounds 待匹配的窗口边界。
 * @returns 使用给定工作区的模拟显示器。
 */
screen.getDisplayMatching = bounds => {
  return {
    workArea: bounds
  };
};

/**
 * 记录桌面宠物注册的主进程请求处理器，供测试直接调用。
 */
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

/**
 * 桌面宠物测试使用的内存存档与写入故障标记。
 */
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
 * 从测试内存读取当前宠物档案。
 * @returns 宠物档案副本或未创建时的空值。
 */
function readHome() {
  return readData("pets");
}

/**
 * 保存到与测试窗口共用的内存档案，同时保留只读故障模拟。
 * @param home 待写入的完整档案。
 * @returns {void} 无返回值。
 */
function writeHome(home) {
  writeData("pets", home);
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
  ipcRenderer,
  data,
  readData,
  writeData,
  readHome,
  writeHome,
  BrowserWindow
};
