import type {
  IRect,
  IPoint
} from "../../utils/geometry";

/**
 * 选区尺寸对话框使用的图像边界、单位换算信息和提交操作。
 */
interface IProps {
  box: IRect;
  width: number;
  height: number;
  dip: boolean;
  scales: IPoint;

  /**
   * 将尺寸面板确认后的裁剪范围应用到画板。
   * @param box 换算为原图像素的裁剪框。
   * @returns {void} 无返回值。
   */
  select: (box: IRect) => void;

  /**
   * 关闭选区尺寸面板。
   * @returns {void} 无返回值。
   */
  close: () => void;
}

export type { IProps as default };
