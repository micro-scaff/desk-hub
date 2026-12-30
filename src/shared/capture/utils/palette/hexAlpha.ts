/**
 * 将不透明度限制在零到一之间并转换成颜色的透明度通道。
 * @param value 不透明度，默认完全不透明。
 * @returns 补齐到两位的十六进制字符串。
 */
export default function hexAlpha(value = 1): string {
  return Math.round(Math.min(1, Math.max(0, value)) * 255).
      toString(16).
      padStart(2, "0");
}
