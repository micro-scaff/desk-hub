/** 根据漫游偏好管理右键观察器，并将屏幕落点转换为浮层局部坐标。 */
import type {
  BrowserWindow
} from "electron";

import watchRightClick from "../../platform/pointer/watchRightClick";
import kinds from "../../species/kinds";
import careStatus from "../../reminders/main/careStatus";

/**
 * 只在可见且至少一只宠物已启用活泼定位时观察右键，过滤其他屏幕和系统保留区域。
 * @param win 承载宠物的桌面浮层。
 * @returns 用最新档案同步观察状态的方法。
 */
export default function watchDestination(win: BrowserWindow): (active?: boolean) => void {
  let release: (() => void) | undefined;

  /**
   * 释放当前观察器，允许窗口恢复后重新订阅。
   * @returns {void} 无返回值。
   */
  const stop = (): void => {
    release?.();
    release = undefined;
  };

  win.on("hide", stop);
  win.once("closed", stop);

  return (active = true) => {
    const {
      home
    } = careStatus;

    const enabled = active && home && kinds.some(kind => {
      const pet = home[kind];

      return pet?.roaming && pet.roamingMode === "active" && pet.rightClickMove;
    });

    if (!enabled) {
      stop();

      return;
    }

    if (release) {
      return;
    }

    try {
      release = watchRightClick(point => {
        if (win.isDestroyed() || !win.isVisible()) {
          return;
        }

        const bounds = win.getBounds();

        const x = point.x - bounds.x;

        const y = point.y - bounds.y;

        if (x >= 0 && y >= 0 && x < bounds.width && y < bounds.height) {
          win.webContents.send("pets:destination", x, y);
        }
      });
    } catch (error) {
      console.warn(error);

      release = () => {
        return undefined;
      };
    }
  };
}
