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
    "蓝底",
    defaultColor
  ],
  [
    "白底",
    "#FFFFFF"
  ],
  [
    "红底",
    "#D7292E"
  ]
] as const;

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

export default function PortraitControls({
  settings, update, photo, zoom, disabled, onToggleZoom
}: IProps): ReactElement {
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

                  {name}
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
