import {
  dialog
} from "electron";

import t from "@/i18";

/**
 * 显示截图失败原因。
 * @param error 截图过程中抛出的异常。
 * @returns 用户关闭警告对话框后完成的任务。
 */
export default async function showCaptureError(error: unknown): Promise<void> {
  await dialog.showMessageBox({
    type: "warning",
    title: t("common:screenshotFailed"),
    message: error instanceof Error ? error.message : t("common:checkScreenRecordingPermissionsAndTryAgain")
  });
}
