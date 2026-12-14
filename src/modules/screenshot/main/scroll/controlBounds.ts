import type {
  Display,
  Rectangle
} from "electron";

/** 浮窗使用逻辑坐标，框选使用原图像素。优先避开选区，无法移开时仅跳过顶部被遮住的行。 */
export default function controlBounds(display: Display, box: Rectangle): {
  position: Rectangle;
  skip: number;
} {
  const {
    workArea, bounds, scaleFactor
  } = display;

  const position = {
    width: 390,
    height: 46,
    x: Math.round(workArea.x + (workArea.width - 390) / 2),
    y: workArea.y + 6
  };

  const left = (position.x - bounds.x) * scaleFactor;

  const right = left + position.width * scaleFactor;

  const top = bounds.y + box.y / scaleFactor;

  const below = Math.ceil(top + box.height / scaleFactor) + 4;

  let skip = Math.max(0, Math.ceil((position.y + position.height + 4 - top) * scaleFactor));

  if (left >= box.x + box.width || right <= box.x) {
    skip = 0;
  } else if (skip > 0 && below + position.height <= workArea.y + workArea.height) {
    position.y = below;
    skip = 0;
  }

  if (skip > box.height * 0.4) {
    throw new Error("控制条会遮挡过多内容，请重新框选滚动区域。");
  }

  return {
    position,
    skip
  };
}
