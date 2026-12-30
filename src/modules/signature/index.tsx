import {
  useCallback,
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Download
} from "lucide-react";

import ImageRotation from "@/shared/components/ImageRotation/ImageRotation";
import t from "@/i18";
import {
  CanvasPreview,
  ImagePreview,
  ImagePanel,
  ImageOptions,
  ImageWorkspace,
  ImportArea
} from "@/shared/components";
import useImageResult from "@/shared/hooks/useImageResult";
import useImageExport from "@/shared/hooks/useImageExport";
import nextTurns from "@/shared/utils/image/nextTurns";
import {
  canvasBytes
} from "@/shared/utils/image";
import type IImageInput from "@/shared/utils/image/IImageInput";

import filterDocument from "./utils/filterDocument";
import SignatureOptions from "./components/SignatureOptions/SignatureOptions";
import styles from "./signature.module.css";
import defaults from "./defaults";

/**
 * 从照片中分离签名，支持对照原图、调整笔迹并导出透明 PNG。
 * @param props 签名提取页面的状态。
 * @param props.active 页面当前是否可以接收原图。
 * @returns 带原图对照和提取参数的签名工作区。
 */
export default function Signature({
  active
}: { active: boolean }): ReactElement {
  const title = t("signature:signatureExtraction");

  const [
    options,
    setOptions
  ] = useState(defaults);

  const [
    source,
    setSource
  ] = useState<IImageInput>();

  const [
    error,
    setError
  ] = useState("");

  const [
    original,
    setOriginal
  ] = useState(false);

  const render = useCallback(
      async (signal: AbortSignal) => {
        if (!source) {
          throw new Error("请先添加图片。");
        }

        return filterDocument(source.blob, options, signal, source.turns);
      },
      [
        source,
        options
      ]
  );

  const result = useImageResult(source ? render : undefined);

  const {
    canvas, busy
  } = result;

  const write = useCallback(async () => {
    if (!canvas) {
      return false;
    }

    return window.deskHub.saveFile(await canvasBytes(canvas), `${title}.png`);
  }, [
    canvas,
    title
  ]);

  const output = useImageExport(write);

  return (
    <ImageWorkspace
      title={title}
      sidebar
      error={error || result.error || output.error}
      status={output.saved && (
        <span role="status">
          {t("signature:saved")}
        </span>
      )}
      action={(
        <button
          className="btn primary"
          disabled={!canvas || output.saving}
          onClick={output.save}>
          <Download />
          {t((output.saving) ? "signature:exporting" : "signature:exportPNG")}
        </button>
      )}>
      <ImportArea
        active={active && !output.saving}
        onError={setError}
        hint={t("signature:chooseACloseUpPhotoOfASignature")}
        onInput={input => {
          setSource(input);
          setOriginal(false);
          setError("");
        }}>
        {source && (
          <>
            <ImageRotation
              turns={source.turns}
              disabled={output.saving}
              onRotate={step => {
                setSource({
                  ...source,
                  turns: nextTurns(source.turns, step)
                });
              }} />

            {original ? (
              <ImagePreview
                turns={source.turns}
                source={source.blob}
                alt={t("signature:originalImage")}
                zoom={false} />
            ) : (canvas ? (
              <CanvasPreview
                canvas={canvas}
                label={t("signature:result")}
                transparent />
            ) : (
              <div className={styles.busy}>
                {t((busy) ? "signature:processingLocally" : "signature:cannotGeneratePreview")}
              </div>
            ))}
          </>
        )}
      </ImportArea>

      <ImagePanel title={t("signature:extractInk")}>
        <ImageOptions disabled={output.saving}>
          <SignatureOptions
            options={options}
            update={next => {
              setOptions(next);
              setOriginal(false);
            }} />

          {source && (
            <button
              className="btn"
              onClick={() => {
                setOriginal(!original);
              }}>
              {t((original) ? "signature:viewResult" : "signature:compareOriginal")}
            </button>
          )}

          <button
            className="btn"
            onClick={() => {
              setOptions(defaults);

              if (source?.turns) {
                setSource({
                  ...source,
                  turns: 0
                });
              }

              setOriginal(false);
            }}>
            {t("signature:restoreDefaults")}
          </button>
        </ImageOptions>
      </ImagePanel>
    </ImageWorkspace>
  );
}
