export interface IPoint {
  x: number;
  y: number;
}

export interface IRect extends IPoint {
  width: number;
  height: number;
}

export function rectangle(a: IPoint, b: IPoint): IRect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y)
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function resize(box: IRect, direction: string, point: IPoint): IRect {
  const {
    x, y, width, height
  } = box;

  const left = direction.includes("w") ? point.x : x;

  const top = direction.includes("n") ? point.y : y;

  const right = direction.includes("e") ? point.x : x + width;

  const bottom = direction.includes("s") ? point.y : y + height;

  return rectangle({
    x: left,
    y: top
  }, {
    x: right,
    y: bottom
  });
}

export function imageBounds(image: HTMLImageElement): IRect {
  return {
    x: 0,
    y: 0,
    width: image.naturalWidth,
    height: image.naturalHeight
  };
}

// Annotation widths and crops use source pixels, even when the canvas is scaled.
export function toPoint(event: Pick<PointerEvent, "clientX" | "clientY">, rect: DOMRect, image: IRect, bounds = image): IPoint {
  return {
    x: clamp(Math.round((event.clientX - rect.left) * image.width / rect.width), bounds.x, bounds.x + bounds.width),
    y: clamp(Math.round((event.clientY - rect.top) * image.height / rect.height), bounds.y, bounds.y + bounds.height)
  };
}
