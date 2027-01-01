/**
 * 注册按需加载的工具页面，并由应用层协调跨工具操作。
 */
import {
  lazy,
  memo
} from "react";
import type {
  ComponentType,
  ReactNode
} from "react";
import {
  useTranslation
} from "react-i18next";

import type {
  TToolId
} from "@/shared/contracts/tools";
import TextWorkerContext from "@/shared/components/TextWorkspace/TextWorkerContext";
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
  "screen-recorder": lazy(() => {
    return import("@/modules/screen-recorder");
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
  "images-pdf": lazy(() => {
    return import("@/modules/images-pdf");
  }),
  "word": lazy(() => {
    return import("@/modules/word");
  }),
  "ppt": lazy(() => {
    return import("@/modules/ppt");
  }),
  "pdf": lazy(() => {
    return import("@/modules/pdf");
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

/**
 * 延迟加载文字规则，避免在主窗口启动时加载四个工具的处理代码。
 * @returns 使用本地资源的文字处理线程。
 */
function createWorker(): Worker {
  return new Worker(new URL("textWorker.ts", import.meta.url), {
    type: "module"
  });
}

/**
 * 保留工具的内部状态和语言订阅，跳过无关的侧栏、引导及其他工具更新。
 * @param page 当前工具实际使用的页面参数。
 * @returns 由工具编号决定的懒加载页面。
 */
function ToolPage(page: IPageProps & { id: TToolId }): ReactNode {
  const {
    id, ...props
  } = page;

  // 使用全局取词函数的工具也需要在切换语言和更新本地翻译后重绘。
  useTranslation("common", {
    bindI18nStore: "added removed"
  });
  const Page = pages[id];

  return (
    <TextWorkerContext value={{
      id,
      createWorker
    }}>
      <Page {...props} />
    </TextWorkerContext>
  );
}

const MemoToolPage = memo(ToolPage);

/**
 * 只把快捷键、待办开关和跨工具操作的变化传给使用它们的页面。
 * @param page 工具编号和页面参数。
 * @returns 保留独立编辑状态的工具页面。
 */
export function renderTool(page: IPageProps & { id: TToolId }): ReactNode {
  const {
    id, incoming, shortcut, tasksEnabled, onExtractText, ...props
  } = page;

  // 收到新截图时只重置 OCR，其他工具保留未完成的编辑。
  const image = id === "ocr" ? incoming : undefined;

  return (
    <MemoToolPage
      key={image?.id}
      id={id}
      {...props}
      shortcut={id === "screenshot" ? shortcut : ""}
      tasksEnabled={id === "calendar" && tasksEnabled}
      onExtractText={id === "screenshot" || id === "scroll" ? onExtractText : undefined}
      incoming={image} />
  );
}
