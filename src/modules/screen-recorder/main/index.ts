/**
 * 装配录制会话和媒体服务，仅在录制画面时隐藏主窗口并向合成端同步可见性。
 */
import {
  app,
  powerSaveBlocker
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";

import type {
  IControl
} from "../types";
import registerMedia from "./media";
import registerSources from "./registerSources";
import controls from "./controls";
import monitor from "./monitor";
import appAudio from "./appAudio";

/**
 * 装配录屏来源、分轨存储和独立控制条，仅录音时保留用户对主窗口的显示选择。
 * @param main 主窗口。
 * @param host 窗口装配与跨工具临时隐藏接口。
 * @returns {void} 无返回值。
 */
export default function registerRecorder(main:BrowserWindow, host:Parameters<typeof controls>[1] & {hideExtras: ()=>()=>void}):void {
  registerMedia(main);
  const web = main.webContents;

  const sources = registerSources(main);

  const audio = appAudio(main, sources.current);

  let current:Parameters<IControl["prepare"]>[0] | undefined;

  function bounds():Promise<Rectangle | undefined> {
    return sources.bounds(current?.sourceId ?? "", current?.region);
  }

  const ui = controls(main, host, bounds);

  let cleanup:(()=>void) | undefined;

  let selection: { hidden: boolean } | undefined;

  /**
   * 结束当前框选，仅恢复由这次框选隐藏的窗口。
   * @returns {void} 无返回值。
   */
  function endSelection(): void {
    const hidden = selection?.hidden;

    selection = undefined;

    if (hidden && !main.isDestroyed()) {
      main.show();
    }
  }

  /**
   * 撤销采集和待完成的框选，回收本次录制占用的窗口及系统资源。
   * @returns {void} 无返回值。
   */
  function release():void {
    audio();
    sources.clear();
    ui.stop();
    endSelection();
    current = undefined;
    const dispose = cleanup;

    cleanup = undefined;
    dispose?.();
  }

  web.ipc.handle("recorder:region", async (_event, id:string) => {
    if (selection || current) {
      return;
    }

    const request = {
      hidden: false
    };

    selection = request;

    try {
      const box = await sources.bounds(id);

      if (selection !== request || main.isDestroyed()) {
        return;
      }

      if (!box) {
        throw new Error("显示器不可用，请刷新重选。");
      }

      main.hide();
      request.hidden = true;

      return await ui.overlay(box, true);
    } finally {
      if (selection === request) {
        endSelection();
      }
    }
  });
  web.ipc.handle("recorder:prepare", (_event, options:Parameters<IControl["prepare"]>[0]) => {
    if(current || selection) {
      throw new Error("已有录制正在进行。");
    }

    current = options;
    let restore: (() => void) | undefined;

    let blocker: number | undefined;

    /**
     * 关闭后台限流时页面自身的可见性可能始终为真，使用原生窗口状态判断。
     * @returns {void} 无返回值。
     */
    function syncVisibility(): void {
      if (!main.isDestroyed() && !web.isDestroyed()) {
        web.send("recorder:visibility", main.isVisible() && !main.isMinimized());
      }
    }

    let stop:(()=>void) | undefined;

    cleanup = () => {
      main.off("show", syncVisibility);
      main.off("hide", syncVisibility);
      main.off("minimize", syncVisibility);
      main.off("restore", syncVisibility);
      stop?.();
      restore?.();

      if(blocker !== undefined && powerSaveBlocker.isStarted(blocker)) {
        powerSaveBlocker.stop(blocker);
      }

      if(blocker !== undefined && !main.isDestroyed()) {
        web.setBackgroundThrottling(true);

        if (!options.audioOnly) {
          main.show();
        }
      }
    };

    try{
      restore = options.hideExtras ? host.hideExtras() : undefined;
      blocker = powerSaveBlocker.start("prevent-display-sleep");
      web.setBackgroundThrottling(false);

      if (!options.audioOnly) {
        main.hide();
        main.on("show", syncVisibility);
        main.on("hide", syncVisibility);
        main.on("minimize", syncVisibility);
        main.on("restore", syncVisibility);
        syncVisibility();
      }

      stop = monitor(main, options, bounds);
      ui.start(options.hideBar);
    }catch(error) {
      release();

      throw error;
    }
  });
  web.ipc.handle("recorder:release", release);
  web.on("render-process-gone", release);
  onDocumentNavigation(web, release);
  main.on("closed", release);
  app.on("will-quit", release);
}
