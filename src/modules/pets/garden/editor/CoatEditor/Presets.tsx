/** 根据物种定义呈现可应用的外观预设与色样。 */
import type {
  JSX
} from "react";

import t from "../../../i18";
import schema from "../../../species/config";
import catalog from "../../../species/catalog";
import type ICoatEditorProps from "./ICoatEditorProps";
import ui from "../../../styles";
import styles from "./CoatEditor.module.css";

const channels = [
  "base",
  "ink",
  "chest"
] as const;

/**
 * 展示当前物种的四套配色及实际色样，选择后替换当前草稿。
 * @param props 物种和更新外观参数的回调。
 * @param props.kind 预设所属物种。
 * @param props.change 替换草稿参数。
 * @returns 含毛色、花色和局部色的预设按钮。
 */
export default function Presets({
  kind, change
}: Pick<ICoatEditorProps, "kind" | "change">): JSX.Element {
  return (
    <div className={styles.grid}>
      {catalog[kind].palette.map((_coat, index) => {
        const preset = schema.defaults(kind, index);

        const name = catalog[kind].paletteLabels?.[index];

        const label = name ? `avatarArt_${name}` : `palette_${kind}_${index}`;

        return (
          <button
            key={label}
            className={ui.button}
            type="button"
            onClick={() => {
              change(preset);
            }}>
            <span
              aria-hidden="true"
              className={styles.colors}>
              {channels.map(key => {
                return (
                  <i
                    key={key}
                    style={{
                      background: preset[key]
                    }} />
                );
              })}
            </span>

            {t(`pets:${label}`)}
          </button>
        );
      })}
    </div>
  );
}
