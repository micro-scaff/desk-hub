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
        setStatus("已复制");
      } else {
        const bytes = new TextEncoder().encode(text);

        const name = items[0].file.name.replace(/\.pdf$/i, "");

        if (await window.deskHub.saveFile(bytes, `${name}.txt`)) {
          setStatus("已保存");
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
        <ResultHint message="导入 PDF 并提取文字后，可在这里编辑结果" />
      ) : (
        <textarea
          aria-label="提取结果"
          placeholder="提取后的文字可在这里编辑"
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
          复制
        </button>

        <button
          className="btn"
          onClick={() => {
            void exportText(false);
          }}
          disabled={disabled}>
          <Download />
          保存 TXT
        </button>

        <span role="status">
          {status}
        </span>
      </footer>
    </div>
  );
}
