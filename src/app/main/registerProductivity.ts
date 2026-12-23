import type {
  BrowserWindow
} from "electron";

import {
  registerNotes
} from "@/modules/notes/main";
import {
  registerRename
} from "@/modules/rename/main";
import hideForSave from "@/modules/screenshot/main/output/hideForSave";
import outputDirectory from "@/modules/screenshot/main/output/outputDirectory";
import {
  registerFileExport
} from "@/platform/files";
import {
  registerImageIo
} from "@/platform/images";
import registerOffice from "@/shared/office/main";

import {
  createNote
} from "./windows";

/**
 * 将编辑或导出成功的业务事件交给应用协调，每批结果只记一次。
 * @param main 主窗口。
 * @param completed 操作成功后的无内容通知。
 * @returns 便签窗口管理接口。
 */
export default function registerProductivity(main: BrowserWindow, completed: () => void): ReturnType<typeof registerNotes> {

  // 由渲染页确认成功的独立操作只发送完成信号，不携带文件或识别结果。
  main.webContents.ipc.on("tool:completed", completed);
  registerOffice(main, completed);
  registerImageIo(hideForSave, outputDirectory.ensure);
  registerFileExport(outputDirectory.ensure, completed);
  registerRename(completed);

  return registerNotes({
    main,
    create: createNote,
    onEdited: completed
  });
}
