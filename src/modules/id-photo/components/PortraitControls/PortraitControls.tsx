import type {
  ReactElement
} from "react";

import {
  Check,
  ZoomIn,
  ZoomOut
} from "lucide-react";

import {
  ImagePanel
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

export default function PortraitControls({
  settings, update, photo, zoom, disabled, onToggleZoom
}: IProps): ReactElement {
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
                  aria-pressed={settings.color === hex}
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
                    {settings.color === hex && <Check size={18} />}
                  </span>

                  {name}
                </button>
              );
            })}

            <label>
              <input
                type="color"
                aria-label="自定义底色"
                value={settings.color}
                onChange={event => {
                  update({
                    color: event.target.value
                  });
                }} />

              <span>自选</span>
            </label>
          </div>
        )}

        <PortraitAdjust
          settings={settings}
          update={update} />

        <strong>导出格式</strong>

        <div className={styles.format}>
          {([
            "jpg",
            "png",
            "pdf"
          ] as const).map(ext => {
            return (
              <button
                key={ext}
                aria-pressed={ext === settings.format}
                onClick={() => {
                  update({
                    format: ext
                  });
                }}>
                {ext === "pdf" ? "6 寸排版" : ext.toUpperCase()}
              </button>
            );
          })}
        </div>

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
