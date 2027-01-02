/** 为截图与录屏统一检查 macOS 的屏幕访问权限。 */
import {
  systemPreferences
} from "electron";

/**
 * 检查当前进程的屏幕录制授权状态。
 * @returns 仅在 macOS 尚未授予录屏权限时返回 true。
 */
export default function needsScreenPermission(): boolean {
  return process.platform === "darwin" && systemPreferences.getMediaAccessStatus("screen") !== "granted";
}
