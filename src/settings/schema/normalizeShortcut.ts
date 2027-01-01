/**
 * 按平台校验快捷键并统一修饰键顺序。
 */
import shortcutKeys from "./shortcutKeys";
import shortcutModifiers from "./shortcutModifiers";

const keys = new Set(Object.values(shortcutKeys).flat());

// 可用 Fn 搭配其他修饰键的普通按键，数字行和功能键分别处理。
const fnKeys = new Set([
  ...shortcutKeys.字母,
  ...shortcutKeys.数字,
  ...shortcutKeys.标点
]);

/**
 * 允许单个主键，修饰键可选。按平台规范化顺序，拒绝重复、未知或缺失的键。
 * @param input 待解析的快捷键值。
 * @param mac 是否使用 macOS 的按键规则。
 * @returns 规范化的按键组合，校验失败时返回 undefined。
 */
export default function normalizeShortcut(input: unknown, mac: boolean): string | undefined {
  if (typeof input !== "string" || input.length > 64) {
    return;
  }

  // 原生模块仅对这一组功能键检查实体 Fn，不接受额外修饰键。
  if (mac && input === "Fn+F1") {
    return input;
  }

  const parts = input.split("+");

  const key = parts.pop();

  if (!key || !keys.has(key) || (parts.includes("Fn") && !fnKeys.has(key))) {
    return;
  }

  const modifiers = shortcutModifiers(mac).filter(name => {
    return parts.includes(name);
  });

  if (modifiers.length !== parts.length) {
    return;
  }

  return [
    ...modifiers,
    key
  ].join("+");
}
