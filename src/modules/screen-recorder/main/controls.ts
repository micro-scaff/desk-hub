/**
 * 管理录屏悬浮控制条和标注窗口，转发按钮发出的录制命令。
 */
import {
  BrowserWindow,
  screen
} from "electron";
import type {
  Rectangle,
  WebPreferences
} from "electron";

import create from "./createFloating";
import relayDraft from "./relayDraft";
import type {
  IBox,
  IStatus,
  IMark,
  TAction
} from "../types";

interface IHost {
 webPreferences: WebPreferences;
 loadWindow: (win:BrowserWindow, view:"recordBar" | "recordOverlay")=>void;
}

/**
 * 按需创建悬浮控制条与选区标注层，录制结束后销毁临时窗口。
 * @param main 主窗口。
 * @param host 应用提供的窗口隔离和装载方法。
 * @param bounds 查询当前录制区域的桌面坐标。
 * @returns 控制条和临时窗口生命周期方法。
 */
export default function controls(main:BrowserWindow, host:IHost, bounds:()=>Promise<Rectangle | undefined>):{overlay: (box:Rectangle, select:boolean)=>Promise<IBox | undefined>;
start: (hidden:boolean)=>void;
stop: ()=>void;} {
  let running = false;

  let session = 0;

  let toolbar: BrowserWindow | undefined;

  let layer: BrowserWindow | undefined;

  let marks:IMark[] = [];

  /**
   * 打开选区或标注窗口，仅转发当前标注窗口的绘制事件。
   * @param box 窗口在桌面上的边界。
   * @param select 是否只框选录制区域。
   * @returns 选中的区域，取消或完成标注时为空。
   */
  function overlay(box:Rectangle, select:boolean):Promise<IBox | undefined> {
    if(layer) {
      layer.focus();

      return Promise.resolve(undefined);
    }

    const win = create(box, true, host.webPreferences);

    layer = win;
    relayDraft(win, main, () => {
      return !select && running && layer === win;
    });
    win.webContents.ipc.handle("recorder:overlay", () => {
      return {
        select,
        marks
      };
    });

    return new Promise(resolve => {
      win.on("closed", () => {
        layer = undefined;
        resolve(undefined);
      });
      win.webContents.ipc.on("recorder:submit", (_event, value?:IBox | IMark[]) => {
        if(Array.isArray(value) && !select && running && layer === win) {
          marks = value;
          main.webContents.send("recorder:marks", value);
        }else{
          resolve(select && !Array.isArray(value) ? value : undefined);
          win.destroy();
        }
      });
      host.loadWindow(win, "recordOverlay");
    });
  }

  /**
   * 处理窗口命令，将录制操作交给主窗口。
   * @param name 主窗口或悬浮控制条发出的命令。
   * @returns {void} 无返回值。
   */
  function action(name:TAction):void {
    switch (name) {
      case "draw": {
        const request = session;

        void bounds().then(box => {
          if(box && running && request === session) {
            return overlay(box, false);
          }
        }).catch(console.warn);

        break;
      }
      case "hide": {
        toolbar?.hide();

        break;
      }
      case "restore": {
        if(toolbar) {
          toolbar.showInactive();
        }else{
          open();
        }

        break;
      }
      default: {
        main.webContents.send("recorder:onAction", name);
      }
    }
  }

  /**
   * 在指针所在屏幕创建悬浮控制条。
   * @returns {void} 无返回值。
   */
  function open():void {
    const {
      workArea
    } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());

    const win = create({
      x: workArea.x + Math.round((workArea.width - 568) / 2),
      y: workArea.y + 16,
      width: 568,
      height: 96
    }, false, host.webPreferences);

    toolbar = win;
    win.webContents.ipc.on("recorder:action", (_event, name:TAction) => {
      if (running && toolbar === win) {
        action(name);
      }
    });
    win.on("closed", () => {
      toolbar = undefined;
    });
    host.loadWindow(win, "recordBar");
  }

  main.webContents.ipc.on("recorder:action", (_event, name:TAction) => {
    if(running) {
      action(name);
    }
  });
  main.webContents.ipc.on("recorder:update", (_event, value:IStatus) => {
    if(!toolbar?.isDestroyed()) {
      toolbar?.webContents.send("recorder:status", value);
    }
  });

  return {
    overlay,

    /**
     * 开始接收录制命令，隐藏启动时仍可从录屏页显示控制条。
     * @param hidden 是否在开始时隐藏悬浮控制条。
     * @returns {void} 无返回值。
     */
    start(hidden:boolean) {
      running = true;

      if(!hidden) {
        open();
      }
    },

    /**
     * 结束录制，清除这次录制使用的窗口和标注。
     * @returns {void} 无返回值。
     */
    stop() {
      running = false;
      session++;
      toolbar?.destroy();
      layer?.destroy();
      marks = [];
    }
  };
}
