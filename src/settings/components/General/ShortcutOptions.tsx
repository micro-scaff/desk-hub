import {
  Select
} from "@/shared/components";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import {
  normalizeShortcut
} from "../../schema";
import shortcutKeys from "../../schema/shortcutKeys";

interface IProps {
  label: string;
  current: string;
  hasFn: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}

/**
 * 使用 Fn 时仅列出支持的物理按键。保留原先的主键，避免自动替换它。
 * @param props 主键选择配置。
 * @param props.label 主键选择器的标签。
 * @param props.current 当前选中的主键。
 * @param props.hasFn 组合键是否包含 Fn。
 * @param props.disabled 是否禁用主键选择。
 * @param props.onChange 选择新主键的回调。
 * @returns 符合当前平台和修饰键限制的主键选项。
 */
export default function ShortcutOptions({
  label, current, hasFn, disabled, onChange
}: IProps): React.JSX.Element {
  const {
    mac
  } = window.deskHub;

  const options = Object.entries(shortcutKeys).flatMap(([
    group,
    keys
  ]) => {
    return keys.flatMap(value => {
      const unavailable = hasFn && !normalizeShortcut(`Fn+${value}`, mac);

      if (unavailable && current !== value) {
        return [];
      }

      return [
        {
          group,
          value,
          label: shortcutLabel(value, mac),
          disabled: unavailable
        }
      ];
    });
  });

  return (
    <Select
      label={label}
      value={current}
      disabled={disabled}
      options={options}
      onChange={onChange} />
  );
}
