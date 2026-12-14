import {
  createSurface,
  decodeImage,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IFilters
} from "../types";
import skewAngle from "./skewAngle";
import scanPixels from "./scanPixels";
import signaturePixels from "./signaturePixels";

/** 旋转后的外接框全部保留，避免纠偏切掉页面四角。 */
function turn(source: HTMLCanvasElement, angle: number): HTMLCanvasElement {
  if (angle === 0) {
    return source;
  }

  const {
    width, height
  } = source;

  const radians = (angle * Math.PI) / 180;

  const sin = Math.abs(Math.sin(radians));

  const cos = Math.abs(Math.cos(radians));

  const output = createSurface(Math.ceil(width * cos + height * sin - 1e-8), Math.ceil(width * sin + height * cos - 1e-8), "#ffffff");

  const context = getCanvasContext(output);

  context.translate(output.width / 2, output.height / 2);
  context.rotate(radians);
  context.drawImage(source, -width / 2, -height / 2);

  return output;
}

export default async function filterDocument(
    file: Blob,
    signature: boolean,
    options: IFilters,
    signal: AbortSignal
): Promise<HTMLCanvasElement> {
  const source = await decodeImage(file);

  signal.throwIfAborted();
  const context = getCanvasContext(source);

  const image = context.getImageData(0, 0, source.width, source.height);

  if (signature) {
    const box = signaturePixels(image, options.threshold, options.ink);

    context.putImageData(image, 0, 0);

    if (!options.trim) {
      return source;
    }

    const output = createSurface(box.width, box.height);

    getCanvasContext(output).drawImage(source, -box.x, -box.y);

    return output;
  }

  scanPixels(image, options.strength, options.binary);
  context.putImageData(image, 0, 0);
  const correction = options.auto ? skewAngle(image, options.turns) : 0;

  return turn(source, options.turns * 90 + correction + options.angle);
}
