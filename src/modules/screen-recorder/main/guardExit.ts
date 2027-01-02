/**
 * 将应用退出保护绑定到正在启动或写盘的录制任务。
 */
import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";

interface IRequest {
  id?: string;
}

/**
 * 收到主动退出请求时等待编码器写完尾段与素材清单，异常进程交给下次启动恢复。
 * @param main 录制任务所在窗口。
 * @returns 标记录制开始和写盘结束的接口。
 */
export default function guardExit(main: BrowserWindow): {
  start: (begin: () => Promise<string>) => Promise<string>;
  end: (id: string) => void;
} {
  let active: IRequest | undefined;

  let quitting = false;

  let timer: ReturnType<typeof setTimeout> | undefined;

  /**
   * 解除当前会话的保护，收到退出请求时继续关闭应用。
   * @returns {void} 无返回值。
   */
  function release(): void {
    active = undefined;
    clearTimeout(timer);

    if (quitting) {
      quitting = false;
      setImmediate(() => {
        app.quit();
      });
    }
  }

  app.on("before-quit", event => {
    if (!active || main.isDestroyed()) {
      return;
    }

    event.preventDefault();

    if (!quitting) {
      quitting = true;
      main.webContents.send("recorder:onAction", "stop");
      timer = setTimeout(release, 30_000);
    }
  });
  main.webContents.on("render-process-gone", release);
  onDocumentNavigation(main.webContents, release);

  return {

    /**
     * 在解析保存目录前进入保护，旧页面的迟到异常不能解除新会话的保护。
     * @param begin 创建本次录制索引的任务。
     * @returns 当前录制的编号。
     */
    async start(begin) {
      if (active) {
        throw new Error("已有录制正在进行。");
      }

      const request: IRequest = {};

      active = request;

      try {
        request.id = await begin();

        return request.id;
      } catch (error) {
        if (active === request) {
          release();
        }

        throw error;
      }
    },

    /**
     * 仅当前录制的收尾或放弃操作能够解除保护。
     * @param id 已结束的录制编号。
     * @returns {void} 无返回值。
     */
    end(id) {
      if (id && active?.id === id) {
        release();
      }
    }
  };
}
