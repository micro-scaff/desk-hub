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
 * @param fn 已知的 Fn 按下状态，或按需读取该状态的函数。
 * @returns 规范化的快捷键，不支持的组合返回 undefined。
 */
export default function keyCombination(event: TKey, mac: boolean, fn: boolean | (() => boolean)): string | undefined {
  const code = event.code && event.code !== "Unidentified" ? event.code : event.key.replace(/^[a-z]$/u, letter => {
    return letter.toUpperCase();
  });

  const key = names[code] ?? code.replace(/^(?:Key|Digit)([A-Z0-9])$/, "$1").replace(/^Numpad(\d)$/, "num$1");

  // Mac 上 Fn 可用于切换到功能键行，此时只录制 F 键本身和其他修饰键。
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
