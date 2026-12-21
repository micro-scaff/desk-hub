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

/** 按平铺后的行数给属性栏留出空间，切换工具时保持在选区同一侧。 */
export default function toolbarPosition(
    box: IRect,
    width: number,
    height: number,
    {
      innerWidth, innerHeight
    }: Pick<Window, "innerWidth" | "innerHeight"> = window
): IPlacement {
  const top = box.y * innerHeight / height;

  const bottom = (box.y + box.height) * innerHeight / height;

  const position: IPlacement["position"] = {
    "--selection-right": `${(box.x + box.width) * innerWidth / width}px`
  };

  // 对应工具栏的一行、两行和窄屏换行布局，包含面板与选区的间距。
  const room = innerWidth >= 1210 ? 140 : (innerWidth >= 710 ? 180 : 220);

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
