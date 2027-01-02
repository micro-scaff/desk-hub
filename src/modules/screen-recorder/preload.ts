/**
 * 暴露录屏窗口所需的受限 IPC 接口。
 */
import {
  ipcRenderer
} from "electron";

import type {
  IControl,
  IMedia
} from "./types";

function listen<T>(name:string, callback:(value:T)=>void):()=>void {
  const listener = (_event:Electron.IpcRendererEvent, value:T):void => {
    callback(value);
  };

  ipcRenderer.on(`recorder:${name}`, listener);

  return () => {
    ipcRenderer.removeListener(`recorder:${name}`, listener);
  };
}

/**
 * 录屏预加载桥，按固定频道转发录制控制、媒体数据和本地编辑指令。
 */
const recorder: IControl & IMedia = {
  begin: (...args) => {
    return ipcRenderer.invoke("recorder:begin", ...args);
  },
  chunk: (...args) => {
    return ipcRenderer.invoke("recorder:chunk", ...args);
  },
  finish: (...args) => {
    return ipcRenderer.invoke("recorder:finish", ...args);
  },
  history: (...args) => {
    return ipcRenderer.invoke("recorder:history", ...args);
  },
  remove: (...args) => {
    return ipcRenderer.invoke("recorder:remove", ...args);
  },
  saveDraft: (...args) => {
    return ipcRenderer.invoke("recorder:saveDraft", ...args);
  },
  exportMedia: (...args) => {
    return ipcRenderer.invoke("recorder:exportMedia", ...args);
  },
  waveform: (...args) => {
    return ipcRenderer.invoke("recorder:waveform", ...args);
  },
  transcribe: (...args) => {
    return ipcRenderer.invoke("recorder:transcribe", ...args);
  },
  detectSilence: (...args) => {
    return ipcRenderer.invoke("recorder:detectSilence", ...args);
  },
  live: (...args) => {
    return ipcRenderer.invoke("recorder:live", ...args);
  },
  engine: (...args) => {
    return ipcRenderer.invoke("recorder:engine", ...args);
  },
  configure: (...args) => {
    return ipcRenderer.invoke("recorder:configure", ...args);
  },
  directory: (...args) => {
    return ipcRenderer.invoke("recorder:directory", ...args);
  },
  space: (...args) => {
    return ipcRenderer.invoke("recorder:space", ...args);
  },
  probe: (...args) => {
    return ipcRenderer.invoke("recorder:probe", ...args);
  },
  sources: (...args) => {
    return ipcRenderer.invoke("recorder:sources", ...args);
  },

  /**
   * 查询录屏权限，只在用户点击设置入口时请求打开系统设置。
   * @param openSettings 是否打开 macOS 屏幕录制设置。
   * @returns 当前应用是否已获录屏权限。
   */
  screenAccess(openSettings) {
    return ipcRenderer.invoke("recorder:screenAccess", openSettings);
  },
  select: (...args) => {
    return ipcRenderer.invoke("recorder:select", ...args);
  },
  prepare: (...args) => {
    return ipcRenderer.invoke("recorder:prepare", ...args);
  },
  release: (...args) => {
    return ipcRenderer.invoke("recorder:release", ...args);
  },
  region: (...args) => {
    return ipcRenderer.invoke("recorder:region", ...args);
  },
  overlay: (...args) => {
    return ipcRenderer.invoke("recorder:overlay", ...args);
  },
  submit: (...args) => {
    ipcRenderer.send("recorder:submit", ...args);
  },

  /**
   * 将正在绘制的笔迹增量或最新图形转交录制端。
   * @param mark 本帧草稿，省略时取消。
   * @returns {void} 无返回值。
   */
  draft(mark) {
    ipcRenderer.send("recorder:draft", mark);
  },

  /**
   * 接收尚未提交的标注，不改变撤销记录。
   * @param callback 更新临时画布。
   * @returns 取消订阅的函数。
   */
  onDraft(callback) {
    return listen("draft", callback);
  },
  marks: callback => {
    return listen("marks", callback);
  },
  signal: callback => {
    return listen("signal", callback);
  },

  /**
   * 监听主窗口是否可显示录制预览。
   * @param callback 窗口可见性变化时执行的函数。
   * @returns 解除监听的函数。
   */
  onVisibility(callback) {
    return listen("visibility", callback);
  },
  update: (...args) => {
    ipcRenderer.send("recorder:update", ...args);
  },
  status: callback => {
    return listen("status", callback);
  },
  action: (...args) => {
    ipcRenderer.send("recorder:action", ...args);
  },
  onAction: callback => {
    return listen("onAction", callback);
  },
  appStart: (...args) => {
    return ipcRenderer.invoke("recorder:appStart", ...args);
  },
  appStop: (...args) => {
    ipcRenderer.send("recorder:appStop", ...args);
  },
  appSamples: callback => {
    return listen("appSamples", callback);
  }
};

export default recorder;
