import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";

import type IScanOptions from "./IScanOptions";
import runScan from "./runScan";

export default async function renderScan(file: Blob, options: IScanOptions, signal: AbortSignal, maxEdge = 16_384): Promise<HTMLCanvasElement> {
  const result = await runScan(file, signal, maxEdge, options);

  try {
    signal.throwIfAborted();
    const canvas = createSurface(result.width, result.height);

    getCanvasContext(canvas).drawImage(result, 0, 0);

    return canvas;
  } finally {
    result.close();
  }
}
