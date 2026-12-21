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
  invalidateDisplays?: () => void;
}

const state: { binding?: IMacCapture } = {};

/** 仅在 macOS 14 及以上按需载入，兼容旧版系统和未打包原生模块的构建。 */
function loadMacCapture(): IMacCapture | undefined {
  if (process.platform !== "darwin" || typeof process.getSystemVersion !== "function") {
    return;
  }

  if (state.binding) {
    return state.binding;
  }

  const major = Number(process.getSystemVersion().split(".", 1)[0]);

  if (!Number.isSafeInteger(major) || major < 14) {
    return;
  }

  try {
    state.binding = createRequire(__filename)(join(__dirname, "mac-capture.node")) as IMacCapture;

    return state.binding;
  } catch {}
}

/** 屏幕变更、唤醒时丢弃短时缓存，未使用截图时无需为此加载原生模块。 */
loadMacCapture.invalidateDisplays = (): void => {
  state.binding?.invalidateDisplays?.();
};

export default loadMacCapture;
