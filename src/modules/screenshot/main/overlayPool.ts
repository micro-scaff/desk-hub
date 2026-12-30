import {
  screen
} from "electron";
import type {
  BrowserWindow,
  Display,
  Rectangle
} from "electron";

interface ISlot {
  win: BrowserWindow;
  id: number;
  display: Display;
  activated: Promise<void>;
  detach: () => void;
  dispose: () => void;
}

interface IPool {
  prepare: () => void;
  clear: () => void;
  take: (display: Display) => BrowserWindow;
  waitForActivation: (id: number) => Promise<void> | undefined;
}

/**
 * 预加载一次性空白浮层，待命时不取屏，也不保留上次的画面。
 * @param create 按屏幕逻辑边界创建隐藏窗口的工厂。
 * @returns 按显示器准备、领取和释放浮层的窗口池。
 */
export default function overlayPool(create: (bounds: Rectangle) => BrowserWindow): IPool {
  const idle = new Map<number, ISlot>();

  let scheduled: NodeJS.Immediate | undefined;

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
      activated,
      detach,
      dispose
    });
    win.once("closed", dispose);
    contents.once("render-process-gone", dispose);
    contents.once("did-fail-load", dispose);
  }

  function stopScheduled(): void {
    if (!scheduled) {
      return;
    }

    clearImmediate(scheduled);
    scheduled = undefined;
  }

  function prepare(): void {
    if (scheduled) {
      return;
    }

    // 避开主窗口首次显示、截图完成及剪贴板交付所在的调用栈。
    scheduled = setImmediate(() => {
      scheduled = undefined;

      for (const display of screen.getAllDisplays()) {
        if (!idle.has(display.id)) {
          try {
            standby(display);
          } catch (error) {

            // 预热失败时留给下一次截图按需创建，不循环重试。
            console.warn("截图浮层预加载失败", error);
          }
        }
      }
    });
  }

  function clear(): void {
    stopScheduled();

    for (const slot of idle.values()) {
      slot.dispose();
    }
  }

  function take(display: Display): BrowserWindow {
    stopScheduled();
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
        slot.detach();

        return slot.win;
      }

      slot.dispose();
    }

    return create(display.bounds);
  }

  return {
    prepare,
    clear,
    take,
    waitForActivation: id => {
      for (const slot of idle.values()) {
        if (slot.id === id) {
          return slot.activated;
        }
      }
    }
  };
}
