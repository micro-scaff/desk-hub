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
