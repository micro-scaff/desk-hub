/** 统一修饰键顺序，避免顺序不同的同一个快捷键被重复注册。 */
export default function normalizeShortcut(input: unknown, mac: boolean): string | undefined {
  if (typeof input !== "string") {
    return;
  }

  const parts = input.split("+");

  const key = parts.pop();

  if (!key || !(/^(?:[A-Z0-9]|F(?:[1-9]|1[0-2]))$/).test(key)) {
    return;
  }

  const modifiers = [
    "Command",
    "Control",
    "Alt",
    "Shift"
  ].filter(name => {
    return (mac || name !== "Command") && parts.includes(name);
  });

  // 过滤后的数量应与输入一致，以排除重复键、未知键和非 Mac 平台的 Command 键。
  if (modifiers.length !== parts.length || modifiers.every(name => {
    return name === "Shift";
  })) {
    return;
  }

  return [
    ...modifiers,
    key
  ].join("+");
}
