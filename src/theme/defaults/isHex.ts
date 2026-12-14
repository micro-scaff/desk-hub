/** 主题亮度按三个字节计算，输入必须是包含井号的六位十六进制颜色。 */
export default function isHex(color: string): boolean {
  return (/^#[A-F0-9]{6}$/i).test(color);
}
