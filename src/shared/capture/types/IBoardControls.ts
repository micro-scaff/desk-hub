import type {
  RefObject
} from "react";

import type {
  IRect
} from "../utils/geometry";
import type IToolPickerProps from "./IToolPickerProps";

interface IBoardControls extends IToolPickerProps {
  image: HTMLImageElement | HTMLCanvasElement;
  canvas: RefObject<HTMLCanvasElement | null>;
  selection?: IRect;
  select: (box?: IRect) => void;
}

export type { IBoardControls as default };
