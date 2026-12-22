import {
  dialog,
  shell
} from "electron";

import t from "@/i18";

/** 用户确认后再打开 macOS 屏幕录制设置。 */
export default async function requestPermission(): Promise<void> {
  const result = await dialog.showMessageBox({
    type: "info",
    title: t("screenshot:screenshot"),
    message: "请允许 DeskHub 访问屏幕",
    detail: "前往「隐私与安全性」中的屏幕录制设置，允许当前应用录制屏幕，然后重新打开应用。",
    buttons: [
      "打开系统设置",
      "取消"
    ],
    cancelId: 1
  });

  if (result.response === 0) {
    await shell.openExternal("x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture");
  }
}
