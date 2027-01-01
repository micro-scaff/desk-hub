/**
 * 按需加载 macOS 单帧取屏接口，兼容没有显示器预枚举能力的旧版本。
 */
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
  prepareDisplays?: () => object | undefined;
  capture: (excluded: number[], displays: ITarget[], prepared?: object) => Promise<Buffer[] | undefined> | undefined;
  invalidateDisplays?: () => void;
}

const state: { binding?: IMacCapture } = {};

/**
 * 在 macOS 14 及以上按需加载原生取屏模块。
 * @returns 原生取屏接口，系统不支持或模块缺失时返回 undefined。
 */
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

/**
 * 在显示器变化或系统唤醒后丢弃已加载模块的显示器缓存。
 * @returns {void} 无返回值。
 */
loadMacCapture.invalidateDisplays = (): void => {
  state.binding?.invalidateDisplays?.();
};

export default loadMacCapture;
