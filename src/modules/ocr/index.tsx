import {
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Check,
  Copy
} from "lucide-react";

import ImageRotation from "@/shared/components/ImageRotation/ImageRotation";
import t from "@/i18";
import {
  ImagePreview,
  ImageWorkspace,
  ImportArea
} from "@/shared/components";
import type {
  IImageInput
} from "@/shared/utils/image";

import {
  useRecognition
} from "./hooks/useRecognition";
import {
  RecognitionResult
} from "./components";

interface IOcrProps {
  incoming?: IImageInput;
  active: boolean;
}

export default function Ocr({
  incoming, active
}: IOcrProps): ReactElement {
  const {
    input, edited, rotate, text, error, busy, copied, selectImage, editText, setError, copy
  } = useRecognition(incoming);

  const [
    zoom,
    setZoom
  ] = useState(false);

  // 新图片与手动重试都先恢复适应窗口的预览比例。
  function showImage(next: IImageInput): void {
    setZoom(false);
    selectImage(next);
  }

  return (
    <ImageWorkspace
      title={t("ocr:imageToText")}
      status={(
        <span>
          {t("ocr:simplifiedChineseEnglish")}
        </span>
      )}
      error={error}
      action={(
        <button
          className="btn primary"
          disabled={!text.trim() || busy}
          onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {t((copied) ? "ocr:copied" : "ocr:copyText")}
        </button>
      )}>
      <ImportArea
        active={active}
        onInput={showImage}
        onError={setError}
        hint={t("ocr:supportsPNGJPGAndWebP")}>
        {input && (
          <>
            <ImageRotation
              turns={input.turns}
              onRotate={step => {
                setZoom(false);
                rotate(step);
              }} />

            <ImagePreview
              turns={input.turns}
              source={input.blob}
              alt={input.name}
              zoom={zoom}
              onToggleZoom={() => {
                setZoom(!zoom);
              }} />
          </>
        )}
      </ImportArea>

      <RecognitionResult
        edited={edited}
        text={text}
        busy={busy}
        onChange={editText}
        retry={input ? () => {
          showImage({
            ...input
          });
        } : undefined} />
    </ImageWorkspace>
  );
}
