import {
  useState
} from "react";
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
  edited: boolean;
  text: string;
  busy: boolean;
  retry?: () => void;
  onChange: (text: string) => void;
}

/**
 * 显示识别文字，重试前提示用户确认是否覆盖手动编辑。
 * @param props 识别状态和编辑操作。
 * @param props.edited 文字是否经过手动修改。
 * @param props.text 当前识别结果或编辑内容。
 * @param props.busy 是否正在识别图片。
 * @param props.retry 重新识别当前图片的回调。
 * @param props.onChange 接收编辑后的完整文字。
 * @returns 识别结果编辑区及重试控件。
 */
export default function RecognitionResult({
  edited, text, busy, retry, onChange
}: IResultProps): ReactElement {
  const [
    confirming,
    setConfirming
  ] = useState(false);

  if (confirming && (!edited || busy)) {
    setConfirming(false);
  }

  return (
    <ImagePanel>
      <ImagePanelRow>
        <span>
          {t("ocr:recognitionResult")}
        </span>

        {retry && !confirming && (
          <button
            type="button"
            disabled={busy}
            className="btn"
            onClick={() => {
              if (edited) {
                setConfirming(true);
              } else {
                retry();
              }
            }}>
            <RefreshCw />
            {t("ocr:recognizeAgain")}
          </button>
        )}
      </ImagePanelRow>

      {confirming && edited && retry && !busy && (
        <div
          className={styles.confirm}
          role="group"
          aria-label={t("ocr:recognizeAgain")}>
          <span>
            {t("ocr:replaceEdited")}
          </span>

          <button
            type="button"
            className="btn"
            onClick={() => {
              setConfirming(false);
            }}>
            {t("common:cancel")}
          </button>

          <button
            type="button"
            className="btn primary"
            onClick={() => {
              setConfirming(false);
              retry();
            }}>
            {t("ocr:recognizeAgain")}
          </button>
        </div>
      )}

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
