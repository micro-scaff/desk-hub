/** 向仍然可用的庭院和桌面窗口分发提醒。 */
import type ICard from "../domain/ICard";
import type IReminderHost from "../../types/host/IReminderHost";

/**
 * 同步庭院与桌面提示，一个窗口已关闭时仍通知另一个窗口。
 * @param host 宠物窗口宿主。
 * @param next 当前有效的提醒，留空时收起。
 * @returns {void} 无返回值。
 */
export default function notifyWindows(host: IReminderHost, next?: ICard): void {
  for (const target of [
    host.desktop(),
    host.main
  ]) {
    if (target && !target.isDestroyed()) {
      try {
        target.webContents.send("pets:reminder", next);
      } catch (error) {
        console.warn(error);
      }
    }
  }
}
