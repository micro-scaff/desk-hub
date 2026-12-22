import type {
  CSSProperties
} from "react";

import type {
  IRect
} from "../../utils/geometry";

interface IPlacement {
  position: CSSProperties & { "--selection-right": string };
  controlsTop: number;
}

/**
 * 根据选区、视口和工具条实际高度放置工具条及尺寸控制区。
 * @param box 原图像素选区。
 * @param width 原图宽度。
 * @param height 原图高度。
 * @param viewport 当前窗口尺寸。
 * @param viewport.innerWidth 窗口宽度。
 * @param viewport.innerHeight 窗口高度。
 * @param toolbarHeight 已渲染的工具条高度，首次绘制时可省略。
 * @returns 工具条位置和尺寸控制区顶部坐标。
 */
export default function toolbarPosition(
    box: IRect,
    width: number,
    height: number,
    {
      innerWidth, innerHeight
    }: Pick<Window, "innerWidth" | "innerHeight"> = window,
    toolbarHeight?: number
): IPlacement {
  const top = box.y * innerHeight / height;

  const bottom = (box.y + box.height) * innerHeight / height;

  const position: IPlacement["position"] = {
    "--selection-right": `${(box.x + box.width) * innerWidth / width}px`
  };

  // 首次绘制使用估算空间，属性栏展开后使用带边距的真实高度。
  const estimate = innerWidth >= 1210 ? 140 : (innerWidth >= 710 ? 180 : 220);

  const room = toolbarHeight === undefined ? estimate : toolbarHeight + 24;

  const inside = Math.min(top + 10, innerHeight - 45);

  let controlsTop = top >= 45 ? top - 42 : inside;

  const below = Math.max(bottom, controlsTop + 34);

  if (below + room <= innerHeight) {
    position.top = below + 12;
  } else if (top >= room) {
    controlsTop = inside;
    position.bottom = innerHeight - Math.min(top, controlsTop) + 12;
  } else {
    position.bottom = 12;
  }

  return {
    position,
    controlsTop
  };
}
