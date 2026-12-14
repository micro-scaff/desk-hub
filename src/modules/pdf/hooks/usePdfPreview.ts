import {
  useEffect,
  useRef,
  useState,
  useLayoutEffect
} from "react";
import type {
  RefObject
} from "react";

import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";
import {
  paintWatermark
} from "@/shared/utils/watermark";

import type {
  IQueueItem,
  IPdfOptions
} from "../types";
import {
  previewPage
} from "../services";
import {
  pageNumbers
} from "../utils";

interface IPreview {
  canvas?: HTMLCanvasElement;
  failed: boolean;
  sourceRef: RefObject<HTMLCanvasElement | null>;
}

interface IPage {
  page: number;
  canvas?: HTMLCanvasElement;
}

export default function usePdfPreview(item: IQueueItem, options: IPdfOptions, page: number): IPreview {
  const [
    preview,
    setPreview
  ] = useState<IPage>();

  const canvas = preview?.page === page ? preview.canvas : undefined;

  const failed = preview?.page === page && !preview.canvas;

  const sourceRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const controller = new AbortController();

    previewPage(item.file, page, controller.signal).then(image => {
      if (controller.signal.aborted) {
        return;
      }

      sourceRef.current = image;
      setPreview({
        page,
        canvas: createSurface(image.width, image.height)
      });
    }).catch(() => {
      if (!controller.signal.aborted) {
        setPreview({
          page
        });
      }
    });

    return () => {
      controller.abort();
    };
  }, [
    item,
    page
  ]);

  // 水印只画在预览副本上，再次编辑时使用未加水印的页面。
  useLayoutEffect(() => {
    const source = sourceRef.current;

    if (!canvas || !source) {
      return;
    }

    const context = getCanvasContext(canvas);

    context.drawImage(source, 0, 0);

    if (!options.mark) {
      return;
    }

    try {
      if (pageNumbers(options.range, item.pages).includes(page)) {
        paintWatermark(context, {
          x: 0,
          y: 0,
          width: canvas.width,
          height: canvas.height
        }, options.mark);
      }
    } catch {

      // 输入页码的中间状态可能尚不完整，导出时再显示具体校验错误。
    }
  }, [
    canvas,
    options,
    item,
    page
  ]);

  return {
    canvas,
    failed,
    sourceRef
  };
}
