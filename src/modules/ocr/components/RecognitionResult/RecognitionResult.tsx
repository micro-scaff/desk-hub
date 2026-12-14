import type {
  ReactElement
} from "react";

import {
  RefreshCw,
  ScanText
} from "lucide-react";

import {
  ImagePanel,
  ImagePanelRow
} from "@/shared/components";

import styles from "./RecognitionResult.module.css";

interface IResultProps {
  text: string;
  busy: boolean;
  retry?: () => void;
  onChange: (text: string) => void;
}

export default function RecognitionResult({
  text, busy, retry, onChange
}: IResultProps): ReactElement {
  return (
    <ImagePanel>
      <ImagePanelRow>
        <span>识别结果</span>

        {retry && (
          <button
            type="button"
            disabled={busy}
            className="btn"
            onClick={retry}>
            <RefreshCw />
            重新识别
          </button>
        )}
      </ImagePanelRow>

      <textarea
        className={styles.result}
        aria-label="识别结果"
        placeholder={busy ? "正在识别…" : "识别的文字会显示在这里"}
        value={text}
        disabled={busy || !retry}
        spellCheck={false}
        onChange={event => {
          onChange(event.target.value);
        }} />

      <ImagePanelRow>
        <small>
          <ScanText size={16} />
          {busy ? "正在本地识别…" : "本地识别"}
        </small>

        <small>
          {`${text.length} 字`}
        </small>
      </ImagePanelRow>
    </ImagePanel>
  );
}
