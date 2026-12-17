const names: Record<string, string> = {
  Command: "⌘",
  Control: "Ctrl",
  Super: "Win",
  Space: "空格",
  Escape: "Esc",
  Capslock: "Caps Lock",
  Numlock: "Num Lock",
  Scrolllock: "Scroll Lock",
  Up: "↑",
  Down: "↓",
  Left: "←",
  Right: "→",
  PageUp: "Page Up",
  PageDown: "Page Down",
  PrintScreen: "Print Screen",
  numadd: "小键盘 ＋",
  numsub: "小键盘 −",
  nummult: "小键盘 ×",
  numdiv: "小键盘 ÷",
  numdec: "小键盘 .",
  VolumeUp: "提高音量",
  VolumeDown: "降低音量",
  VolumeMute: "静音",
  MediaNextTrack: "下一首",
  MediaPreviousTrack: "上一首",
  MediaStop: "停止",
  MediaPlayPause: "播放/暂停"
};

/** 录制区、选键菜单和截图页共用键名。 */
export default function shortcutLabel(key: string, mac: boolean): string {
  if (mac && key === "Alt") {
    return "⌥";
  }

  return names[key] ?? key.replace(/^num(\d)$/, "小键盘 $1");
}
