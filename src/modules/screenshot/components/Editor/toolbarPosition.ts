import type {
  CSSProperties
} from "react";

import type {
  IRect
} from "../../utils/geometry";

/** 工具栏跟随选区右下角。下方空间不足时优先放在选区外，减少对正文的遮挡。 */
export default function toolbarPosition(box: IRect, image: HTMLImageElement): CSSProperties {
  const scale = window.innerHeight / image.naturalHeight;

  const top = box.y * scale;

  const bottom = (box.y + box.height) * scale;

  const room = window.innerWidth < 750 ? 205 : 155;

  const position: CSSProperties & { "--selection-right": string } = {
    "--selection-right": `${(box.x + box.width) / image.naturalWidth * window.innerWidth}px`
  };

  if (bottom + room <= window.innerHeight) {
    position.top = bottom + 12;
  } else {
    position.bottom = top >= room ? window.innerHeight - top + 12 : 12;
  }

  return position;
}
