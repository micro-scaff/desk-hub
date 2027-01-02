/** 登记按成长阶段提供原画与头像裁切范围的物种。 */
import cat from "../model/cat/runtime/catArt";
import type catalog from "../species/catalog";
import type IAvatarProps from "../contracts/IAvatarProps";

interface IArt {
  src: string;
  portrait: typeof catalog[IAvatarProps["kind"]]["portrait"];
}

/** 每个有独立原画的模型按幼年、成长和成年提供三张图片。 */
const modelArt: Partial<Record<IAvatarProps["kind"], readonly [IArt, IArt, IArt]>> = {
  cat
};

export default modelArt;
