import type {
  ReactElement
} from "react";

import {
  RefreshCw,
  ScanText
} from "lucide-react";

import {
  ImagePanel,
  ImagePanelRow,
  ResultHint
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

      <div
        className={styles.result}
        aria-busy={busy}>
        {retry && !busy ? (
          <textarea
            aria-label="识别结果"
            placeholder="可在这里编辑识别结果"
            value={text}
            spellCheck={false}
            onChange={event => {
              onChange(event.target.value);
            }} />
        ) : (
          <ResultHint
            busy={busy}
            message={busy ? "正在识别图片中的文字…" : "导入图片后自动识别，结果可直接编辑"} />
        )}
      </div>

      <ImagePanelRow>
        <small role="status">
          <ScanText
            size={16}
            aria-hidden />

          {busy ? "正在本地识别…" : "本地识别"}
        </small>

        <small>
          {`${text.length} 字`}
        </small>
      </ImagePanelRow>
    </ImagePanel>
  );
}
