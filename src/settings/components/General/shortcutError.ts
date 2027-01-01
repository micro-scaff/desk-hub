/**
 * 为录制、手动组合和恢复默认提供一致的快捷键校验。
 */
import t from "@/i18";

import normalizeShortcut from "../../schema/normalizeShortcut";
import normalizeOverlayShortcut from "../../schema/normalizeOverlayShortcut";
import type IProps from "./IPropsShortcut";

/**
 * 在保存前提示冲突的操作名称或当前按键限制。
 * @param props 对应操作的快捷键、作用范围及已占用组合。
 * @param mac 是否按 macOS 的按键规则校验。
 * @param value 候选按键。
 * @returns 错误提示，通过时为空字符串。
 */
export default function shortcutError(props: Pick<IProps, "local" | "shortcut" | "taken">, mac: boolean, value: string): string {
  const key = props.local ? normalizeOverlayShortcut(value, mac) : normalizeShortcut(value, mac);

  if (!key) {
    return t(props.local ? "common:unsupportedRefresh" : "common:fnKeys");
  }

  const conflict = props.taken.get(key);

  return conflict && key !== props.shortcut ? t("common:bindingTaken", {
    label: conflict
  }) : "";
}
