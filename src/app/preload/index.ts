import {
  contextBridge,
  ipcRenderer
} from "electron";

import calendarHolidays from "@/modules/calendar/preload";
import homePresentation from "@/app/onboarding/preload";
import type {
  INote
} from "@/modules/notes/types";
import {
  notes
} from "@/modules/notes/preload";
import office from "@/shared/office/preload";
import recorder from "@/modules/screen-recorder/preload";
import scroll from "@/modules/scroll/preload";
import {
  pets
} from "@/modules/pets/preload";
import {
  capture
} from "@/modules/screenshot/preload";
import {
  pin
} from "@/modules/screenshot/pinPreload";
import {
  rename
} from "@/modules/rename/preload";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";
import markdown from "@/shared/markdown/preload";

import transfer from "./transfer";
import onAgendaOpen from "./onAgendaOpen";
import output from "./output";
import listen from "./listen";
import system from "./system";
import data from "./data";

/**
 * 组合各工具与公共系统能力的受限接口，供隔离环境中的渲染页面使用。
 */
const deskHub = {
  homePresentation,

  /**
   * 通知主进程一次工具操作已成功完成，不传递用户处理的内容。
   * @returns {void} 无返回值。
   */
  toolCompleted: (): void => {
    ipcRenderer.send("tool:completed");
  },

  /**
   * 读取启动时根据系统偏好选定的语言。
   * @returns 各个窗口共用的语言标识。
   */
  language: (): Promise<"zh-CN" | "en-US"> => {
    return ipcRenderer.invoke("app:language");
  },
  calendarHolidays,
  recorder,
  onAgendaOpen,
  markdown,
  office,
  output,

  /**
   * 提交截图调色板及画笔设置供主进程校验和保存。
   * @param value 待校验的绘图偏好。
   * @returns 偏好保存成功后完成的任务。
   */
  savePalette: (value: unknown): Promise<void> => {
    return ipcRenderer.invoke("settings:palette", value);
  },
  transfer,

  /**
   * 监听数据迁移结果，供页面按需刷新本地状态。
   * @param callback 接收已导入存档类别的回调。
   * @returns 取消本次导入监听的函数。
   */
  onImported: (callback: (keys: TTransferKey[]) => void) => {
    return listen("transfer:imported", callback);
  },
  capture: {
    ...capture,
    ...scroll
  },
  pin,
  rename,
  notes,
  pets,

  /**
   * 在主窗口与独立便签之间同步已保存的数据。
   * @param callback 接收最新便签列表的回调。
   * @returns 取消便签监听的函数。
   */
  onNotes: (callback: (items: INote[]) => void) => {
    return listen("notes:changed", callback);
  },

  /**
   * 通过系统对话框将处理结果保存到本地。
   * @param bytes 文件内容。
   * @param name 含扩展名的建议文件名。
   * @param mode 另存已产出的副本时传入 copy，避免重复记录工具操作。
   * @returns 文件是否已写入，取消保存时返回 false。
   */
  saveFile: (bytes: Uint8Array, name: string, mode?: "copy"): Promise<boolean> => {
    return ipcRenderer.invoke("file:export", bytes, name, mode);
  },
  mac: process.platform === "darwin",
  windows: process.platform === "win32",
  ...system,
  ...data
};

contextBridge.exposeInMainWorld("deskHub", deskHub);

/**
 * 预加载脚本向渲染页面开放的 DeskHub 接口类型。
 */
export type TDeskHub = typeof deskHub;
