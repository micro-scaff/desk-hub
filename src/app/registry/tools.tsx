import {
  lazy
} from "react";
import type {
  ReactNode
} from "react";

import type {
  TToolId
} from "@/shared/contracts/tools";
import type {
  IImageInput
} from "@/shared/utils/image";

const Screenshot = lazy(() => {
  return import("@/modules/screenshot");
});

const ScrollCapture = lazy(() => {
  return import("@/modules/screenshot/scroll");
});

const OCR = lazy(() => {
  return import("@/modules/ocr");
});

const Calendar = lazy(() => {
  return import("@/modules/calendar");
});

const Portrait = lazy(() => {
  return import("@/modules/id-photo");
});

const PDF = lazy(() => {
  return import("@/modules/pdf");
});

const ImageTools = lazy(() => {
  return import("@/modules/image-tools");
});

const TextTools = lazy(() => {
  return import("@/modules/text-tools");
});

const Rename = lazy(() => {
  return import("@/modules/rename");
});

const Notes = lazy(() => {
  return import("@/modules/notes");
});

const Tasks = lazy(() => {
  return import("@/modules/tasks");
});

interface IToolContext {
  id: TToolId;
  active: boolean;
  shortcut: string;
  openSettings: () => void;
  extractText?: (blob: Blob) => void;
  image?: IImageInput & { id: string };
}

/** 工具入口按需加载。同一组的不同页面各自保存草稿，跨工具跳转由外壳负责。 */
export function renderTool({
  id, active, shortcut, openSettings, extractText, image
}: IToolContext): ReactNode {
  switch(id) {
    case "screenshot": {
      return (
        <Screenshot
          active={active}
          shortcut={shortcut}
          onSettings={openSettings}
          onExtractText={extractText} />
      );
    }
    case "scroll": {
      return (
        <ScrollCapture
          active={active}
          onExtractText={extractText} />
      );
    }
    case "ocr": {
      return (
        <OCR
          key={image?.id}
          incoming={image}
          active={active} />
      );
    }
    case "calendar": {
      return <Calendar active={active} />;
    }
    case "id-photo": {
      return <Portrait active={active} />;
    }
    case "notes": {
      return <Notes />;
    }
    case "tasks": {
      return <Tasks />;
    }
    case "rename": {
      return <Rename active={active} />;
    }
    case "batch-watermark":
    case "stitch":
    case "scan":
    case "signature":
    case "id-layout": {
      return (
        <ImageTools
          active={active}
          mode={id} />
      );
    }
    case "text-clean":
    case "text-extract":
    case "text-mask":
    case "id-check": {
      return <TextTools mode={id} />;
    }
    default: {
      return (
        <PDF
          active={active}
          mode={id} />
      );
    }
  }
}
