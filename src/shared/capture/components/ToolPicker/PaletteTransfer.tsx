import {
  useState,
  useRef
} from "react";
import type {
  JSX
} from "react";

import type {
  IToolPickerProps
} from "../../types";
import parsePalette from "../../utils/palette/parsePalette";
import styles from "./PaletteDialog.module.css";

export default function PaletteTransfer({
  prefs, savePrefs
}: IToolPickerProps): JSX.Element {
  const {
    name, colors
  } = prefs;

  const inputRef = useRef<HTMLInputElement>(null);

  const [
    preview,
    setPreview
  ] = useState<ReturnType<typeof parsePalette>>();

  const [
    error,
    setError
  ] = useState("");

  async function load(file: File): Promise<void> {
    setError("");
    setPreview(undefined);

    try {
      if (file.size > 16_384) {
        throw new Error("调色板文件过大");
      }

      const data: unknown = JSON.parse(await file.text());

      setPreview(parsePalette(data));
    } catch {
      setError("无效文件。请选择 16 KB 以内、含名称和 1 至 24 个 HEX 色值的调色板 JSON。");
    }
  }

  async function share(): Promise<void> {
    try {
      const bytes = new TextEncoder().encode(JSON.stringify(
          {
            name,
            colors
          },
          null,
          2
      ));

      await window.deskHub.saveFile(bytes, `${name}.json`);
    } catch {
      setError("无法导出调色板，请重试。");
    }
  }

  return (
    <>
      <div>
        <input
          aria-label="调色板名称"
          type="text"
          key={name}
          defaultValue={name}
          maxLength={32}
          onBlur={e => {
            const value = e.target.value.trim();

            if (value) {
              savePrefs({
                name: value
              });
            } else {
              e.target.value = name;
            }
          }} />

        <button
          className="btn"
          onClick={() => {
            return inputRef.current?.click();
          }}>
          导入
        </button>

        <input
          hidden
          type="file"
          ref={inputRef}
          accept=".json"
          onChange={e => {
            const file = e.target.files?.item(0);

            if (file) {
              void load(file);
            }

            e.target.value = "";
          }} />

        <button
          className="btn"
          onClick={() => {
            return void share();
          }}>
          导出
        </button>
      </div>

      {preview && (
        <div className={styles.preview}>
          <strong>
            用「
            {preview.name}
            」替换当前调色板？
          </strong>

          <div>
            {preview.colors.map(color => {
              return (
                <span
                  key={color}
                  style={{
                    background: color
                  }} />
              );
            })}
          </div>

          <button
            className="btn"
            onClick={() => {
              return setPreview(undefined);
            }}>
            取消
          </button>

          <button
            className="btn primary"
            onClick={() => {
              savePrefs(preview);
              setPreview(undefined);
            }}>
            确认导入
          </button>
        </div>
      )}

      {error && (
        <p role="alert">
          {error}
        </p>
      )}
    </>
  );
}
