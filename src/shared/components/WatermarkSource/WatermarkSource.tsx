import {
  useRef
} from "react";
import type {
  JSX
} from "react";

import {
  ImagePlus,
  Type
} from "lucide-react";

import t from "@/i18";

import ColorField from "../ColorField/ColorField";
import type useWatermarkSource from "../../hooks/useWatermarkSource";
import styles from "./WatermarkSource.module.css";

export default function WatermarkSource({
  imageMode, setImageMode, text, setText, color, setColor, image, loading, error, load
}: ReturnType<typeof useWatermarkSource>): JSX.Element {
  const pickerRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <div className={styles.switcher}>
        <button
          type="button"
          aria-pressed={!imageMode}
          onClick={() => {
            return setImageMode(false);
          }}>
          <Type aria-hidden />
          {t("common:textWatermark")}
        </button>

        <button
          type="button"
          aria-pressed={imageMode}
          onClick={() => {
            return setImageMode(true);
          }}>
          <ImagePlus aria-hidden />
          {t("common:imageWatermark")}
        </button>
      </div>

      {imageMode ? (
        <div
          className={styles.picker}
          aria-busy={loading}>
          <input
            ref={pickerRef}
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp"
            onChange={event => {
              const file = event.target.files?.[0];

              event.target.value = "";

              if (file) {
                void load(file);
              }
            }} />

          <button
            className="btn"
            type="button"
            disabled={loading}
            onClick={() => {
              return pickerRef.current?.click();
            }}>
            {loading ? t("common:reading") : (t((image) ? "common:replaceWatermarkImage" : "common:selectWatermarkImage"))}
          </button>

          {error && (
            <p role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className={styles.text}>
          <input
            aria-label={t("common:watermarkText")}
            placeholder={t("common:enterWatermarkText")}
            autoFocus
            type="text"
            maxLength={100}
            value={text}
            onChange={event => {
              return setText(event.target.value);
            }} />

          <ColorField
            label={t("common:watermarkColor")}
            value={color}
            onChange={setColor} />
        </div>
      )}
    </>
  );
}
