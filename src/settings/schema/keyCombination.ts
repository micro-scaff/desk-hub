import normalizeShortcut from "./normalizeShortcut";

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

/** 优先使用物理键，避免输入法、Shift 和 Option 改变主键。 */
export default function keyCombination(event: TKey, mac: boolean, fn: boolean): string | undefined {
  const code = event.code && event.code !== "Unidentified" ? event.code : event.key.replace(/^[a-z]$/u, letter => {
    return letter.toUpperCase();
  });

  const key = names[code] ?? code.replace(/^(?:Key|Digit)([A-Z0-9])$/, "$1").replace(/^Numpad(\d)$/, "num$1");

  const accelerator = [
    fn && "Fn",
    event.metaKey && (mac ? "Command" : "Super"),
    event.ctrlKey && "Control",
    event.altKey && "Alt",
    event.shiftKey && "Shift",
    key
  ].filter(Boolean).join("+");

  return normalizeShortcut(accelerator, mac);
}
