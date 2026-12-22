import {
  app,
  ipcMain
} from "electron";
import type {
  BrowserWindow
} from "electron";

import loadHolidayMonth from "./loadHolidayMonth";
import calendarLog from "./calendarLog";

/**
 * 注册主窗口专用的节假日读取接口，传输日期参数而非任意网址或路径。
 * @param main 主窗口。
 */
export default function registerCalendar(main: BrowserWindow): void {
  const root = app.getPath("userData");

  const load = loadHolidayMonth(root);

  ipcMain.handle("calendar:holidays", async (event, year: number, month: number, online: boolean) => {
    if (main.isDestroyed() || event.sender !== main.webContents || event.senderFrame !== main.webContents.mainFrame ||
      !Number.isSafeInteger(year) || year < 1900 || year > 2100 || !Number.isSafeInteger(month) || month < 1 || month > 12 || typeof online !== "boolean") {
      return {
        plans: []
      };
    }

    try {
      return await load(year, month, online);
    } catch (error) {
      await calendarLog(root, `${year}-${month} 节假日读取失败：${String(error)}`);

      return {
        plans: []
      };
    }
  });
}
