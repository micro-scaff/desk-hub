import {
  Combine,
  FileImage,
  FileSpreadsheet,
  FileText,
  ScanText,
  Scissors,
  Stamp
} from "lucide-react";

import PdfImages from "./images";
import OfficeExport from "./office";
import PdfText from "./text";
import PdfMerge from "./merge";
import PdfSplit from "./split";
import PdfWatermark from "./watermark";
import type {
  IPdfPage
} from "./types";

/**
 * PDF 工具内部的功能分组和显示顺序，首项为初次打开的页面。
 */
const operations = [
  {
    label: "pdf:convert",
    actions: [
      {
        id: "images",
        icon: FileImage,
        label: "common:toImages",
        page: PdfImages
      },
      {
        id: "word",
        icon: FileText,
        label: "pdf:word",
        page: (props: IPdfPage) => {
          return (
            <OfficeExport
              {...props}
              format="word" />
          );
        }
      },
      {
        id: "excel",
        icon: FileSpreadsheet,
        label: "pdf:excel",
        page: (props: IPdfPage) => {
          return (
            <OfficeExport
              {...props}
              format="excel" />
          );
        }
      },
      {
        id: "text",
        icon: ScanText,
        label: "common:extractText",
        page: PdfText
      }
    ]
  },
  {
    label: "pdf:organize",
    actions: [
      {
        id: "merge",
        icon: Combine,
        label: "pdf:merge",
        page: PdfMerge
      },
      {
        id: "split",
        icon: Scissors,
        label: "pdf:split",
        page: PdfSplit
      },
      {
        id: "watermark",
        icon: Stamp,
        label: "pdf:watermark",
        page: PdfWatermark
      }
    ]
  }
] as const;

export default operations;
