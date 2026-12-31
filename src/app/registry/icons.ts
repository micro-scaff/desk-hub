import {
  BadgeCheck,
  CalendarDays,
  ContactRound,
  EyeOff,
  FileImage,
  FileText,
  FileType2,
  FolderPen,
  IdCard,
  ListChecks,
  MonitorPlay,
  PanelsTopLeft,
  PawPrint,
  Presentation,
  RemoveFormatting,
  Scan,
  ScanLine,
  ScanText,
  ScrollText,
  Signature,
  Stamp,
  StickyNote,
  TextSearch
} from "lucide-react";
import type {
  LucideIcon
} from "lucide-react";

import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 每个工具在导航中的图标。
 */
const icons: Record<TToolId, LucideIcon> = {
  "screenshot": ScanLine,
  "scroll": ScrollText,
  "screen-recorder": MonitorPlay,
  "ocr": ScanText,
  "id-photo": ContactRound,
  "id-layout": IdCard,
  "batch-watermark": Stamp,
  "stitch": PanelsTopLeft,
  "scan": Scan,
  "signature": Signature,
  "images-pdf": FileImage,
  "word": FileType2,
  "ppt": Presentation,
  "pdf": FileText,
  "rename": FolderPen,
  "text-clean": RemoveFormatting,
  "text-extract": TextSearch,
  "text-mask": EyeOff,
  "id-check": BadgeCheck,
  "calendar": CalendarDays,
  "notes": StickyNote,
  "tasks": ListChecks,
  "pets": PawPrint
};

export default icons;
