import type IPreferences from "./IPreferences";
import parsePalette from "./parsePalette";

function widthValid(value: unknown): boolean {
  return typeof value === "number" && value >= 0.5 && value <= 80;
}

/**
 * 校验绘图偏好，拒绝格式错误的色板、笔尖和画笔配置。
 * @param input 从存档或页面收到的偏好数据。
 * @returns 通过校验的完整绘图偏好。
 */
export default function parsePreferences(input: unknown): IPreferences {
  const palette = parsePalette(input);

  const {
    nibs, brushes
  } = input as IPreferences;

  if (!Array.isArray(nibs) || nibs.length === 0 || nibs.length > 5 || nibs.some(value => {
    return !widthValid(value);
  }) ||
      !brushes || typeof brushes !== "object" || Array.isArray(brushes) || Object.keys(brushes).length > 24) {
    throw new Error("笔尖或标注偏好无效。");
  }

  const clean: IPreferences["brushes"] = {};

  for (const [
    key,
    brush
  ] of Object.entries(brushes)) {
    if (!(/^(?:rectangle|round|ellipse|line|arrow|polyline|pen|marker|text|badge|lens|mosaic|blur|eraser)$/).test(key)
        || !brush || typeof brush.color !== "string" || !(/^#[\da-f]{8}$/i).test(brush.color) || !widthValid(brush.width)) {
      throw new Error("标注工具样式无效。");
    }

    clean[key] = {
      color: brush.color,
      width: brush.width
    };
  }

  return {
    ...palette,
    nibs,
    brushes: clean
  };
}
