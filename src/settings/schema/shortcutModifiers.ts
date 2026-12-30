/**
 * 按照规范化顺序列出当前平台支持的修饰键。
 * @param mac 是否使用 macOS 的按键名称。
 * @returns 供录制与校验共用的修饰键列表。
 */
export default function shortcutModifiers(mac: boolean): string[] {
  return [
    ...(mac ? [
      "Fn",
      "Command"
    ] : [
      "Super"
    ]),
    "Control",
    "Alt",
    "Shift"
  ];
}
