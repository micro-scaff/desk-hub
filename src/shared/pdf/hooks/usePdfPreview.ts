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
  previewPage
} from "../utils";
import type {
  IQueueItem
} from "../types";

interface IPreview {
  canvas?: HTMLCanvasElement;
  failed: boolean;
  sourceRef: RefObject<HTMLCanvasElement | null>;
}

interface IPage {
  page: number;
  canvas?: HTMLCanvasElement;
}

export default function usePdfPreview(item: IQueueItem, page: number, decorate?: (context: CanvasRenderingContext2D, page: number) => void): IPreview {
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

  // 在副本上绘制预览，保留原始页面供编辑时使用。
  useLayoutEffect(() => {
    const source = sourceRef.current;

    if (!canvas || !source) {
      return;
    }

    const context = getCanvasContext(canvas);

    context.drawImage(source, 0, 0);

    decorate?.(context, page);
  }, [
    canvas,
    decorate,
    page
  ]);

  return {
    canvas,
    failed,
    sourceRef
  };
}
