/**
 * 装配录制会话和媒体服务，向画面合成端同步主窗口的实际可见性。
 */
import {
  app,
  powerSaveBlocker
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import type {
  IControl
} from "../types";
import registerMedia from "./media";
import registerSources from "./registerSources";
import controls from "./controls";
import monitor from "./monitor";
import appAudio from "./appAudio";

/**
 * 装配录屏来源、分轨存储和独立控制条，在会话结束时恢复工作区。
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

  function release():void {
    audio();
    sources.clear();
    ui.stop();
    current = undefined;
    cleanup?.();
    cleanup = undefined;
  }

  web.ipc.handle("recorder:region", async (_event, id:string) => {
    const box = await sources.bounds(id);

    if(!box) {
      throw new Error("显示器不可用，请刷新重选。");
    }

    main.hide();

    try{
      return await ui.overlay(box, true);
    }finally{
      if(!main.isDestroyed()) {
        main.show();
      }
    }
  });
  web.ipc.handle("recorder:prepare", (_event, options:Parameters<IControl["prepare"]>[0]) => {
    if(current) {
      throw new Error("已有录制正在进行。");
    }

    current = options;
    const restore = options.hideExtras ? host.hideExtras() : undefined;

    const blocker = powerSaveBlocker.start("prevent-display-sleep");

    web.setBackgroundThrottling(false);
    main.hide();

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

      if(powerSaveBlocker.isStarted(blocker)) {
        powerSaveBlocker.stop(blocker);
      }

      if(!main.isDestroyed()) {
        web.setBackgroundThrottling(true);
        main.show();
      }
    };

    try{
      if (!options.audioOnly) {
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
  web.on("did-start-navigation", (_event, _url, isInPlace, isMainFrame) => {
    if(isMainFrame && !isInPlace) {
      release();
    }
  });
  main.on("closed", release);
  app.on("will-quit", release);
}
