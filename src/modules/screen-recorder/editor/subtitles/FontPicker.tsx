import {
  useState
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import styles from "../fields.module.css";

const fonts = [
  "PingFang SC",
  "Microsoft YaHei",
  "SimSun",
  "Arial",
  "Helvetica",
  "Noto Sans CJK SC",
  "Source Han Sans SC"
];

/**
 * 从常用字体中选择或输入已安装的字体名称，进入自定义模式时保留现有字体。
 * @param props 当前字体与编辑方法。
 * @param props.value 草稿中的字体名称。
 * @param props.onChange 应用字体名称。
 * @returns 字体选择和自定义输入框。
 */
export default function FontPicker({
  value, onChange
}: {
  value: string;
  onChange: (font: string) => void;
}): React.JSX.Element {
  const [
    editing,
    setEditing
  ] = useState(!fonts.includes(value));

  const custom = editing || !fonts.includes(value);

  const label = t("recorder:editFont");

  return (
    <div className={styles.field}>
      {label}

      <Select
        label={label}
        value={custom ? "" : value}
        options={[
          ...fonts.map(font => {
            return {
              value: font,
              label: font
            };
          }),
          {
            value: "",
            label: t("recorder:custom")
          }
        ]}
        onChange={font => {
          setEditing(!font);

          if (font) {
            onChange(font);
          }
        }} />

      {custom && (
        <input
          aria-label={`${t("recorder:custom")} · ${label}`}
          maxLength={120}
          value={value}
          onChange={event => {
            setEditing(true);
            onChange(event.target.value);
          }} />
      )}
    </div>
  );
}
