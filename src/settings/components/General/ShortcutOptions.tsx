/**
 * 按当前选择的完整修饰键组合展示可用的主键。
 */
import t from "@/i18";
import {
  Select
} from "@/shared/components";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import {
  normalizeShortcut
} from "../../schema";
import normalizeOverlayShortcut from "../../schema/normalizeOverlayShortcut";
import shortcutKeys from "../../schema/shortcutKeys";

const groups: Record<keyof typeof shortcutKeys, string> = {
  功能键: "functionKeys",
  编辑与导航: "navigationKeys",
  字母: "letters",
  数字: "digits",
  标点: "punctuation",
  数字小键盘: "numberPad",
  媒体: "mediaKeys"
};

interface IProps {
  label: string;
  local: boolean;
  current: string;
  modifiers: string[];
  disabled: boolean;
  onChange: (value: string) => void;
}

/**
 * 仅列出当前作用范围和修饰键支持的主键，保留原先的选择供用户修改。
 * @param props 主键选择配置。
 * @param props.label 主键选择器的标签。
 * @param props.local 是否仅在截图窗口内使用。
 * @param props.current 当前选中的主键。
 * @param props.modifiers 已选修饰键，按当前平台的标准顺序排列。
 * @param props.disabled 是否禁用主键选择。
 * @param props.onChange 选择新主键的回调。
 * @returns 符合当前平台和修饰键限制的主键选项。
 */
export default function ShortcutOptions({
  label, local, current, modifiers, disabled, onChange
}: IProps): React.JSX.Element {
  const {
    mac
  } = window.deskHub;

  const normalize = local ? normalizeOverlayShortcut : normalizeShortcut;

  const options = Object.entries(shortcutKeys).flatMap(([
    group,
    keys
  ]) => {
    const title = t(`guideKeys:${groups[group as keyof typeof shortcutKeys]}`);

    return keys.flatMap(value => {
      const unavailable = !normalize([
        ...modifiers,
        value
      ].join("+"), mac);

      if (unavailable && current !== value) {
        return [];
      }

      return [
        {
          group: title,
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
