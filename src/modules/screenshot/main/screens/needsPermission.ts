import {
  systemPreferences
} from "electron";

/** 仅在 macOS 上检查系统的屏幕录制授权。 */
export default function needsPermission(): boolean {
  return process.platform === "darwin" && systemPreferences.getMediaAccessStatus("screen") !== "granted";
}
