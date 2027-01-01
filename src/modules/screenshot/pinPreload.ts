/**
 * 向隔离的贴图窗口和管理面板提供贴图通信接口。
 */
import {
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";

import type {
  IPinView,
  TPinCommand
} from "./types";
import type IPinState from "./types/IPinState";
import type IPinPanel from "./types/IPinPanel";
import type TPinSource from "./types/TPinSource";
import type TPinManage from "./types/TPinManage";
import type TPinChange from "./types/TPinChange";

function listen<T>(name: string, callback: (value: T) => void): () => void {
  const handler = (_event: IpcRendererEvent, value: T): void => {
    callback(value);
  };

  ipcRenderer.on(name, handler);

  return () => {
    ipcRenderer.off(name, handler);
  };
}

/**
 * 向渲染进程提供贴图操作通道，单张贴图只能访问自身，跨窗口管理由主窗口发起。
 */
export const pin = {

  /**
   * 用截图选区或编辑器成图创建独立贴图窗口。
   * @param png 待显示的 PNG 数据。
   * @param box 原图坐标中的选区位置和尺寸。
   * @returns 贴图创建请求处理完成的信号。
   */
  create: (png: Uint8Array, box: IRect): Promise<void> => {
    return ipcRenderer.invoke("pin:create", png, box);
  },

  /**
   * 从指定来源解析图片或卡片并创建贴图。
   * @param source 剪贴板、图片、网址或卡片内容。
   * @returns 新增贴图请求处理完成的信号。
   */
  add: (source: TPinSource): Promise<void> => {
    return ipcRenderer.invoke("pin:add", source);
  },

  /**
   * 读取发起请求的贴图窗口对应的完整图像。
   * @returns 当前内容版本的 PNG 数据。
   */
  image: (): Promise<Uint8Array> => {
    return ipcRenderer.invoke("pin:image");
  },

  /**
   * 读取当前贴图的显示和编辑状态。
   * @returns 含内容版本与可用操作的窗口快照。
   */
  state: (): Promise<IPinState> => {
    return ipcRenderer.invoke("pin:state");
  },

  /**
   * 由主窗口获取所有贴图与分组的管理信息。
   * @returns 贴图、分组和本地存档摘要。
   */
  panel: (): Promise<IPinPanel> => {
    return ipcRenderer.invoke("pin:panel");
  },

  /**
   * 由主窗口提交贴图分组或批量操作。
   * @param command 包含操作类型和目标的管理命令。
   * @returns 管理请求执行完成的信号。
   */
  manage: (command: TPinManage): Promise<void> => {
    return ipcRenderer.invoke("pin:manage", command);
  },

  /**
   * 更新发起请求的贴图内容或局部预览。
   * @param command 单张贴图的更改类型与参数。
   * @returns 主进程完成变更的信号。
   */
  change: (command: TPinChange): Promise<void> => {
    return ipcRenderer.invoke("pin:change", command);
  },

  /**
   * 切换贴图编辑时使用的临时窗口布局。
   * @param active 是否为标注工具栏预留空间。
   * @returns 窗口布局调整完成的信号。
   */
  workspace: (active: boolean): Promise<void> => {
    return ipcRenderer.invoke("pin:workspace", active);
  },

  /**
   * 报告贴图内容是否就绪，供主进程决定显示或回收窗口。
   * @param success 内容是否加载成功。
   * @returns {void} 无返回值。
   */
  ready: (success: boolean) => {
    ipcRenderer.send("pin:ready", success);
  },

  /**
   * 请求将当前贴图移到桌面指定位置，已选贴图可一起移动。
   * @param x 窗口左上角的全局逻辑横坐标。
   * @param y 窗口左上角的全局逻辑纵坐标。
   * @returns {void} 无返回值。
   */
  move: (x: number, y: number) => {
    ipcRenderer.send("pin:move", x, y);
  },

  /**
   * 按指针命中结果切换透明区域的鼠标穿透。
   * @param active 是否将鼠标事件交给下方窗口。
   * @returns {void} 无返回值。
   */
  passthrough: (active: boolean) => {
    ipcRenderer.send("pin:pass", active);
  },

  /**
   * 调整当前贴图的缩放、透明度或置顶状态。
   * @param command 要执行的视图命令。
   * @param delta 缩放或透明度增量，默认值为零。
   * @returns 调整后实际生效的视图状态。
   */
  adjust: (command: TPinCommand, delta = 0): Promise<IPinView> => {
    return ipcRenderer.invoke("pin:adjust", command, delta);
  },

  /**
   * 请求关闭发起调用的贴图窗口。
   * @returns {void} 无返回值。
   */
  close: () => {
    ipcRenderer.send("pin:close");
  },

  /**
   * 请求在当前贴图上打开原生右键菜单。
   * @returns {void} 无返回值。
   */
  menu: () => {
    ipcRenderer.send("pin:menu");
  },

  /**
   * 订阅当前贴图的内容版本和显示状态变化。
   * @param callback 接收最新贴图状态的回调。
   * @returns 解除此项订阅的函数。
   */
  onState: (callback: (value: IPinState) => void) => {
    return listen("pin:state", callback);
  },

  /**
   * 监听贴图集合变动，通知管理面板重新读取清单。
   * @param callback 清单发生变化时执行的回调。
   * @returns 移除清单更新监听的函数。
   */
  onUpdate: (callback: () => void) => {
    return listen("pin:update", callback);
  },

  /**
   * 监听主进程向当前贴图发送的操作命令。
   * @param callback 分派贴图命令的回调。
   * @returns 移除命令监听的函数。
   */
  onCommand: (callback: (command: TPinCommand) => void) => {
    return listen("pin:command", callback);
  }
};
