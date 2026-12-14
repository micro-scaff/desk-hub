import {
  useRef,
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Download
} from "lucide-react";

import {
  ImagePreview,
  ImageWorkspace,
  ImportArea
} from "@/shared/components";
import {
  describeError
} from "@/shared/utils/image";
import type {
  IImageInput
} from "@/shared/utils/image";

import {
  composite
} from "./utils";
import {
  defaultColor,
  PortraitControls
} from "./components";
import {
  usePortrait
} from "./hooks/usePortrait";
import styles from "./id-photo.module.css";

export default function Portrait({
  active
}: { active: boolean }): ReactElement {
  const {
    photo, preview, busy, error, importPhoto, setError
  } = usePortrait();

  const [
    color,
    setColor
  ] = useState(defaultColor);

  const [
    format,
    setFormat
  ] = useState<"jpg" | "png">("jpg");

  const [
    saving,
    setSaving
  ] = useState(false);

  const [
    zoom,
    setZoom
  ] = useState(false);

  const [
    saved,
    setSaved
  ] = useState(false);

  // 图片、底色或格式变化后，旧导出任务的结果不再对应当前预览，不能显示为已保存。
  const revisionRef = useRef(0);

  function resetExport(): void {
    revisionRef.current++;
    setSaved(false);
  }

  function selectPhoto(next: IImageInput): void {
    resetExport();
    setZoom(false);
    importPhoto(next);
  }

  async function save(): Promise<void> {
    if (!photo || saving) {
      return;
    }

    const revision = revisionRef.current;

    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const bytes = await composite(photo, color, format);

      if (revision !== revisionRef.current) {
        return;
      }

      const ok = await window.deskHub.saveImage(bytes, format);

      if (revision === revisionRef.current) {
        setSaved(ok);
      }
    } catch (error) {
      if (revision === revisionRef.current) {
        setError(describeError(error));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <ImageWorkspace
      title="证件照换底"
      sidebar
      status={saved && <span role="status">图片已保存</span>}
      error={error}
      action={(
        <button
          className="btn primary"
          disabled={!photo || saving}
          onClick={save}>
          <Download />
          {saving ? "正在保存…" : "导出照片"}
        </button>
      )}>
      <ImportArea
        active={active}
        onInput={selectPhoto}
        onError={setError}
        hint="选择光线均匀、轮廓清晰的单人正面照">
        {busy ? (
          <div
            className={styles.loading}
            role="status">
            正在本地提取人像…
          </div>
        ) :
          preview && (
            <ImagePreview
              source={preview}
              alt="换底效果"
              zoom={zoom}
              background={color} />
          )}
      </ImportArea>

      <PortraitControls
        color={color}
        format={format}
        photo={photo}
        zoom={zoom}
        onColorChange={hex => {
          if (hex === color) {
            return;
          }

          setColor(hex);
          resetExport();
        }}
        onFormatChange={ext => {
          if (ext === format) {
            return;
          }

          setFormat(ext);
          resetExport();
        }}
        onToggleZoom={() => {
          setZoom(!zoom);
        }} />
    </ImageWorkspace>
  );
}
