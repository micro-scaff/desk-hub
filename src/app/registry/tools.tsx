/** 注册按需加载的工具页面，并由应用层协调跨工具操作。 */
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
  return import("./CalendarPage");
});

const Portrait = lazy(() => {
  return import("@/modules/id-photo");
});

const PDF = lazy(() => {
  return import("@/modules/pdf");
});

const Office = lazy(() => {
  return import("@/modules/office");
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

const Pets = lazy(() => {
  return import("@/modules/pets");
});

interface IToolContext {
  id: TToolId;
  active: boolean;
  tasksEnabled: boolean;
  shortcut: string;
  openSettings: () => void;
  extractText?: (blob: Blob) => void;
  image?: IImageInput & { id: string };
}

/**
 * 按工具标识渲染页面，同组的不同页面各自保存草稿。
 * @param context 工具标识、页面激活状态与跨工具操作。
 * @param context.id 当前工具标识。
 * @param context.active 是否为当前可见页面。
 * @param context.tasksEnabled 是否在日历中联动待办。
 * @param context.shortcut 屏幕截图快捷键。
 * @param context.openSettings 打开设置页。
 * @param context.extractText 将图片送往文字识别页。
 * @param context.image 其他工具传入的图片。
 * @returns 对应工具的页面节点。
 */
export function renderTool({
  id, active, tasksEnabled, shortcut, openSettings, extractText, image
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
      return (
        <Calendar
          active={active}
          tasksEnabled={tasksEnabled} />
      );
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
    case "pets": {
      return <Pets active={active} />;
    }
    case "rename": {
      return <Rename active={active} />;
    }
    case "word-pdf":
    case "word-images":
    case "ppt-images": {
      return (
        <Office
          active={active}
          mode={id} />
      );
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
