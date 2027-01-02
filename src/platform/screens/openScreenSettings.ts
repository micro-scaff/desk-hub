/** 从用户点击的授权入口打开 macOS 屏幕录制设置。 */
import {
  shell
} from "electron";

/**
 * 仅打开指定的隐私设置页，权限由用户手动调整。
 * @returns 系统处理打开请求后完成。
 */
export default async function openScreenSettings(): Promise<void> {
  if (process.platform === "darwin") {
    await shell.openExternal("x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture");
  }
}
