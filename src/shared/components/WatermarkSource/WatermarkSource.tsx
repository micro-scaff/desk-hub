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

/**
 * 在文字和图片水印之间切换，并展示对应的输入控件。
 * @param props 水印素材编辑状态。
 * @param props.imageMode 是否使用图片水印。
 * @param props.setImageMode 切换素材类型的回调。
 * @param props.text 水印文字。
 * @param props.setText 更新水印文字的回调。
 * @param props.color 文字颜色。
 * @param props.setColor 更新颜色的回调。
 * @param props.image 当前图片素材。
 * @param props.loading 是否正在加载图片。
 * @param props.error 素材读取错误提示。
 * @param props.load 载入水印图片的回调。
 * @returns 水印素材选择与编辑区。
 */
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
