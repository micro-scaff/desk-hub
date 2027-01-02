/** 截图前提示用户检查屏幕录制权限。 */
import {
  dialog
} from "electron";

import t from "@/i18";
import openScreenSettings from "@/platform/screens/openScreenSettings";

/**
 * 提示用户授予录屏权限，确认后打开 macOS 屏幕录制设置。
 * @returns 权限提示处理完成的信号。
 */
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
    await openScreenSettings();
  }
}
