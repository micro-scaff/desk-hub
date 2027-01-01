/**
 * 预热各屏空白页面，领取后与后续会话隔离。
 */
import {
  screen
} from "electron";
import type {
  BrowserWindow,
  Display,
  Rectangle
} from "electron";

import createOverlaySchedule from "./createOverlaySchedule";
import type captureTiming from "./screens/captureTiming";

interface ISlot {
  win: BrowserWindow;
  id: number;
  display: Display;
  requested: boolean;
  activated: Promise<void>;
  detach: () => void;
  dispose: () => void;
}

interface IPool {
  prepare: (background?: boolean) => void;
  clear: () => void;
  take: (display: Display, mark?: ReturnType<typeof captureTiming>, index?: number) => BrowserWindow;
  waitForActivation: (id: number) => Promise<void> | undefined;
}

/**
 * 预加载一次性空白浮层，待命时不取屏，也不保留上次的画面。
 * @param create 按屏幕逻辑边界创建隐藏窗口的工厂。
 * @returns 按显示器准备、领取和释放浮层的窗口池。
 */
export default function overlayPool(create: (bounds: Rectangle) => BrowserWindow): IPool {
  const idle = new Map<number, ISlot>();

  const schedule = createOverlaySchedule(() => {
    return screen.getAllDisplays().filter(display => {
      return !idle.has(display.id);
    });
  }, standby);

  /**
   * 为一块屏幕准备空白窗口，记录其首帧请求是否已挂起。
   * @param display 需要待命的显示器。
   * @returns {void} 无返回值。
   */
  function standby(display: Display): void {
    const win = create(display.bounds);

    const contents = win.webContents;

    const {
      id
    } = contents;

    let wake: () => void;

    // eslint-disable-next-line unicorn/prefer-promise-with-resolvers -- 项目采用 ES2023 类型库。
    const activated = new Promise<void>(resolve => {
      wake = resolve;
    });

    function detach(): void {
      idle.delete(display.id);
      win.off("closed", dispose);
      contents.off("render-process-gone", dispose);
      contents.off("did-fail-load", dispose);
      wake();
    }

    function dispose(): void {
      detach();

      if (!win.isDestroyed()) {
        win.destroy();
      }
    }

    idle.set(display.id, {
      win,
      id,
      display,
      requested: false,
      activated,
      detach,
      dispose
    });
    win.once("closed", dispose);
    contents.once("render-process-gone", dispose);
    contents.once("did-fail-load", dispose);
  }

  /**
   * 取消未开始的预热并销毁全部未领取的空白浮层。
   * @returns {void} 无返回值。
   */
  function clear(): void {
    schedule.cancel();

    for (const slot of idle.values()) {
      slot.dispose();
    }
  }

  /**
   * 只复用布局匹配的窗口，区分已进入首帧等待与仍在加载的页面。
   * @param display 目标屏幕。
   * @param mark 可选的本地计时回调。
   * @param index 本次截图的屏幕序号，从 1 开始。
   * @returns 领取的空白页面或按需创建的浮层。
   */
  function take(display: Display, mark?: ReturnType<typeof captureTiming>, index = 1): BrowserWindow {
    schedule.cancel();
    const slot = idle.get(display.id);

    if (slot) {
      const before = slot.display;

      if (
        !slot.win.isDestroyed() &&
        before.scaleFactor === display.scaleFactor &&
        before.rotation === display.rotation &&
        before.bounds.width === display.bounds.width &&
        before.bounds.height === display.bounds.height
      ) {

        // 唤醒挂起的取图请求。活动窗口表在本轮同步调用中登记完毕，取图随后才继续。
        mark?.screen?.(index, slot.requested ? "warm" : "loading");
        slot.detach();

        return slot.win;
      }

      slot.dispose();
    }

    mark?.screen?.(index, "cold");

    return create(display.bounds);
  }

  return {
    prepare: schedule.prepare,
    clear,
    take,

    /**
     * 在领取或释放前挂起待命窗口的首帧请求。
     * @param id 请求窗口的渲染内容编号。
     * @returns 待命窗口的激活信号，活动窗口无需等待。
     */
    waitForActivation: id => {
      for (const slot of idle.values()) {
        if (slot.id === id) {
          slot.requested = true;

          return slot.activated;
        }
      }
    }
  };
}
