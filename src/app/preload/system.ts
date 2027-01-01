/**
 * 向渲染进程提供应用设置、快捷键与更新相关的系统接口。
 */
import {
  ipcRenderer
} from "electron";

import type {
  ISettings,
  TLoginItem,
  TSettingsPatch
} from "@/settings/schema";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import type {
  IUpdateInfo
} from "../main/updater";
import listen from "./listen";

/**
 * 为应用设置、全局快捷键和版本更新提供主进程调用入口。
 */
const system = {

  /**
   * 在 macOS 上查询主窗口录制快捷键时的 Fn 状态。
   * @param physicalOnly 是否只读取实体 Fn 状态，默认沿用系统的修饰键标记。
   * @returns 当前是否按下 Fn，其他平台返回 false。
   */
  fnPressed: (physicalOnly = false): boolean => {
    return process.platform === "darwin" && ipcRenderer.sendSync("shortcut:fn", physicalOnly) === true;
  },

  /**
   * 读取主进程持有的应用设置。
   * @returns 当前生效的完整设置。
   */
  settings: (): Promise<ISettings> => {
    return ipcRenderer.invoke("settings:read");
  },

  /**
   * 提交用户确认的重置范围，应用将在重启时执行清理。
   * @param clearPets 是否同时清空宠物档案。
   * @returns 重启请求已受理的任务。
   */
  resetApp: (clearPets: boolean): Promise<void> => {
    return ipcRenderer.invoke("settings:reset", clearPets);
  },

  /**
   * 读取或更改当前用户的开机启动状态。
   * @param enabled 期望的开机启动状态，省略时仅读取。
   * @returns 系统返回的登录项状态。
   */
  loginItem: (enabled?: boolean): Promise<TLoginItem> => {
    return ipcRenderer.invoke("settings:login-item", enabled);
  },

  /**
   * 手动检查是否有可用的应用更新。
   * @returns 本机版本、最新版本及更新状态。
   */
  checkForUpdates: (): Promise<IUpdateInfo> => {
    return ipcRenderer.invoke("update:check");
  },

  /**
   * 订阅版本检查和安装包状态的变化。
   * @param callback 接收最新版本信息的回调。
   * @returns 取消更新监听的函数。
   */
  onUpdate: (callback: (info: IUpdateInfo) => void) => {
    return listen("update:result", callback);
  },

  /**
   * 请求系统浏览器打开最近一次检查得到的发布页。
   * @returns 系统处理打开请求后完成的任务。
   */
  openRelease: (): Promise<void> => {
    return ipcRenderer.invoke("update:open");
  },

  /**
   * 请求下载用户已确认版本的 Windows 更新包。
   * @param version 与最近检查结果一致的目标版本号。
   * @returns 主进程完成下载操作的任务。
   */
  downloadUpdate: (version: string): Promise<void> => {
    return ipcRenderer.invoke("update:download", version);
  },

  /**
   * 请求安装已准备就绪的 Windows 更新包。
   * @param version 用户确认安装的目标版本号。
   * @returns 主进程处理安装请求后完成的任务。
   */
  installUpdate: (version: string): Promise<void> => {
    return ipcRenderer.invoke("update:install", version);
  },

  /**
   * 将本次更改的常规设置合并到最新设置中。
   * @param prefs 待校验并持久化的设置变更。
   * @returns 保存成功后的完整设置。
   */
  saveSettings: (prefs: TSettingsPatch): Promise<ISettings> => {
    return ipcRenderer.invoke("settings:save", prefs);
  },

  /**
   * 独立保存收藏顺序，避免重复注册快捷键。
   * @param favorites 按显示顺序排列的完整收藏列表。
   * @returns 更新收藏后的完整设置。
   */
  saveFavorites: (favorites: TToolId[]): Promise<ISettings> => {
    return ipcRenderer.invoke("settings:favorites", favorites);
  },

  /**
   * 监听主进程广播的设置变化。
   * @param callback 接收已保存设置的回调。
   * @returns 取消设置监听的函数。
   */
  onSettings: (callback: (prefs: ISettings) => void) => {
    return listen("settings:changed", callback);
  },

  /**
   * 查询当前全局截图快捷键的注册状态。
   * @returns 快捷键已注册或截图工具已停用时返回 true。
   */
  shortcutAvailable: (): Promise<boolean> => {
    return ipcRenderer.invoke("shortcut:available");
  },

  /**
   * 在页面切换和文字提取监听器就绪后通知主进程投递待处理请求。
   * @returns {void} 无返回值。
   */
  navigationReady: (): void => {
    ipcRenderer.send("navigation:ready");
  },

  /**
   * 监听主进程发起的页面切换请求。
   * @param callback 接收目标页面标识的回调。
   * @returns 取消导航监听的函数。
   */
  onNavigate: (callback: (page: TPage) => void) => {
    return listen("navigate", callback);
  },

  /**
   * 监听从截图发起的文字提取请求。
   * @param callback 接收 PNG 图片字节的回调。
   * @returns 取消提取请求监听的函数。
   */
  onExtract: (callback: (png: Uint8Array) => void) => {
    return listen("extract", callback);
  }
};

export default system;
