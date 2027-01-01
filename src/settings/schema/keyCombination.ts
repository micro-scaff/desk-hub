/**
 * 将键盘事件转换成设置与截图浮层共用的快捷键格式。
 */
import normalizeShortcut from "./normalizeShortcut";
import shortcutKeys from "./shortcutKeys";

const names: Record<string, string> = {
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  CapsLock: "Capslock",
  NumLock: "Numlock",
  ScrollLock: "Scrolllock",
  NumpadEnter: "Enter",
  NumpadAdd: "numadd",
  NumpadSubtract: "numsub",
  NumpadDivide: "numdiv",
  NumpadMultiply: "nummult",
  NumpadDecimal: "numdec",
  AudioVolumeUp: "VolumeUp",
  AudioVolumeDown: "VolumeDown",
  AudioVolumeMute: "VolumeMute",
  MediaTrackNext: "MediaNextTrack",
  MediaTrackPrevious: "MediaPreviousTrack",
  " ": "Space"
};

type TKey = Pick<KeyboardEvent, "code" | "key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;

/**
 * 优先使用物理键，避免输入法、Shift 和 Option 改变主键。
 * @param event 本次录制的按键事件。
 * @param mac 是否采用 macOS 的修饰键名称。
 * @param fn 普通按键的 Fn 修饰状态，或按需读取该状态的函数。
 * @param readPhysicalFn 仅在录制截图快捷键时提供，用于区分 F1 和实体 Fn + F1。
 * @returns 规范化的快捷键，不支持的组合返回 undefined。
 */
export default function keyCombination(
    event: TKey,
    mac: boolean,
    fn: boolean | (() => boolean),
    readPhysicalFn?: () => boolean
): string | undefined {
  const code = event.code && event.code !== "Unidentified" ? event.code : event.key.replace(/^[a-z]$/u, letter => {
    return letter.toUpperCase();
  });

  const key = names[code] ?? code.replace(/^(?:Key|Digit)([A-Z0-9])$/, "$1").replace(/^Numpad(\d)$/, "num$1");

  // 系统切换到功能键行时也会附加 Fn 标记，只有独立的实体键状态能确认这组按键。
  if (mac && key === "F1" && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && readPhysicalFn?.()) {
    return "Fn+F1";
  }

  const functionKey = mac && shortcutKeys.功能键.includes(key);

  const includeFn = !functionKey && (typeof fn === "function" ? fn() : fn);

  const accelerator = [
    includeFn && "Fn",
    event.metaKey && (mac ? "Command" : "Super"),
    event.ctrlKey && "Control",
    event.altKey && "Alt",
    event.shiftKey && "Shift",
    key
  ].filter(Boolean).join("+");

  return normalizeShortcut(accelerator, mac);
}
