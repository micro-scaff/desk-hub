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
    input, text, error, busy, copied, selectImage, editText, setError, copy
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
      title="图片转文字"
      status={<span>简体中文 · 英文</span>}
      error={error}
      action={(
        <button
          className="btn primary"
          disabled={!text.trim() || busy}
          onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {copied ? "已复制" : "复制文字"}
        </button>
      )}>
      <ImportArea
        active={active}
        onInput={showImage}
        onError={setError}
        hint="支持 PNG、JPG、WebP">
        {input && (
          <ImagePreview
            source={input.blob}
            alt={input.name}
            zoom={zoom}
            onToggleZoom={() => {
              setZoom(!zoom);
            }} />
        )}
      </ImportArea>

      <RecognitionResult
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
