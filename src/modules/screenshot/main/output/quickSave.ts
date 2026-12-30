import type {
  BrowserWindow
} from "electron";

import saveImageAs from "@/platform/images/saveImageAs";

import hideForSave from "./hideForSave";
import outputDirectory from "./outputDirectory";

/**
 * 快存失败时提供另存为，并将实际路径交给历史记录。
 * @param win 发起保存的窗口。
 * @param png 已合成的截图。
 * @param onSaved 写入成功后的路径回调。
 * @returns 是否完成保存。
 */
export default async function quickSave(win: BrowserWindow, png: Uint8Array, onSaved?: (path: string) => void): Promise<boolean> {
  try {
    const path = await outputDirectory.save(png);

    onSaved?.(path);

    return true;
  } catch {
    return saveImageAs(win, png, "png", hideForSave, undefined, onSaved);
  }
}
