import {
  createSurface,
  decodeImage,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IFilters
} from "../types";
import signaturePixels from "./signaturePixels";

export default async function filterDocument(
    file: Blob,
    options: IFilters,
    signal: AbortSignal, turns = 0
): Promise<HTMLCanvasElement> {
  const source = await decodeImage(file, turns);

  signal.throwIfAborted();
  const context = getCanvasContext(source);

  const image = context.getImageData(0, 0, source.width, source.height);

  const box = signaturePixels(image, options.threshold, options.ink);

  context.putImageData(image, 0, 0);

  if (!options.trim) {
    return source;
  }

  const output = createSurface(box.width, box.height);

  getCanvasContext(output).drawImage(source, -box.x, -box.y);

  return output;
}
