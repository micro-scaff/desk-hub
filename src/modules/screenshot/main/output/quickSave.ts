import type {
  BrowserWindow
} from "electron";

import saveImageAs from "@/platform/images/saveImageAs";

import config from "./config";
import hideForSave from "./hideForSave";
import selectDirectory from "./selectDirectory";
import saveUnique from "./saveUnique";

export default async function quickSave(win: BrowserWindow, png: Uint8Array): Promise<boolean> {
  if (!config.get().directory && !(await selectDirectory(win))) {
    return false;
  }

  try {
    await saveUnique(config.get().directory, png);

    return true;
  } catch {
    return saveImageAs(win, png, "png", hideForSave);
  }
}
