import {
  decodeImage
} from "@/shared/utils/image";

import overlaps from "./overlaps";
import decodeUrl from "./decodeUrl";
import type {
  TAnnotation
} from "../drawing";
import translateMark from "../drawing/translateMark";
import type {
  IRect
} from "../geometry";

/** 仅本次运行中显式保存的副本，按选区原点平移标注，图片水印与遮挡另存为本地图像数据。 */
function pack(marks: TAnnotation[], box: IRect): string {
  const layers = marks.
      filter(mark => {
        return overlaps(mark, box);
      }).
      map(mark => {
        return translateMark(mark, -box.x, -box.y);
      });

  const images = new Map<HTMLCanvasElement, number>();

  return JSON.stringify(layers, (_key, value: unknown) => {
    if (typeof HTMLCanvasElement === "undefined" || !(value instanceof HTMLCanvasElement)) {
      return value;
    }

    const previous = images.get(value);

    if (previous !== undefined) {
      return {
        canvasId: previous
      };
    }

    const canvasId = images.size;

    images.set(value, canvasId);

    return {
      canvasId,
      url: value.toDataURL("image/png")
    };
  });
}

async function unpack(text: string): Promise<TAnnotation[]> {
  const sources: {
    url: string;
    target: HTMLCanvasElement;
  }[] = [];

  const result = JSON.parse(text, (_key, value: unknown) => {
    if (!value || typeof value !== "object" || !("canvasId" in value)) {
      return value;
    }

    const {
      canvasId
    } = value;

    if (typeof canvasId !== "number" || !Number.isSafeInteger(canvasId) || canvasId < 0 || canvasId > sources.length) {
      throw new Error("副本中的图片编号无效。");
    }

    if (canvasId < sources.length) {
      return sources[canvasId].target;
    }

    if (!("url" in value) || typeof value.url !== "string" || !value.url.startsWith("data:image/png;base64,")) {
      throw new Error("副本中的图片数据无效。");
    }

    const {
      url
    } = value;

    const target = document.createElement("canvas");

    sources.push({
      url,
      target
    });

    return target;
  }) as TAnnotation[];

  function valid(mark: TAnnotation): boolean {
    if (!mark || !mark.tool) {
      return false;
    }

    if (mark.tool === "watermark") {
      return Boolean(mark.bounds && mark.watermark);
    }

    if (typeof mark.tool === "object" && (typeof HTMLCanvasElement === "undefined" || !(mark.tool.cover instanceof HTMLCanvasElement))) {
      return false;
    }

    return Array.isArray(mark.points) && mark.points.length > 0;
  }

  if (!Array.isArray(result) || result.some(mark => {
    return !valid(mark);
  })) {
    throw new Error("无法读取这份可编辑副本。");
  }

  for (const {
    url, target
  } of sources) {
    const file = new Blob([
      decodeUrl(url)
    ], {
      type: "image/png"
    });

    // eslint-disable-next-line no-await-in-loop -- 逐张还原大图，限制并发解码的内存。
    const decoded = await decodeImage(file);

    target.width = decoded.width;
    target.height = decoded.height;
    target.getContext("2d")?.drawImage(decoded, 0, 0);
    decoded.width = 0;
  }

  return result;
}

export default {
  pack,
  unpack
};
