import {
  useState,
  useRef
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";

import type {
  IToolPickerProps
} from "../../types";
import parsePalette from "../../utils/palette/parsePalette";
import styles from "./PaletteDialog.module.css";

/**
 * 通过文件导入或导出当前调色板。
 * @param props 调色板数据及更新操作。
 * @param props.prefs 当前色板名称与颜色列表。
 * @param props.savePrefs 保存导入色板的回调。
 * @returns 调色板文件操作区域。
 */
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
      setError(t("common:invalidFileChooseAPaletteJSONUnder16"));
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

      await window.deskHub.saveFile(bytes, `${name}.json`, "copy");
    } catch {
      setError(t("common:cannotExportPaletteTryAgain"));
    }
  }

  return (
    <>
      <div>
        <input
          aria-label={t("common:paletteName")}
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
          {t("common:import")}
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
          {t("common:export")}
        </button>
      </div>

      {preview && (
        <div className={styles.preview}>
          <strong>
            {t("common:replaceTheCurrentPaletteWith")}
            {preview.name}
            {t("common:text")}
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
            {t("common:cancel")}
          </button>

          <button
            className="btn primary"
            onClick={() => {
              savePrefs(preview);
              setPreview(undefined);
            }}>
            {t("common:confirmImport")}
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
