import type IRect from "@/shared/utils/geometry/IRect";

/** 九宫格锚点按行编号 0–8，调整尺寸时保持指定点位置，越界交给输入框提示。 */
export default function anchoredBox(box: IRect, width:number, height:number, anchor:number, image: Pick<IRect, "width" | "height">): IRect | undefined {
  const x = box.x + Math.round((box.width - width) * (anchor % 3) / 2);

  const y = box.y + Math.round((box.height - height) * Math.floor(anchor / 3) / 2);

  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
    x < 0 || y < 0 || x + width > image.width || y + height > image.height) {
    return;
  }

  return {
    x,
    y,
    width,
    height
  };
}
