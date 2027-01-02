/** 统一检查图块与翻滚视角的装箱状态。 */
import type ITexture from "../types/ITexture";
import type TBox from "../types/TBox";

/**
 * 读取已经分配的图集矩形，防止合成图像或写出清单时遗漏未排版的部件。
 * @param item 待使用的纹理。
 * @returns 图集中的左上角坐标和宽高，单位为像素。
 */
export default function frameOf(item: ITexture): TBox {
  if (!item.frame) {
    throw new Error("图集纹理尚未完成装箱");
  }

  return item.frame;
}
