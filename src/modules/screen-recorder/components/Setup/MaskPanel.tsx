/**
 * 编辑独立遮挡的样式、位置和大小，重叠区域也可从列表中选择。
 */
import {
  ArrowLeft,
  Plus,
  Trash2
} from "lucide-react";

import {
  Select
} from "@/shared/components";

import type {
  IMaskEditor
} from "../../types";
import message from "../../utils/message";
import MaskFields from "./MaskFields";
import MaskStyle from "./MaskStyle";
import styles from "./maskPanel.module.css";
import settings from "./setup.module.css";

/**
 * 遮挡编辑期间占用原设置侧栏，所有改动同步到取景器。
 * @param props 编辑器属性。
 * @param props.editor 与预览图共用的遮挡状态及操作。
 * @returns 当前遮挡的选项和精确定位控件。
 */
export default function MaskPanel({
  editor
}: {
  editor: IMaskEditor;
}): React.JSX.Element {
  const {
    current, selected, masks, add, select, update, remove, style, toggle
  } = editor;

  return (
    <aside
      className={settings.options}
      aria-label={message("masks")}>
      <div className={settings.head}>
        <button
          type="button"
          title={message("backSettings")}
          aria-label={message("backSettings")}
          onClick={toggle}>
          <ArrowLeft
            size={18}
            aria-hidden />
        </button>

        <h2>
          {message("masks")}
        </h2>
      </div>

      <div className={styles.panel}>
        <div className={styles.row}>
          {current && (
            <Select
              label={message("maskArea")}
              value={selected}
              options={masks.map((mask, index) => {
                const effect = {
                  solid: "maskSolid",
                  mosaic: "maskMosaic",
                  blur: "maskBlur"
                }[mask.effect ?? "solid"];

                return {
                  value: index,
                  label: `${message("maskArea")} ${index + 1} · ${message(effect)}`
                };
              })}
              onChange={value => {
                select(Number(value));
              }} />
          )}

          <button
            type="button"
            title={message("maskAdd")}
            aria-label={message("maskAdd")}
            className={styles.add}
            onClick={add}>
            <Plus
              size={16}
              aria-hidden />

            {!current && message("maskAdd")}
          </button>

          {current && (
            <button
              type="button"
              title={message("maskDelete")}
              aria-label={message("maskDelete")}
              onClick={() => {
                remove(selected);
              }}>
              <Trash2
                size={16}
                aria-hidden />
            </button>
          )}
        </div>

        <MaskStyle
          value={current ?? style}
          change={update} />

        {current && (
          <MaskFields
            mask={current}
            change={update} />
        )}

        <small className={styles.help}>
          {message(current ? "maskEditGuide" : "maskGuide")}
        </small>
      </div>
    </aside>
  );
}
