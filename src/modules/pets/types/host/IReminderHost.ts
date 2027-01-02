/** 提醒服务只接收宿主推送的事项和受限操作。 */
import type {
  BrowserWindow
} from "electron";

import type TCareAction from "../action/TCareAction";
import type TPetKind from "../pet/TPetKind";
import type IDueItem from "../../reminders/domain/IDueItem";

/**
 * 应用宿主提供的窗口与事项数据，宠物模块不反向读取其他工具存档。
 */
interface IReminderHost {
  main: BrowserWindow;

  /**
   * 查询当前可接收提醒的桌面宠物窗口。
   * @returns 现有桌面浮层，尚未创建时返回 undefined。
   */
  desktop: () => BrowserWindow | undefined;

  /**
   * 查询决定提醒来源和展示方式的工具开关。
   * @returns 待办、日历和桌面宠物的启用状态。
   */
  enabled: () => Record<"tasks" | "calendar" | "pets", boolean>;
  items: Record<IDueItem["type"], IDueItem[]>;

  /**
   * 请求主进程结算提醒触发的宠物照顾事件。
   * @param kind 提醒关联的宠物种类。
   * @param action 用户选择的照顾操作或错过喂食的事件。
   * @returns {void} 无返回值。
   */
  care: (kind: TPetKind, action: TCareAction | "missedFeed") => void;

  /**
   * 从提醒卡片打开关联的待办或日程。
   * @param item 需要在主窗口中定位的到期事项。
   * @returns {void} 无返回值。
   */
  open: (item: IDueItem) => void;
}

export type { IReminderHost as default };
