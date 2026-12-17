import {
  createRequire
} from "node:module";
import {
  join
} from "node:path";

interface ITarget {
  id: number;
  width: number;
  height: number;
}

interface IMacCapture {
  capture: (excluded: number[], displays: ITarget[]) => Promise<Buffer[] | undefined> | undefined;
}

/** 仅在 macOS 14 及以上按需载入，兼容旧版系统和未打包原生模块的构建。 */
export default function loadMacCapture(): IMacCapture | undefined {
  if (process.platform !== "darwin" || typeof process.getSystemVersion !== "function") {
    return;
  }

  const major = Number(process.getSystemVersion().split(".", 1)[0]);

  if (!Number.isSafeInteger(major) || major < 14) {
    return;
  }

  try {
    return createRequire(__filename)(join(__dirname, "mac-capture.node")) as IMacCapture;
  } catch {}
}
