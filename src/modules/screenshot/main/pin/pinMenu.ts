import {
  Menu
} from "electron";
import type {
  MenuItemConstructorOptions
} from "electron";

import t from "@/i18";

import type TPinCommand from "../../types/TPinCommand";
import type TPinBackground from "../../types/TPinBackground";
import type IPin from "./IPin";
import type IPinSet from "./IPinSet";
import updatePins from "./updatePins";

/**
 * 显示原生贴图菜单，避免小窗口裁掉操作项。
 * @param pin 打开菜单的贴图。
 * @param set 菜单操作可访问的贴图集合。
 * @returns {void} 无返回值。
 */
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
      item(t("screenshot:annotatePin"), "annotate"),
      item(t("screenshot:cropPin"), "crop"),
      item(t("screenshot:pinLeft"), "left"),
      item(t("screenshot:pinRight"), "right"),
      item(t("screenshot:flipHorizontal"), "horizontal"),
      item(t("screenshot:flipVertical"), "vertical"),
      item(t("screenshot:grayscalePin"), "gray", pin.base?.gray),
      item(t("screenshot:invertPin"), "invert", pin.base?.invert),
      item(t("screenshot:pickCard"), "pick"),
      item(t("screenshot:undoPinEdit"), "undo"),
      item(t("screenshot:originalPin"), "original")
    ];

  Menu.buildFromTemplate([
    item(t("screenshot:topPin"), "toggle", pin.pinned),
    ...(process.platform === "darwin" ? [
      item(t("screenshot:pinSpaces"), "spaces", pin.spaces)
    ] : []),
    {
      label: t("screenshot:pinSizeMenu"),
      submenu: [
        item(t("screenshot:pinResize"), "size"),
        item(t("screenshot:pinReset"), "reset"),
        item(t("screenshot:pinActual"), "actual"),
        item(t(pin.thumb ? "screenshot:pinRestoreThumb" : "screenshot:pinThumb"), "thumb"),
        ...(card ? [] : [
          item(t("screenshot:pinRegion"), "region")
        ])
      ]
    },
    ...(card
      ? []
      : [
        {
          label: t("screenshot:pinEditMenu"),
          submenu: editing
        },
        {
          label: t("screenshot:transparentAreaBackground"),
          submenu: [
            background(t("screenshot:pinFollow")),
            background(t("screenshot:lightCheckerboard"), "light"),
            background(t("screenshot:darkCheckerboard"), "dark"),
            background(t("screenshot:transparentAndDraggable"), "glass"),
            background(t("screenshot:transparentClickThrough"), "pass")
          ]
        }
      ]),
    {
      type: "separator"
    },
    item(t("screenshot:selectThisPin"), "select", pin.selected),
    item(t(set.solo ? "screenshot:endSolo" : "screenshot:selectedOnly"), "solo", set.solo),
    {
      type: "separator"
    },
    item(t("screenshot:pinClipboard"), "paste"),
    item(t(card ? "common:copyContent" : "common:copyImage"), "copy"),
    ...(card ? [] : [
      item(t("screenshot:pinSaveAs"), "save")
    ]),
    {
      label: t("screenshot:pinScrollHint"),
      enabled: false
    },
    item(t("screenshot:closeThisPin"), "close")
  ]).popup({
    window: win
  });
}
