/** 定义猫咪图集排版前的分件数据。 */
import type IFrame from "../../../scripts/art/types/IFrame";

/**
 * 保留分件的 PNG 数据、目标像素尺寸和局部网格范围。
 */
interface ITexture extends Pick<IFrame, "id" | "box"> {
  data: Buffer;
  width: number;
  height: number;
}

export type { ITexture as default };
