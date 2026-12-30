import type IPreferences from "./IPreferences";

/**
 * 校验调色板名称与颜色，并统一颜色格式和透明度。
 * @param input 导入或存储的调色板数据。
 * @returns 去除首尾空白的名称和去重后的八位十六进制色值列表。
 */
export default function parsePalette(input: unknown): Pick<IPreferences, "name" | "colors"> {
  const {
    name, colors
  } = (input ?? {}) as Partial<IPreferences>;

  if (typeof name !== "string" || !name.trim() || name.length > 32 || !Array.isArray(colors) || colors.length === 0 || colors.length > 24 ||
    colors.some(color => {
      return !(typeof color === "string" && (/^#[\da-f]{6}(?:[\da-f]{2})?$/i).test(color));
    })) {
    throw new Error("请使用包含名称和 1 至 24 种 HEX 颜色的 DeskHub 调色板。");
  }

  return {
    name: name.trim(),
    colors: [
      ...new Set(colors.map(color => {
        return color.toLowerCase().padEnd(9, "f");
      }))
    ]
  };
}
