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
import {
  canvasBytes
} from "@/shared/utils/image";
import type {
  IImageInput
} from "@/shared/utils/image";

import type {
  IFilters
} from "./types";
import filterDocument from "./utils/filterDocument";
import SignatureOptions from "./components/SignatureOptions/SignatureOptions";
import styles from "./signature.module.css";

const defaults: IFilters = {
  threshold: 185,
  ink: "",
  trim: true
};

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

        return filterDocument(source.blob, options, signal);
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

  function change(next: IFilters): void {
    setOptions(next);
    setOriginal(false);
  }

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
        {source &&
          (original ? (
            <ImagePreview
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
          )))}
      </ImportArea>

      <ImagePanel title={t("signature:extractInk")}>
        <ImageOptions disabled={output.saving}>
          <SignatureOptions
            options={options}
            update={change} />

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
              setOriginal(false);
            }}>
            {t("signature:restoreDefaults")}
          </button>
        </ImageOptions>
      </ImagePanel>
    </ImageWorkspace>
  );
}
