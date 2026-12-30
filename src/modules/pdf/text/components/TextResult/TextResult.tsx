import type {
  JSX
} from "react";

import {
  Copy,
  Download
} from "lucide-react";

import t from "@/i18";
import {
  ResultHint
} from "@/shared/components";
import type {
  IOfficeJob
} from "@/shared/office/types";

import styles from "./TextResult.module.css";

interface IResultProps {
  documents: IOfficeJob;
  text: string;
  setText: (text: string) => void;
}

/**
 * 编辑当前 PDF 的文字提取结果并复制或保存为 TXT。
 * @param props 当前文档、提取内容和编辑回调。
 * @returns 文字结果及操作按钮。
 */
export default function TextResult(props: IResultProps): JSX.Element {
  const {
    text, setText, documents
  } = props;

  const {
    current, busy
  } = documents;

  const disabled = busy || !current || !text.trim();

  function exportText(copy: boolean): Promise<void> {
    return documents.perform(async task => {
      if (!current) {
        return;
      }

      if (copy) {
        await window.deskHub.copyText(text);
        task.progress(t("common:copied"));
      } else {
        const bytes = new TextEncoder().encode(text);

        const name = current.file.name.replace(/\.pdf$/i, "");

        if (await window.deskHub.saveFile(bytes, `${name}.txt`, "copy")) {
          task.progress(t("common:saved"));
        }
      }
    });
  }

  return (
    <div className={styles.output}>
      {current ? (
        <textarea
          aria-label={t("pdf:extractedText")}
          placeholder={t("pdf:editTheExtractedTextHere")}
          value={text}
          disabled={busy}
          onChange={event => {
            documents.reset();
            setText(event.target.value);
          }} />
      ) : (
        <ResultHint message={t("pdf:importAPDFAndExtractTextToEdit")} />
      )}

      <footer>
        <button
          className="btn"
          onClick={() => {
            void exportText(true);
          }}
          disabled={disabled}>
          <Copy />
          {t("pdf:copy")}
        </button>

        <button
          className="btn"
          onClick={() => {
            void exportText(false);
          }}
          disabled={disabled}>
          <Download />
          {t("pdf:saveTXT")}
        </button>
      </footer>
    </div>
  );
}
