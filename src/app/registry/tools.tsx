/** 注册按需加载的工具页面，并由应用层协调跨工具操作。 */
import {
  lazy
} from "react";
import type {
  ComponentType,
  ReactNode
} from "react";

import type {
  TToolId
} from "@/shared/contracts/tools";
import type {
  IImageInput
} from "@/shared/utils/image";

interface IPageProps {
  active: boolean;
  tasksEnabled: boolean;
  shortcut: string;
  onSettings: () => void;
  onExtractText?: (blob: Blob) => void;
  incoming?: IImageInput & { id: string };
}

// 懒加载组件在首次渲染前固定，切换工具时原页面仍保留自己的草稿。
const pages: Record<TToolId, ComponentType<IPageProps>> = {
  "screenshot": lazy(() => {
    return import("@/modules/screenshot");
  }),
  "scroll": lazy(() => {
    return import("@/modules/scroll");
  }),
  "ocr": lazy(() => {
    return import("@/modules/ocr");
  }),
  "id-photo": lazy(() => {
    return import("@/modules/id-photo");
  }),
  "id-layout": lazy(() => {
    return import("@/modules/id-layout");
  }),
  "batch-watermark": lazy(() => {
    return import("@/modules/batch-watermark");
  }),
  "stitch": lazy(() => {
    return import("@/modules/stitch");
  }),
  "scan": lazy(() => {
    return import("@/modules/scan");
  }),
  "signature": lazy(() => {
    return import("@/modules/signature");
  }),
  "word-pdf": lazy(() => {
    return import("@/modules/word-pdf");
  }),
  "word-images": lazy(() => {
    return import("@/modules/word-images");
  }),
  "ppt-images": lazy(() => {
    return import("@/modules/ppt-images");
  }),
  "pdf-images": lazy(() => {
    return import("@/modules/pdf-images");
  }),
  "images-pdf": lazy(() => {
    return import("@/modules/images-pdf");
  }),
  "pdf-merge": lazy(() => {
    return import("@/modules/pdf-merge");
  }),
  "pdf-split": lazy(() => {
    return import("@/modules/pdf-split");
  }),
  "pdf-watermark": lazy(() => {
    return import("@/modules/pdf-watermark");
  }),
  "pdf-text": lazy(() => {
    return import("@/modules/pdf-text");
  }),
  "pdf-word": lazy(() => {
    return import("@/modules/pdf-word");
  }),
  "pdf-excel": lazy(() => {
    return import("@/modules/pdf-excel");
  }),
  "rename": lazy(() => {
    return import("@/modules/rename");
  }),
  "text-clean": lazy(() => {
    return import("@/modules/text-clean");
  }),
  "text-extract": lazy(() => {
    return import("@/modules/text-extract");
  }),
  "text-mask": lazy(() => {
    return import("@/modules/text-mask");
  }),
  "id-check": lazy(() => {
    return import("@/modules/id-check");
  }),
  "calendar": lazy(() => {
    return import("./CalendarPage");
  }),
  "notes": lazy(() => {
    return import("@/modules/notes");
  }),
  "tasks": lazy(() => {
    return import("@/modules/tasks");
  }),
  "pets": lazy(() => {
    return import("@/modules/pets");
  })
};

export function renderTool({
  id, incoming, ...props
}: IPageProps & { id: TToolId }): ReactNode {
  const Page = pages[id];

  // 收到新截图时只重置 OCR，其他工具保留未完成的编辑。
  const image = id === "ocr" ? incoming : undefined;

  return (
    <Page
      key={image?.id}
      {...props}
      incoming={image} />
  );
}
