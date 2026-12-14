import {
  useEffect,
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Check,
  Download,
  ZoomIn,
  ZoomOut
} from "lucide-react";

import {
  ImportArea
} from "@/shared/image/ImportArea";
import {
  canvasBytes,
  describeError
} from "@/shared/image/input";
import type {
  IImageInput
} from "@/shared/image/input";
import css from "@/shared/image/Image.module.css";

import {
  composite,
  separatePortrait
} from "./matte";
import styles from "./Portrait.module.css";

const colors = [
  {
    name: "蓝底",
    hex: "#438EDB"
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

export default function Portrait({
  active
}: { active: boolean }): ReactElement {
  const [
    input,
    setInput
  ] = useState<IImageInput>();

  const [
    photo,
    setPhoto
  ] = useState<HTMLCanvasElement>();

  const [
    preview,
    setPreview
  ] = useState("");

  const [
    color,
    setColor
  ] = useState(colors[0].hex);

  const [
    format,
    setFormat
  ] = useState<"jpg" | "png">("jpg");

  const [
    error,
    setError
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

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

  function importPhoto(next: IImageInput): void {
    setInput(next);
    setBusy(true);
    setPhoto(undefined);
    setPreview("");
    setSaved(false);
    setZoom(false);
    setError("");
  }

  useEffect(() => {
    if (!input) {
      return;
    }

    let current = true;

    let url: string | undefined;

    async function prepare(blob: Blob): Promise<void> {
      try {
        const portrait = await separatePortrait(blob);

        if (!current) {
          return;
        }

        const png = await canvasBytes(portrait);

        if (!current) {
          return;
        }

        url = URL.createObjectURL(new Blob([
          new Uint8Array(png)
        ], {
          type: "image/png"
        }));
        setPreview(url);
        setPhoto(portrait);
      } catch (error) {
        if (current) {
          setError(describeError(error));
        }
      } finally {
        if (current) {
          setBusy(false);
        }
      }
    }

    void prepare(input.blob);

    return () => {
      current = false;

      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [
    input
  ]);

  async function save(): Promise<void> {
    if (!photo) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      const bytes = await composite(photo, color, format);

      setSaved(await window.deskHub.saveImage(bytes, format));
    } catch (error) {
      setError(describeError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={css.page}>
      <header className={css.header}>
        <h1>证件照换底</h1>
        {saved && <span role="status">图片已保存</span>}

        <button
          className="btn primary"
          disabled={!photo || saving}
          onClick={save}>
          <Download />
          {saving ? "正在保存…" : "导出照片"}
        </button>
      </header>

      <div className={`${css.columns} ${styles.columns}`}>
        <ImportArea
          active={active}
          onInput={importPhoto}
          onError={setError}
          hint="选择光线均匀、轮廓清晰的单人正面照">
          {busy ? (
            <div
              className={css.preview}
              role="status">
              正在本地提取人像…
            </div>
          ) :
            preview && (
              <div
                className={css.preview}
                data-zoom={zoom}>
                <img
                  src={preview}
                  alt="换底效果"
                  style={{
                    background: color
                  }} />
              </div>
            )}
        </ImportArea>

        <div className={css.panel}>
          <div className={css.row}>背景颜色</div>

          <div className={styles.colors}>
            {colors.map(({
              name, hex
            }) => {
              return (
                <button
                  key={name}
                  aria-pressed={color === hex}
                  onClick={() => {
                    setColor(hex);
                    setSaved(false);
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

          <div className={css.row}>导出格式</div>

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
                    setFormat(ext);
                    setSaved(false);
                  }}>
                  {ext.toUpperCase()}
                </button>
              );
            })}
          </div>

          <p className={css.note}>
            {photo ? `原始尺寸 · ${photo.width} × ${photo.height} px` : "按照片原始尺寸导出"}
          </p>

          {photo && (
            <button
              className="btn"
              onClick={() => {
                return setZoom(!zoom);
              }}>
              {zoom ? <ZoomOut /> : <ZoomIn />}
              {zoom ? "适应窗口" : "查看原始大小"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className={css.error}>
          {error}
        </p>
      )}
    </div>
  );
}
