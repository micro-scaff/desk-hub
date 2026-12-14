import type {
  ReactElement
} from "react";

import {
  Check,
  ZoomIn,
  ZoomOut
} from "lucide-react";

import {
  ImagePanel,
  ImagePanelRow
} from "@/shared/components";

import styles from "./PortraitControls.module.css";

interface IPortraitControlsProps {
  color: string;
  format: "jpg" | "png";
  photo?: HTMLCanvasElement;
  zoom: boolean;
  onColorChange: (color: string) => void;
  onFormatChange: (format: "jpg" | "png") => void;
  onToggleZoom: () => void;
}

const defaultColor = "#438EDB";

const colors = [
  {
    name: "蓝底",
    hex: defaultColor
  },
  {
    name: "白底",
    hex: "#FFFFFF"
  },
  {
    name: "红底",
    hex: "#D7292E"
  }
];

export { defaultColor };

export function PortraitControls({
  color, format, photo, zoom, onColorChange, onFormatChange, onToggleZoom
}: IPortraitControlsProps): ReactElement {
  return (
    <ImagePanel>
      <ImagePanelRow>背景颜色</ImagePanelRow>

      <div className={styles.colors}>
        {colors.map(({
          name, hex
        }) => {
          return (
            <button
              key={name}
              aria-pressed={color === hex}
              onClick={() => {
                onColorChange(hex);
              }}>
              <span style={{
                background: hex,
                color: hex === "#FFFFFF" ? "#222" : "#fff"
              }}>
                {color === hex && <Check size={20} />}
              </span>

              {name}
            </button>
          );
        })}
      </div>

      <ImagePanelRow>导出格式</ImagePanelRow>

      <div className={styles.format}>
        {([
          "jpg",
          "png"
        ] as const).map(ext => {
          return (
            <button
              key={ext}
              aria-pressed={ext === format}
              onClick={() => {
                onFormatChange(ext);
              }}>
              {ext.toUpperCase()}
            </button>
          );
        })}
      </div>

      <p className={styles.note}>
        {photo ? `原始尺寸 · ${photo.width} × ${photo.height} px` : "按照片原始尺寸导出"}
      </p>

      {photo && (
        <button
          className="btn"
          onClick={onToggleZoom}>
          {zoom ? <ZoomOut /> : <ZoomIn />}
          {zoom ? "适应窗口" : "查看原始大小"}
        </button>
      )}
    </ImagePanel>
  );
}
