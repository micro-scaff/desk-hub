/** 按需绘制带有当前配色的静态头像和全身图。 */
import type IAvatarProps from "../../avatar/IAvatarProps";
import prepare from "./prepare";

interface ICrop {
  x: number;
  y: number;
  width: number;
}

/**
 * 离线绘制已保存配色的待机缩略图，返回后即可释放网格和图集。
 * @param source 分层网格与轻量图集。
 * @param input 物种及已保存的外观。
 * @param crop 可选的面部取景范围。
 * @returns 可直接显示的静态图片地址。
 */
export default async function thumbnail<K extends string>(source: Parameters<typeof prepare<K>>[0], input: IAvatarProps<K>, crop?: ICrop): Promise<string> {
  const session = await prepare(source);

  const canvas = document.createElement("canvas");

  session.paint(canvas, input, 0, 256);

  if (!crop) {
    return canvas.toDataURL();
  }

  const face = document.createElement("canvas");

  const size = crop.width;

  face.width = size;
  face.height = size;
  const context = face.getContext("2d");

  if (!context) {
    throw new Error("无法创建头像");
  }

  context.drawImage(canvas, size / 2 - crop.x, size / 2 - crop.y);

  return face.toDataURL();
}
