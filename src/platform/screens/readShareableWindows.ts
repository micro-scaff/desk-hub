/**
 * 为录屏选窗补充 macOS 可分享窗口元数据，不触发普通截图的窗口快照。
 */
import {
  createRequire
} from "node:module";
import {
  join
} from "node:path";

interface IShareableWindow {
  id: number;
  app: string;
  title: string;
}

/**
 * 读取本次系统允许分享的普通应用窗口，兼容没有选窗方法的旧版原生扩展。
 * @returns 每扇窗口的编号、所属应用和标题，不支持或枚举失败时返回空数组。
 */
export default async function readShareableWindows(): Promise<IShareableWindow[]> {
  if (process.platform !== "darwin") {
    return [];
  }

  try {
    const snapshot = createRequire(__filename)(join(__dirname, "mac-windows.node")) as {
      shareableWindows?: () => Promise<IShareableWindow[]>;
    };

    return await snapshot.shareableWindows?.() ?? [];
  } catch {
    return [];
  }
}
