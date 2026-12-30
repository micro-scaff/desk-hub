import readPreferences from "./readPreferences";
import savePreferences from "./savePreferences";

/**
 * 将十六进制颜色统一为带透明度的小写格式并加入调色板。
 * @param hex 以井号开头的六位或八位十六进制色值。
 * @returns 颜色已存在或成功保存时为真，格式无效或保存失败时为假。
 */
export default function addPaletteColor(hex: string): boolean {
  if (!(/^#[\da-f]{6}(?:[\da-f]{2})?$/i).test(hex)) {
    return false;
  }

  const color = hex.toLowerCase().padEnd(9, "f");

  const data = readPreferences();

  return (
    data.colors.includes(color) ||
    savePreferences({
      ...data,
      colors: [
        ...data.colors,
        color
      ]
    })
  );
}
