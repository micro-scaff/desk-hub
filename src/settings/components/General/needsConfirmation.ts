import shortcutKeys from "../../schema/shortcutKeys";

/**
 * 普通键或仅配合 Shift 的组合可能影响在其他应用中输入，必须明确应用。
 * @param shortcut 待保存的快捷键组合。
 * @returns 是否需要用户手动确认后再生效。
 */
export default function needsConfirmation(shortcut: string): boolean {
  const modifiers = shortcut.split("+");

  const key = modifiers.pop() ?? "";

  return (
    key !== "PrintScreen" && !shortcutKeys.功能键.includes(key) && modifiers.every(modifier => {
      return modifier === "Shift";
    })
  );
}
