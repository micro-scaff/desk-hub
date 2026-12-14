import {
  lazy
} from "react";
import type {
  ReactNode
} from "react";

import {
  CalendarDays,
  ContactRound,
  ScanLine,
  ScanText
} from "lucide-react";
import type {
  LucideIcon
} from "lucide-react";

import type {
  TToolId
} from "@/shared/contracts/tools";
import type {
  IImageInput
} from "@/shared/utils/image";

const Screenshot = lazy(() => {
  return import("@/modules/screenshot");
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

interface IToolContext {
  active: boolean;
  shortcut: string;
  openSettings: () => void;
  extractText?: (blob: Blob) => void;
  image?: IImageInput & { id: string };
}

interface ITool {
  icon: LucideIcon;
  render: (context: IToolContext) => ReactNode;
}

// Only pass each module the capabilities it uses.
export const tools: Record<TToolId, ITool> = {
  screenshot: {
    icon: ScanLine,
    render: ({
      shortcut, openSettings, extractText
    }) => {
      return (
        <Screenshot
          shortcut={shortcut}
          onSettings={openSettings}
          onExtractText={extractText} />
      );
    }
  },
  ocr: {
    icon: ScanText,
    render: ({
      image, active
    }) => {
      return (
        <OCR
          key={image?.id}
          incoming={image}
          active={active} />
      );
    }
  },
  calendar: {
    icon: CalendarDays,
    render: ({
      active
    }) => {
      return <Calendar active={active} />;
    }
  },
  "id-photo": {
    icon: ContactRound,
    render: ({
      active
    }) => {
      return <Portrait active={active} />;
    }
  }
};
