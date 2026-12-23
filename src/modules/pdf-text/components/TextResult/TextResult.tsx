import {
  useState
} from "react";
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
import {
  describeError
} from "@/shared/utils/image";
import type {
  IQueueItem
} from "@/shared/pdf/types";

import styles from "./TextResult.module.css";

interface IResultProps {
  items: IQueueItem[];
  busy: boolean;
  text: string;
  setText: (text: string) => void;
  setError: (error: string) => void;
}

export default function TextResult({
  text, setText, setError, busy, items
}: IResultProps): JSX.Element {
  const [
    status,
    setStatus
  ] = useState("");

  const [
    saving,
    setSaving
  ] = useState(false);

  const locked = busy || saving || items.length === 0;

  const disabled = locked || !text.trim();

  async function exportText(copy: boolean): Promise<void> {
    setSaving(true);
    setError("");
    setStatus("");

    try {
      if (copy) {
        await window.deskHub.copyText(text);
        setStatus(t("pdf-text:copied"));
      } else {
        const bytes = new TextEncoder().encode(text);

        const name = items[0].file.name.replace(/\.pdf$/i, "");

        if (await window.deskHub.saveFile(bytes, `${name}.txt`, "copy")) {
          setStatus(t("pdf-text:saved"));
        }
      }
    } catch (error) {
      setError(describeError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.output}>
      {items.length === 0 ? (
        <ResultHint message={t("pdf-text:importAPDFAndExtractTextToEdit")} />
      ) : (
        <textarea
          aria-label={t("pdf-text:extractedText")}
          placeholder={t("pdf-text:editTheExtractedTextHere")}
          value={text}
          disabled={locked}
          onChange={event => {
            setStatus("");
            setText(event.target.value);
          }} />
      )}

      <footer>
        <button
          className="btn"
          onClick={() => {
            void exportText(true);
          }}
          disabled={disabled}>
          <Copy />
          {t("pdf-text:copy")}
        </button>

        <button
          className="btn"
          onClick={() => {
            void exportText(false);
          }}
          disabled={disabled}>
          <Download />
          {t("pdf-text:saveTXT")}
        </button>

        <span role="status">
          {status}
        </span>
      </footer>
    </div>
  );
}
