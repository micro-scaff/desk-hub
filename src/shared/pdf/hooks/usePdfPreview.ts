/**
 * 复用当前预览文档，将单页渲染结果用于旋转和水印展示。
 */
import {
  useEffect,
  useRef,
  useMemo,
  useState,
  useLayoutEffect
} from "react";
import type {
  RefObject
} from "react";

import drawOriented from "@/shared/utils/image/drawOriented";
import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IQueueItem
} from "../types";
import usePreviewDocument from "./usePreviewDocument";

interface IPreview {
  canvas?: HTMLCanvasElement;
  failed: boolean;
  sourceRef: RefObject<HTMLCanvasElement | null>;
}

interface IPage {
  page: number;
  canvas?: HTMLCanvasElement;
}

/**
 * 缓存源页并按手动方向生成预览，让水印编辑器使用无水印的旋转页。
 * @param item 队列条目
 * @param page 从一开始的源页码
 * @param active 是否为当前可见操作
 * @param decorate 叠加内容的绘制函数
 * @returns 当前画布、加载状态和编辑底图
 */
export default function usePdfPreview(item: IQueueItem, page: number, active: boolean, decorate?: (context: CanvasRenderingContext2D, page: number) => void): IPreview {
  const render = usePreviewDocument(item.file, active);

  const [
    preview,
    setPreview
  ] = useState<IPage>();

  const raw = preview?.page === page ? preview.canvas : undefined;

  const turns = item.pageTurns?.[page] ?? 0;

  // 旋转时复用 PDF.js 已按原始角度渲染的页面，不重复解析文档。
  const source = useMemo(() => {
    if (!raw || !turns) {
      return raw;
    }

    const width = turns % 2 ? raw.height : raw.width;

    const height = turns % 2 ? raw.width : raw.height;

    const rotated = createSurface(width, height);

    drawOriented(getCanvasContext(rotated), raw, {
      x: 0,
      y: 0,
      width,
      height
    }, turns);

    return rotated;
  }, [
    raw,
    turns
  ]);

  const canvas = useMemo(() => {
    return source && createSurface(source.width, source.height);
  }, [
    source
  ]);

  const failed = preview?.page === page && !preview.canvas;

  const sourceRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active || preview?.page === page) {
      return;
    }

    const controller = new AbortController();

    render(page, controller.signal).then(image => {
      if (controller.signal.aborted) {
        return;
      }

      setPreview({
        page,
        canvas: image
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
    render,
    active,
    preview?.page,
    page
  ]);

  // 在副本上绘制预览，保留原始页面供编辑时使用。
  useLayoutEffect(() => {
    sourceRef.current = source ?? null;

    if (!canvas || !source) {
      return;
    }

    const context = getCanvasContext(canvas);

    context.drawImage(source, 0, 0);

    decorate?.(context, page);
  }, [
    canvas,
    source,
    decorate,
    page
  ]);

  return {
    canvas,
    failed,
    sourceRef
  };
}
