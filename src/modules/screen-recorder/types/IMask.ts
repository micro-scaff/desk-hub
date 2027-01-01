/**
 * 描述录屏预览与合成器共用的隐私遮挡。
 */
import type IBox from "./IBox";

/**
 * 位置在设置中为相对画面的比例，合成前转换为整数像素。旧遮挡默认使用不透明黑色。
 */
interface IMask extends IBox {
  effect?: "solid" | "mosaic" | "blur";

  /** 纯色遮挡使用带井号的六位十六进制颜色。 */
  color?: string;

  /** 马赛克和模糊强度，取值为 1 到 10 的整数，默认 5。 */
  strength?: number;
}

export default IMask;
