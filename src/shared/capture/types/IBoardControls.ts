import type {
  RefObject
} from "react";

import type {
  IRect
} from "../utils/geometry";
import type IToolPickerProps from "./IToolPickerProps";

/**
 * 画板交互所需的原图、画布引用、选区和标注操作。
 */
interface IBoardControls extends IToolPickerProps {
  image: HTMLImageElement | HTMLCanvasElement;
  canvas: RefObject<HTMLCanvasElement | null>;
  selection?: IRect;

  /**
   * 更新或清除画板上的裁剪选区。
   * @param box 原图坐标下的裁剪框，省略时清除选区。
   * @returns {void} 无返回值。
   */
  select: (box?: IRect) => void;
}

export type { IBoardControls as default };
