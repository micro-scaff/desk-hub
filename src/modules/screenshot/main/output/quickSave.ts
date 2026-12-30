import type {
  BrowserWindow
} from "electron";

import saveImageAs from "@/platform/images/saveImageAs";

import hideForSave from "./hideForSave";
import outputDirectory from "./outputDirectory";

/**
 * 快存失败时提供另存为，由用户选择其他保存路径。
 * @param win 发起保存的窗口。
 * @param png 已合成的截图。
 * @returns 是否完成保存。
 */
export default async function quickSave(win: BrowserWindow, png: Uint8Array): Promise<boolean> {
  try {
    await outputDirectory.save(png);

    return true;
  } catch {
    return saveImageAs(win, png, "png", hideForSave);
  }
}
