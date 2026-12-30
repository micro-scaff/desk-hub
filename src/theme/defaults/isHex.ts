/**
 * 主题亮度按三个字节计算，输入必须是包含井号的六位十六进制颜色。
 * @param color 待校验的主题色。
 * @returns 是否符合带井号的六位十六进制颜色格式。
 */
export default function isHex(color: string): boolean {
  return (/^#[A-F0-9]{6}$/i).test(color);
}
