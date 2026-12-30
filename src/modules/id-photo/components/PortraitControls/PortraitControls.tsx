import type {
  ReactElement
} from "react";

import {
  Check,
  ZoomIn,
  ZoomOut
} from "lucide-react";

import t from "@/i18";
import {
  ColorField,
  ImagePanel,
  Segments
} from "@/shared/components";

import type {
  IControls
} from "../../types";
import PortraitSize from "../PortraitSize/PortraitSize";
import PortraitAdjust from "../PortraitAdjust/PortraitAdjust";
import defaultColor from "./defaultColor";
import styles from "./PortraitControls.module.css";

interface IProps extends IControls {
  photo?: HTMLCanvasElement;
  zoom: boolean;
  disabled: boolean;
  onToggleZoom: () => void;
}

const colors = [
  [
    "id-photo:blueBackground",
    defaultColor
  ],
  [
    "id-photo:whiteBackground",
    "#FFFFFF"
  ],
  [
    "id-photo:redBackground",
    "#D7292E"
  ]
] as const;

/**
 * 调整证件照的背景、构图和导出格式。
 * @param props 面板状态和操作。
 * @param props.settings 当前照片设置。
 * @param props.update 更新指定设置项。
 * @param props.photo 可供预览的照片。
 * @param props.zoom 是否按原始尺寸预览。
 * @param props.disabled 是否禁用设置。
 * @param props.onToggleZoom 切换缩放模式。
 * @returns 照片设置面板。
 */
export default function PortraitControls({
  settings, update, photo, zoom, disabled, onToggleZoom
}: IProps): ReactElement {
  const formats = [
    {
      value: "jpg",
      label: "JPG"
    },
    {
      value: "png",
      label: "PNG"
    },
    {
      value: "pdf",
      label: t("id-photo:6InchLayout")
    }
  ] as const;

  const selected = settings.color.toUpperCase();

  const custom = colors.every(color => {
    return color[1] !== selected;
  });

  return (
    <ImagePanel title={t("id-photo:photoSettings")}>
      <fieldset
        className={styles.controls}
        disabled={disabled}>
        <PortraitSize
          settings={settings}
          update={update} />

        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={settings.cutout}
            onChange={event => {
              update({
                cutout: event.target.checked
              });
            }} />

          <span>
            {t("id-photo:automaticallyRemoveAndReplaceBackground")}
          </span>
        </label>

        {settings.cutout && (
          <div className={styles.colors}>
            {colors.map(([
              name,
              hex
            ]) => {
              return (
                <button
                  key={name}
                  aria-pressed={selected === hex}
                  onClick={() => {
                    update({
                      color: hex
                    });
                  }}>
                  <span
                    style={{
                      background: hex,
                      color: hex === "#FFFFFF" ? "#222" : "#fff"
                    }}>
                    {selected === hex && <Check size={18} />}
                  </span>

                  {t(name)}
                </button>
              );
            })}

            <label data-custom={custom}>
              <ColorField
                label={t("id-photo:customBackgroundColor")}
                disabled={disabled}
                value={settings.color}
                onChange={color => {
                  update({
                    color
                  });
                }} />

              <span>
                {t("id-photo:custom")}
              </span>
            </label>
          </div>
        )}

        <PortraitAdjust
          settings={settings}
          update={update} />

        <Segments
          label={t("id-photo:exportFormat")}
          value={settings.format}
          options={formats}
          disabled={disabled}
          onChange={format => {
            update({
              format
            });
          }} />

        {settings.format === "pdf" && (
          <p className={styles.note}>
            {t("id-photo:exportA64InchPhotoPaperPDF")}
          </p>
        )}

        {photo && (
          <button
            className="btn"
            onClick={onToggleZoom}>
            {zoom ? <ZoomOut /> : <ZoomIn />}
            {t((zoom) ? "id-photo:fitWindow" : "id-photo:viewOriginalSize")}
          </button>
        )}
      </fieldset>
    </ImagePanel>
  );
}
