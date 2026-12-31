import t from "@/i18";
import {
  ColorField
} from "@/shared/components";

import type {
  ISubtitleStyle
} from "../../types";
import type IEdits from "../IEdits";
import RangeControl from "../RangeControl";
import FontPicker from "./FontPicker";
import Presets from "./Presets";
import styles from "../fields.module.css";

/**
 * 使用系统字体名称、描边、背景和相对坐标设置字幕外观。
 * @param props 外观编辑参数。
 * @param props.edits 当前草稿与编辑历史。
 * @returns 字幕样式预设及细节控制。
 */
export default function StylePanel({
  edits
}: {edits: IEdits}): React.JSX.Element {
  const {
    style
  } = edits.draft;

  function update(patch:Partial<ISubtitleStyle>, group = ""): void {
    edits.change({
      style: {
        ...style,
        ...patch
      }
    }, group);
  }

  const colors = [
    {
      key: "color",
      label: t("recorder:editColor")
    },
    {
      key: "outline",
      label: t("recorder:editOutline")
    },
    {
      key: "background",
      label: t("recorder:editBackground")
    }
  ] as const;

  return (
    <div className={styles.group}>
      <Presets edits={edits} />

      <FontPicker
        value={style.font}
        onChange={font => {
          update({
            font
          }, "font");
        }} />

      <div className={styles.row}>
        {colors.map(({
          key, label
        }) => {
          return (
            <div
              key={key}
              className={styles.field}>
              {label}

              <ColorField
                label={label}
                value={style[key]}
                onChange={value => {
                  update({
                    [key]: value
                  });
                }} />
            </div>
          );
        })}
      </div>

      <RangeControl
        label={t("recorder:editSize")}
        min={16}
        max={144}
        value={style.size}
        update={size => {
          update({
            size
          }, "size");
        }} />

      <RangeControl
        label={t("recorder:editStroke")}
        max={8}
        value={style.stroke}
        update={stroke => {
          update({
            stroke
          }, "stroke");
        }} />

      <RangeControl
        label={t("recorder:editOpacity")}
        max={100}
        value={style.opacity * 100}
        unit="%"
        update={value => {
          update({
            opacity: value / 100
          }, "opacity");
        }} />

      <p>
        {t("recorder:editDrag")}
      </p>

      <div className={styles.row}>
        {[
          t("recorder:editTop"),
          t("recorder:editCenter"),
          t("recorder:editBottom")
        ].map((label, index) => {
          return (
            <button
              key={label}
              className="btn"
              onClick={() => {
                update({
                  x: 0.5,
                  y: 0.1 + index * 0.4
                });
              }}>
              {label}
            </button>
          );
        })}
      </div>

      <RangeControl
        label={t("recorder:editX")}
        max={100}
        value={style.x * 100}
        unit="%"
        update={value => {
          update({
            x: value / 100
          }, "position");
        }} />

      <RangeControl
        label={t("recorder:editY")}
        max={100}
        value={style.y * 100}
        unit="%"
        update={value => {
          update({
            y: value / 100
          }, "position");
        }} />
    </div>
  );
}
