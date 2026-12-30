import {
  systemPreferences
} from "electron";

/**
 * 检查 macOS 的屏幕录制授权状态。
 * @returns 仅在 macOS 尚未授予录屏权限时返回 true。
 */
export default function needsPermission(): boolean {
  return process.platform === "darwin" && systemPreferences.getMediaAccessStatus("screen") !== "granted";
}
