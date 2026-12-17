import shortcutLabel from "@/shared/utils/shortcutLabel";

import {
  normalizeShortcut
} from "../../schema";
import shortcutKeys from "../../schema/shortcutKeys";

interface IProps {
  current: string;
  hasFn: boolean;
}

/** 使用 Fn 时仅列出支持的物理按键。保留原先的主键，避免自动替换它。 */
export default function ShortcutOptions({
  current, hasFn
}: IProps): React.JSX.Element {
  const {
    mac
  } = window.deskHub;

  return (
    <>
      {Object.entries(shortcutKeys).map(([
        group,
        items
      ]) => {
        const keys = items.filter(item => {
          return !hasFn || item === current || normalizeShortcut(`Fn+${item}`, mac);
        });

        if (keys.length === 0) {
          return null;
        }

        return (
          <optgroup
            key={group}
            label={group}>
            {keys.map(item => {
              return (
                <option
                  key={item}
                  value={item}
                  disabled={hasFn && !normalizeShortcut(`Fn+${item}`, mac)}>
                  {shortcutLabel(item, mac)}
                </option>
              );
            })}
          </optgroup>
        );
      })}
    </>
  );
}
