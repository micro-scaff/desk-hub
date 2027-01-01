/**
 * 观察录制特效输入，只在画面所需的指针或快捷键状态变化时通知渲染端。
 */
import {
  screen
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import type {
  IControl,
  IFrame
} from "../types";
import signals from "./signals";

/**
 * 将桌面坐标投影到当前画面，标记点击按下沿与短时显示的组合键。
 * @param main 主窗口。
 * @param options 本次启用的录制特效。
 * @param bounds 读取跟随窗口变化的画面边界。
 * @returns 结束特效观察的方法。
 */
export default function monitor(main:BrowserWindow, options:Parameters<IControl["prepare"]>[0], bounds:()=>Promise<Rectangle | undefined>):()=>void {
  if(options.audioOnly || !(options.pointer || options.clicks || options.keys)) {
    return () => {
      return undefined;
    };
  }

  const input = signals(options.clicks, options.keys);

  let box:Rectangle | undefined;

  let last = 0;

  let clickUntil = 0;

  let keyUntil = 0;

  let button:"left" | "right" = "left";

  let shortcut = "";

  let querying = false;

  let previous: Pick<IFrame, "pointer" | "shortcut"> | undefined;

  async function refresh():Promise<void> {
    if(querying) {
      return;
    }

    querying = true;

    try{
      box = await bounds();
    }catch{
      box = undefined;
    }finally{
      querying = false;
    }
  }

  void refresh();
  const poll = setInterval(() => {
    void refresh();
  }, options.sourceId.startsWith("window:") ? 250 : 1500);

  const timer = setInterval(() => {
    if(main.isDestroyed()) {
      return;
    }

    const state = input.read();

    const now = Date.now();

    if((state & 3) !== 0 && (last & 3) !== (state & 3)) {
      clickUntil = now + 370;
      button = state & 1 ? "left" : "right";
    }

    if((state >> 2) !== (last >> 2) && ((state >> 2) & 15)) {
      keyUntil = now + 1200;
      shortcut = (process.platform === "darwin" ? "⌘" : "Ctrl+") + (state & 64 ? "Shift+" : "") + "CXVASZFP"[((state >> 2) & 15) - 1];
    }

    last = state;
    const value:Pick<IFrame, "pointer" | "shortcut"> = {};

    if(now < keyUntil) {
      value.shortcut = shortcut;
    }

    if(box && (options.pointer || options.clicks)) {
      const mouse = screen.getCursorScreenPoint();

      const x = (mouse.x - box.x) / box.width;

      const y = (mouse.y - box.y) / box.height;

      if(x >= 0 && x <= 1 && y >= 0 && y <= 1) {
        value.pointer = {
          x,
          y,
          button: now < clickUntil ? button : undefined
        };
      }
    }

    // 接收端持续使用最近一次状态，点击或按键过期时仍会发送清空通知。
    if (previous && previous.shortcut === value.shortcut &&
        previous.pointer?.x === value.pointer?.x && previous.pointer?.y === value.pointer?.y &&
        previous.pointer?.button === value.pointer?.button) {
      return;
    }

    previous = value;
    main.webContents.send("recorder:signal", value);
  }, 25);

  return () => {
    clearInterval(timer);clearInterval(poll);input.stop();
  };
}
