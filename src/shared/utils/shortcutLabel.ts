/**
 * 为设置、引导和截图窗口提供一致的本地化按键名称。
 */
import t from "@/i18";

const names: Record<string, string> = {
  Command: "⌘",
  Control: "Ctrl",
  Super: "Win",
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
  numadd: "＋",
  numsub: "−",
  nummult: "×",
  numdiv: "÷",
  numdec: "."
};

/**
 * 录制区、选键菜单和截图页共用键名。
 * @param key 规范化后的单个主键或修饰键。
 * @param mac 是否采用 macOS 的按键标记。
 * @returns 面向用户展示的快捷键文本。
 */
export default function shortcutLabel(key: string, mac: boolean): string {
  if (mac && key === "Alt") {
    return "⌥";
  }

  if ((/^(?:Space|Volume\w+|Media\w+)$/u).test(key)) {
    return t(`guideKeys:${key}`);
  }

  if (key.startsWith("num")) {
    return t("guideKeys:keypad", {
      key: names[key] ?? key.slice(3)
    });
  }

  return names[key] ?? key;
}
