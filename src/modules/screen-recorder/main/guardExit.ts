import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

/**
 * 收到主动退出请求时等待编码器写完尾段与素材清单，异常进程交给下次启动恢复。
 * @param main 录制任务所在窗口。
 * @returns 标记录制开始和写盘结束的接口。
 */
export default function guardExit(main:BrowserWindow):{start: ()=>void;
end: ()=>void;} {
  let active = false;

  let quitting = false;

  let timer:ReturnType<typeof setTimeout> | undefined;

  function end():void {
    active = false;
    clearTimeout(timer);

    if(quitting) {
      quitting = false;
      setImmediate(() => {
        app.quit();
      });
    }
  }

  app.on("before-quit", event => {
    if(!active || main.isDestroyed()) {
      return;
    }

    event.preventDefault();

    if(!quitting) {
      quitting = true;
      main.webContents.send("recorder:onAction", "stop");
      timer = setTimeout(end, 30_000);
    }
  });
  main.webContents.on("render-process-gone", end);
  main.webContents.on("did-start-navigation", (_event, _url, inPlace, mainFrame) => {
    if(mainFrame && !inPlace) {
      end();
    }
  });

  return {
    start() {
      if(active) {
        throw new Error("已有录制正在进行。");
      }

      active = true;
    },
    end
  };
}
