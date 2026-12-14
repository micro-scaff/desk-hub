import {
  Menu
} from "electron";

import type {
  TPinCommand
} from "../../types";
import type IPin from "./IPin";

/** 小尺寸贴图也可以通过右键访问全部常用操作。 */
export default function pinMenu({
  win, pinned
}: IPin): void {
  const send = (action: TPinCommand) => {
    return () => {
      if (!win.isDestroyed()) {
        win.webContents.send("pin:command", action);
      }
    };
  };

  Menu.buildFromTemplate([
    {
      label: "始终置顶",
      type: "checkbox",
      checked: pinned,
      click: send("toggle")
    },
    {
      label: "还原大小和透明度",
      accelerator: "0",
      click: send("reset")
    },
    {
      label: "原图大小",
      accelerator: "1",
      click: send("actual")
    },
    {
      type: "separator"
    },
    {
      label: "复制图片",
      accelerator: "CommandOrControl+C",
      click: send("copy")
    },
    {
      label: "另存为…",
      accelerator: "CommandOrControl+S",
      click: send("save")
    },
    {
      type: "separator"
    },
    {
      label: "滚轮缩放 · Shift + 滚轮调透明度",
      enabled: false
    },
    {
      label: "关闭贴图",
      accelerator: "Esc",
      click: send("close")
    }
  ]).popup({
    window: win
  });
}
