import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Check,
  Copy,
  RefreshCw,
  ScanText
} from "lucide-react";

import {
  ImportArea
} from "@/shared/image/ImportArea";
import {
  canvasBytes,
  decodeImage,
  describeError
} from "@/shared/image/input";
import type {
  IImageInput
} from "@/shared/image/input";
import css from "@/shared/image/Image.module.css";

import styles from "./Ocr.module.css";

interface IOcrProps {
  incoming?: IImageInput;
  active: boolean;
}

export default function Ocr({
  incoming, active
}: IOcrProps): ReactElement {
  const [
    input,
    setInput
  ] = useState(incoming);

  const [
    text,
    setText
  ] = useState("");

  const [
    error,
    setError
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(Boolean(incoming));

  const [
    copied,
    setCopied
  ] = useState(false);

  const [
    zoom,
    setZoom
  ] = useState(false);

  const copyTimeoutRef = useRef<number>(undefined);

  const previewRef = useRef<HTMLImageElement>(null);

  function selectImage(next: IImageInput): void {
    setInput(next);
    setZoom(false);
    setBusy(true);
    setError("");
    setText("");
    setCopied(false);
  }

  useEffect(() => {
    return () => {
      return window.clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!input) {
      return;
    }

    let current = true;

    const url = URL.createObjectURL(input.blob);

    if (previewRef.current) {
      previewRef.current.src = url;
    }

    async function recognize(blob: Blob): Promise<void> {
      try {
        const image = await decodeImage(blob);

        const bytes = await canvasBytes(image);

        if (!current) {
          return;
        }

        const result = await window.deskHub.recognize(bytes);

        if (current) {
          setText(result);

          if (!result.trim()) {
            setError("没有检测到文字，请尝试更清晰的图片。");
          }
        }
      } catch (error) {
        if (current) {
          setError(describeError(error));
        }
      } finally {
        if (current) {
          setBusy(false);
        }
      }
    }

    void recognize(input.blob);

    return () => {
      current = false;
      URL.revokeObjectURL(url);
    };
  }, [
    input
  ]);

  async function copy(): Promise<void> {
    try {
      await window.deskHub.copyText(text);
      setCopied(true);
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = window.setTimeout(() => {
        return setCopied(false);
      }, 1800);
    } catch (error) {
      setError(describeError(error));
    }
  }

  return (
    <div className={css.page}>
      <header className={css.header}>
        <h1>图片转文字</h1>
        <span>简体中文 · 英文</span>

        <button
          className="btn primary"
          disabled={!text.trim() || busy}
          onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {copied ? "已复制" : "复制文字"}
        </button>
      </header>

      <div className={css.columns}>
        <ImportArea
          active={active}
          onInput={selectImage}
          onError={setError}
          hint="支持 PNG、JPG、WebP">
          {input && (
            <button
              type="button"
              className={css.preview}
              data-zoom={zoom}
              onClick={() => {
                return setZoom(!zoom);
              }}
              title={zoom ? "适应窗口" : "查看原图"}
              style={{
                cursor: zoom ? "zoom-out" : "zoom-in"
              }}>
              <img
                ref={previewRef}
                alt={input.name} />
            </button>
          )}
        </ImportArea>

        <div className={css.panel}>
          <div className={css.row}>
            <span>识别结果</span>

            {input && (
              <button
                type="button"
                disabled={busy}
                className="btn"
                onClick={() => {
                  return selectImage({
                    ...input
                  });
                }}>
                <RefreshCw />
                重新识别
              </button>
            )}
          </div>

          <textarea
            className={styles.result}
            aria-label="识别结果"
            placeholder={busy ? "正在识别…" : "识别的文字会显示在这里"}
            value={text}
            disabled={busy || !input}
            spellCheck={false}
            onChange={event => {
              setText(event.target.value);
              setCopied(false);
            }} />

          <div className={css.row}>
            <small>
              <ScanText size={16} />
              {busy ? "正在本地识别…" : "本地识别"}
            </small>

            <small>
              {`${text.length} 字`}
            </small>
          </div>
        </div>
      </div>

      {error && (
        <p
          className={css.error}
          role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
