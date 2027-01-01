/**
 * 解析取点方向，允许长按连续移动。
 */
import type selectionDefaults from "@/settings/schema/selectionDefaults";

import matchesSelectionKey from "../../matchesSelectionKey";
import cursorDirections from "./cursorDirections";

/**
 * 根据完整的物理按键组合查找方向，不为原方向键保留隐式绑定。
 * @param event 浮层收到的按键事件。
 * @param keys 当前浮层的按键设置。
 * @param mac 是否按 macOS 规则识别修饰键。
 * @returns 当前移动方向，未命中或处于文字输入状态时为空。
 */
export default function resolveCursorDirection(
    event: KeyboardEvent,
    keys: typeof selectionDefaults,
    mac: boolean
): typeof cursorDirections[number] | undefined {
  return cursorDirections.find(direction => {
    return matchesSelectionKey(event, keys[direction], mac, true);
  });
}
