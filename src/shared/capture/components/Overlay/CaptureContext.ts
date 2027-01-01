/**
 * 在截图编辑器中共享同一帧的底图和交互数据。
 */
import {
  createContext
} from "react";
import type {
  RefObject
} from "react";

import type useWindowHints from "./useWindowHints";
import type {
  IRect
} from "../../utils/geometry";

interface IContext extends ReturnType<typeof useWindowHints> {
  initial?: IRect;
  decoded?: HTMLImageElement | HTMLCanvasElement;
  ratio?: number;
  setRatio?: (value?: number) => void;
  processingRef?: RefObject<boolean>;
  refreshShortcut?: string;
  refresh?: (box?: IRect) => Promise<void>;
}

/**
 * 为普通截屏浮层提供本帧底图、窗口范围、鼠标位置和选区设置。
 */
const CaptureContext = createContext<IContext>({});

export default CaptureContext;
