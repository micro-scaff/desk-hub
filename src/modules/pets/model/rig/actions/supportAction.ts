/** 以补绘原画的身体下沿为翻滚和伏睡提供支撑点。 */
import type IActionSurface from "../types/IActionSurface";
import type IPart from "../types/IPart";

/**
 * 按当前骨链投影一圈下沿，利用最接近地面的轮廓校正卧姿高度。
 * @param surface 图集内的原画范围与逐列下沿。
 * @param point 躯干、四肢和尾部共同作用后的投影。
 * @returns 沿背部滚动或伏地呼吸时保持接触的投影。
 */
export default function supportAction(surface: IActionSurface, point: IPart["point"]): IPart["point"] {
  if (surface.action !== "Roll" && surface.action !== "Sleep") {
    return point;
  }

  const {
    box, floor
  } = surface;

  const [
    left,
    top,
    width,
    height
  ] = box;

  let low = 0;

  let back = 0;

  for (const [
    column,
    depth
  ] of floor.entries()) {
    if (depth <= 0) {
      continue;
    }

    const fraction = (column + .5) / floor.length;

    const [
      , y
    ] = point(left + fraction * width, top + depth * height);

    low = Math.max(low, y);
    back = Math.max(back, y - 90 * Math.max(0, Math.abs(fraction - .5) - .2));
  }

  // 耳尖、尾尖先触地时让出一段空间，避免柔软末端撑起整个躯干。
  const press = surface.action === "Roll" ? Math.min(14, low - back) : 0;

  const shift = 231 - low + press;

  return (x, y) => {
    const [
      u,
      v
    ] = point(x, y);

    return [
      u,
      v + shift - press * Math.max(0, 1 - (low - v) / 38) ** 2
    ];
  };
}
