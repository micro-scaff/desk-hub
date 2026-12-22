import type {
  ReactElement
} from "react";

import {
  RefreshCw,
  ScanText
} from "lucide-react";

import t from "@/i18";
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
        <span>
          {t("ocr:recognitionResult")}
        </span>

        {retry && (
          <button
            type="button"
            disabled={busy}
            className="btn"
            onClick={retry}>
            <RefreshCw />
            {t("ocr:recognizeAgain")}
          </button>
        )}
      </ImagePanelRow>

      <div
        className={styles.result}
        aria-busy={busy}>
        {retry && !busy ? (
          <textarea
            aria-label={t("ocr:recognitionResult")}
            placeholder={t("ocr:editTheRecognizedTextHere")}
            value={text}
            spellCheck={false}
            onChange={event => {
              onChange(event.target.value);
            }} />
        ) : (
          <ResultHint
            busy={busy}
            message={t((busy) ? "ocr:recognizingTextInTheImage" : "ocr:recognitionStartsAfterImportingAnImageResultsCan")} />
        )}
      </div>

      <ImagePanelRow>
        <small role="status">
          <ScanText
            size={16}
            aria-hidden />

          {t((busy) ? "ocr:recognizingLocally" : "ocr:localOCR")}
        </small>

        <small>
          {t("ocr:characters", {
            value1: String(text.length)
          })}
        </small>
      </ImagePanelRow>
    </ImagePanel>
  );
}
