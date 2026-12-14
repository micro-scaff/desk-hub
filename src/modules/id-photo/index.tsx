import {
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Download
} from "lucide-react";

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
    canvas, busy, error, hasInput, importPhoto, setError, settings, update, output
  } = usePortrait(defaultColor);

  const [
    zoom,
    setZoom
  ] = useState(false);

  const format = settings.format === "pdf" ? "导出 PDF" : "导出照片";

  const resolution = canvas ? `${canvas.width} × ${canvas.height} px` : "";

  return (
    <ImageWorkspace
      title="证件照制作"
      sidebar
      status={(
        <span role="status">
          {output.saved ? "已保存" : resolution}
        </span>
      )}
      error={error}
      action={(
        <button
          className="btn primary"
          disabled={!canvas || output.saving}
          onClick={output.save}>
          <Download />
          {output.saving ? "正在保存…" : format}
        </button>
      )}>
      <ImportArea
        active={active && !output.saving}
        onInput={next => {
          setZoom(false);
          importPhoto(next);
        }}
        onError={setError}
        hint="选择光线均匀、轮廓清晰的单人正面照">
        {hasInput &&
          (canvas ? (
            <CanvasPreview
              canvas={canvas}
              label="证件照效果"
              zoom={zoom} />
          ) : (
            <div
              className={styles.loading}
              role="status">
              {busy ? "正在本地处理…" : "请更换图片或调整设置"}
            </div>
          ))}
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
