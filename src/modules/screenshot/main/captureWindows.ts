/**
 * 维护活动浮层与待命空白窗口，统一处理停用、显示器变化和应用退出。
 */
import {
  app
} from "electron";

import type ICaptureHost from "./ICaptureHost";
import overlayPool from "./overlayPool";
import {
  createOverlays
} from "./overlays";
import {
  watchDisplays
} from "./screens";

interface IWindows {
  overlays: ReturnType<typeof createOverlays>;
  prepare: () => void;
  waitForActivation: ReturnType<typeof overlayPool>["waitForActivation"];
  readonly quitting: boolean;
  setEnabled: (next: boolean) => void;
}

/**
 * 在普通截图可操作后补充下一次需要的空白页面。滚动截图等采集结束再预热。
 * @param create 创建一个隐藏浮层的窗口工厂。
 * @param session 当前截图的模式。
 * @param session.scroll 本轮是否正在滚动截图。
 * @param current 获取当前会话控制器，无会话时返回空。
 * @param reset 显示器变更时丢弃历史选区。
 * @returns 窗口调度、预热开关和退出状态。
 */
export default function captureWindows(
    create: ICaptureHost["createOverlay"],
    session: { scroll: boolean },
    current: () => AbortController | undefined,
    reset: () => void
): IWindows {
  const pool = overlayPool(create);

  let enabled = false;

  let quitting = false;

  const overlays = createOverlays(pool.take, () => {
    if (!session.scroll) {
      prepare(true);
    }
  });

  /**
   * 启动和普通截图显示后逐屏预热，截图结束时一次补齐缺少的窗口。
   * @param shown 是否刚完成本次显示，仍需优先处理第一轮交互。
   * @param background 是否在每次创建窗口后让出主进程。
   * @returns {void} 无返回值。
   */
  function prepare(shown = false, background = shown): void {
    if (enabled && !quitting && (shown || !current())) {
      pool.prepare(background);
    }
  }

  /**
   * 取消当前会话并释放其全部浮层。
   * @returns {void} 无返回值。
   */
  function cancel(): void {
    current()?.abort();
    overlays.finish();
  }

  const stopWatching = watchDisplays(() => {
    reset();
    cancel();
    pool.clear();
    prepare();
  });

  app.once("before-quit", () => {
    quitting = true;
    stopWatching();
    pool.clear();
    cancel();
  });

  return {
    overlays,
    prepare,
    waitForActivation: pool.waitForActivation,
    get quitting() {
      return quitting;
    },

    /**
     * 根据工具开关准备或释放空白浮层。
     * @param next 是否启用普通截图或滚动截图。
     * @returns {void} 无返回值。
     */
    setEnabled(next: boolean): void {
      enabled = next;
      next ? prepare(false, true) : pool.clear();
    }
  };
}
