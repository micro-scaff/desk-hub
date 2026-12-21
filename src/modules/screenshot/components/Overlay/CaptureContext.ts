import {
  createContext
} from "react";

import type {
  IRect
} from "../../utils/geometry";

interface IContext {
  initial?: IRect;
  decoded?: HTMLImageElement | HTMLCanvasElement;
  ratio?: number;
  setRatio?: (value?: number) => void;
  refreshShortcut?: string;
  refresh?: (box?: IRect) => Promise<void>;
}

const CaptureContext = createContext<IContext>({});

export default CaptureContext;
