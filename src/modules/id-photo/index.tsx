import {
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
  ImageWorkspace,
  ImportArea
} from "@/shared/components";

import {
  defaultColor,
  PortraitControls
} from "./components";
import {
  usePortrait
} from "./hooks";
import styles from "./id-photo.module.css";

export default function Portrait({
  active
}: { active: boolean }): ReactElement {
  const {
    canvas, busy, error, turns, rotate, hasInput, importPhoto, setError, settings, update, output
  } = usePortrait(defaultColor);

  const [
    zoom,
    setZoom
  ] = useState(false);

  const format = t(settings.format === "pdf" ? "common:exportPdf" : "common:exportPhoto");

  const resolution = canvas ? `${canvas.width} × ${canvas.height} px` : "";

  return (
    <ImageWorkspace
      title={t("id-photo:idPhotoMaker")}
      sidebar
      status={(
        <span role="status">
          {output.saved ? t("id-photo:saved") : resolution}
        </span>
      )}
      error={error}
      action={(
        <button
          className="btn primary"
          disabled={!canvas || output.saving}
          onClick={output.save}>
          <Download />
          {output.saving ? t("id-photo:saving") : format}
        </button>
      )}>
      <ImportArea
        active={active && !output.saving}
        onInput={next => {
          setZoom(false);
          importPhoto(next);
        }}
        onError={setError}
        hint={t("id-photo:selectAWellLitFrontFacingPortraitOf")}>
        {hasInput && (
          <>
            <ImageRotation
              turns={turns}
              disabled={output.saving}
              onRotate={rotate} />

            {canvas ? (
              <CanvasPreview
                canvas={canvas}
                label={t("id-photo:idPhotoPreview")}
                zoom={zoom} />
            ) : (
              <div
                className={styles.loading}
                role="status">
                {t((busy) ? "id-photo:processingLocally" : "id-photo:replaceTheImageOrAdjustSettings")}
              </div>
            )}
          </>
        )}
      </ImportArea>

      <PortraitControls
        settings={settings}
        update={update}
        photo={canvas}
        disabled={output.saving}
        zoom={zoom}
        onToggleZoom={() => {
          setZoom(!zoom);
        }} />
    </ImageWorkspace>
  );
}
