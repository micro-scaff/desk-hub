import type {
  BrowserWindow
} from "electron";

import saveImageAs from "@/platform/images/saveImageAs";

import hideForSave from "./hideForSave";
import outputDirectory from "./outputDirectory";

export default async function quickSave(win: BrowserWindow, png: Uint8Array): Promise<boolean> {
  try {
    await outputDirectory.save(png);

    return true;
  } catch {
    return saveImageAs(win, png, "png", hideForSave);
  }
}
