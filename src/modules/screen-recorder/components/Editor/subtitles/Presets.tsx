import t from "@/i18";

import type {
  IEdits
} from "../../../types";
import styles from "../fields.module.css";

/**
 * 一次应用字幕配色，保留用户选择的字体、字号与位置。
 * @param props 样式预设参数。
 * @param props.edits 当前素材与编辑状态。
 * @returns 三组常用配色。
 */
export default function Presets({
  edits
}: {edits: IEdits}): React.JSX.Element {
  const presets = [
    {
      label: t("recorder:editClassic"),
      color: "#ffffff",
      stroke: 3,
      opacity: 0
    },
    {
      label: t("recorder:editBlack"),
      color: "#ffffff",
      stroke: 0,
      opacity: 0.72
    },
    {
      label: t("recorder:editGold"),
      color: "#ffda3d",
      stroke: 3,
      opacity: 0
    }
  ];

  return (
    <div className={styles.row}>
      {presets.map(({
        label, ...preset
      }) => {
        return (
          <button
            className="btn"
            key={label}
            onClick={() => {
              edits.change({
                style: {
                  ...edits.draft.style,
                  ...preset,
                  outline: "#000000",
                  background: "#000000"
                }
              });
            }}>
            {label}
          </button>
        );
      })}
    </div>

  );
}
