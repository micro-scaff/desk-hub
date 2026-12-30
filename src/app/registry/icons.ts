/** 维护每个工具在导航中的图标。 */
import {
  BadgeCheck,
  CalendarDays,
  ContactRound,
  EyeOff,
  FileBadge,
  FileImage,
  FileOutput,
  FileSpreadsheet,
  FileText,
  FileType2,
  Files,
  FolderPen,
  IdCard,
  ImageDown,
  Images,
  ListChecks,
  PanelsTopLeft,
  PawPrint,
  Presentation,
  RemoveFormatting,
  Scan,
  ScanLine,
  ScanText,
  Scissors,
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

const icons: Record<TToolId, LucideIcon> = {
  "screenshot": ScanLine,
  "scroll": ScrollText,
  "ocr": ScanText,
  "id-photo": ContactRound,
  "id-layout": IdCard,
  "batch-watermark": Stamp,
  "stitch": PanelsTopLeft,
  "scan": Scan,
  "signature": Signature,
  "word-pdf": FileOutput,
  "word-images": Images,
  "ppt-images": Presentation,
  "pdf-images": ImageDown,
  "images-pdf": FileImage,
  "pdf-merge": Files,
  "pdf-split": Scissors,
  "pdf-watermark": FileBadge,
  "pdf-text": FileText,
  "pdf-word": FileType2,
  "pdf-excel": FileSpreadsheet,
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
