import {
  Activity
} from "react";

import {
  FileImage,
  FileText,
  FileSpreadsheet,
  ScanText,
  Combine,
  Scissors,
  Stamp
} from "lucide-react";

import t from "@/i18";
import {
  documentActions
} from "@/shared/contracts/tools";
import useDocumentMode from "@/shared/hooks/useDocumentMode";
import {
  useOfficeJob
} from "@/shared/office/hooks";
import {
  imageOutput
} from "@/shared/office/services";

import PdfImages from "./images";
import PdfWord from "./word";
import PdfExcel from "./excel";
import PdfText from "./text";
import PdfMerge from "./merge";
import PdfSplit from "./split";
import PdfWatermark from "./watermark";
import styles from "./index.module.css";

interface IProps {
  active: boolean;
}

const operations = {
  images: {
    icon: FileImage,
    label: "pdf:images",
    page: PdfImages
  },
  word: {
    icon: FileText,
    label: "pdf:word",
    page: PdfWord
  },
  excel: {
    icon: FileSpreadsheet,
    label: "pdf:excel",
    page: PdfExcel
  },
  text: {
    icon: ScanText,
    label: "pdf:text",
    page: PdfText
  },
  merge: {
    icon: Combine,
    label: "pdf:merge",
    page: PdfMerge
  },
  split: {
    icon: Scissors,
    label: "pdf:split",
    page: PdfSplit
  },
  watermark: {
    icon: Stamp,
    label: "pdf:watermark",
    page: PdfWatermark
  }
};

const groups = [
  {
    label: "pdf:convert",
    actions: documentActions.pdf.slice(0, 4)
  },
  {
    label: "pdf:organize",
    actions: documentActions.pdf.slice(4)
  }
];

/**
 * 在共享的 PDF 队列上切换转换和页面处理操作，后台面板保留编辑状态并暂停预览。
 * @param props 工具页状态。
 * @param props.active PDF 工具是否位于前台。
 * @returns 二级导航和所选操作的工作区。
 */
export default function Pdf({
  active
}: IProps): React.JSX.Element {
  const [
    mode,
    setMode
  ] = useDocumentMode("pdf");

  const documents = useOfficeJob("PDF", imageOutput);

  return (
    <div className={styles.workspace}>
      <nav
        className={styles.menu}
        aria-label={t("tools:pdf")}>
        <h2>
          {t("tools:pdf")}
        </h2>

        {groups.map(group => {
          return (
            <div
              key={group.label}
              role="group"
              aria-label={t(group.label)}>
              <h3>
                {t(group.label)}
              </h3>

              {group.actions.map(id => {
                const {
                  icon: Icon, label
                } = operations[id];

                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={mode === id ? "page" : undefined}
                    disabled={documents.busy}
                    onClick={() => {
                      if (mode === id) {
                        return;
                      }

                      documents.reset();
                      setMode(id);
                    }}>
                    <Icon
                      size={17}
                      aria-hidden />

                    {t(label)}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {documentActions.pdf.map(id => {
        const {
          page: Page
        } = operations[id];

        return (
          <Activity
            key={id}
            mode={mode === id ? "visible" : "hidden"}>
            <div className={styles.panel}>
              <Page
                active={active && mode === id}
                documents={documents} />
            </div>
          </Activity>
        );
      })}
    </div>
  );
}
