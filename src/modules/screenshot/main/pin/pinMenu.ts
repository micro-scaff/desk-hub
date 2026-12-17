import {
  Menu
} from "electron";
import type {
  MenuItemConstructorOptions
} from "electron";

import type TPinCommand from "../../types/TPinCommand";
import type TPinBackground from "../../types/TPinBackground";
import type IPin from "./IPin";
import type IPinSet from "./IPinSet";
import updatePins from "./updatePins";

/** 右键菜单也适用于极小的贴图，避免被窗口裁切。 */
export default function pinMenu(pin: IPin, set: IPinSet): void {
  const {
    win, card
  } = pin;

  const item = (label: string, action: TPinCommand, checked?: boolean): MenuItemConstructorOptions => {
    return {
      label,
      type: checked === undefined ? "normal" : "checkbox",
      checked,
      click: () => {
        if (!win.isDestroyed()) {
          win.webContents.send("pin:command", action);
        }
      }
    };
  };

  const background = (label: string, value?: TPinBackground): MenuItemConstructorOptions => {
    return {
      label,
      type: "radio",
      checked: pin.background === value,
      click: () => {
        pin.background = value;
        updatePins(set);
      }
    };
  };

  const editing = card
    ? []
    : [
      item("裁剪…", "crop"),
      item("左转 90°", "left"),
      item("右转 90°", "right"),
      item("水平镜像", "horizontal"),
      item("垂直镜像", "vertical"),
      item("灰度", "gray", pin.base?.gray),
      item("反色", "invert", pin.base?.invert),
      item("取色并创建卡片", "pick"),
      item("撤销编辑", "undo"),
      item("还原原图", "original")
    ];

  const group = (name: string): MenuItemConstructorOptions => {
    return {
      label: name || "未分组",
      type: "radio",
      checked: pin.group === name,
      click: () => {
        if (name && !set.groups.includes(name)) {
          return;
        }

        pin.group = name;
        updatePins(set);
      }
    };
  };

  Menu.buildFromTemplate([
    item("始终置顶  T", "toggle", pin.pinned),
    ...(process.platform === "darwin" ? [
      item("所有桌面", "spaces", pin.spaces)
    ] : []),
    {
      label: "尺寸与缩略",
      submenu: [
        item("输入尺寸或比例…", "size"),
        item("还原大小和透明度  0", "reset"),
        item("原图大小  1", "actual"),
        item(pin.thumb ? "还原缩略图" : "快速缩略  160", "thumb"),
        ...(card ? [] : [
          item("框选局部缩略…", "region")
        ])
      ]
    },
    ...(card
      ? []
      : [
        {
          label: "编辑图片",
          submenu: editing
        },
        {
          label: "透明区域背景",
          submenu: [
            background("跟随全局"),
            background("浅色棋盘格", "light"),
            background("深色棋盘格", "dark"),
            background("透明可拖动", "glass"),
            background("透明穿透", "pass")
          ]
        }
      ]),
    {
      type: "separator"
    },
    item("选中此贴图", "select", pin.selected),
    item(set.solo ? "退出 Solo" : "仅显示选中贴图", "solo", set.solo),
    {
      label: "移到组",
      submenu: [
        "",
        ...set.groups
      ].map(name => {
        return group(name);
      })
    },
    {
      type: "separator"
    },
    item("从剪贴板新建", "paste"),
    item(card ? "复制内容" : "复制图片", "copy"),
    ...(card ? [] : [
      item("另存为…", "save")
    ]),
    {
      label: "滚轮缩放 · Shift + 滚轮调透明度",
      enabled: false
    },
    item("关闭贴图  Esc", "close")
  ]).popup({
    window: win
  });
}
