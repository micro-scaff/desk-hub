import type {
  ReactElement
} from "react";

import {
  Check,
  ZoomIn,
  ZoomOut
} from "lucide-react";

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
    label: "6 寸排版"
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
    <ImagePanel title="照片设置">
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

          <span>自动抠图换底</span>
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
                label="自定义底色"
                disabled={disabled}
                value={settings.color}
                onChange={color => {
                  update({
                    color
                  });
                }} />

              <span>自选</span>
            </label>
          </div>
        )}

        <PortraitAdjust
          settings={settings}
          update={update} />

        <Segments
          label="导出格式"
          value={settings.format}
          options={formats}
          disabled={disabled}
          onChange={format => {
            update({
              format
            });
          }} />

        {settings.format === "pdf" && <p className={styles.note}>导出 6 × 4 英寸相纸 PDF，请按实际大小打印。</p>}

        {photo && (
          <button
            className="btn"
            onClick={onToggleZoom}>
            {zoom ? <ZoomOut /> : <ZoomIn />}
            {zoom ? "适应窗口" : "查看原始大小"}
          </button>
        )}
      </fieldset>
    </ImagePanel>
  );
}
