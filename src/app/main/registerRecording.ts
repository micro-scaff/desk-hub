import {
  BrowserWindow,
  protocol
} from "electron";

import registerRecorder from "@/modules/screen-recorder/main";

import {
  loadWindow,
  webPreferences
} from "./windows";

protocol.registerSchemesAsPrivileged([
  {
    scheme: "desk-record",
    privileges: {
      standard: true,
      secure: true,
      stream: true,
      corsEnabled: true,
      supportFetchAPI: true
    }
  }
]);

/**
 * 让录屏工具临时隐藏可见的贴图、便签和桌面宠物，不修改保存的显示偏好。
 * @param main 主窗口。
 * @returns {void} 无返回值。
 */
export default function registerRecording(main:BrowserWindow):void {
  registerRecorder(main, {
    loadWindow,
    webPreferences,
    hideExtras() {
      const hidden = BrowserWindow.getAllWindows().filter(win => {
        if(!win.isVisible() || win === main) {
          return false;
        }

        const query = new URL(win.webContents.getURL()).searchParams;

        return query.has("note") || query.has("pin") || query.has("pets");
      });

      for(const win of hidden) {
        win.hide();
      }

      return () => {
        for(const win of hidden) {
          if(!win.isDestroyed()) {
            win.showInactive();
          }
        }
      };
    }
  });
}
