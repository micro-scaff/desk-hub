/** 根据物种预设生成可供编辑和存档的配色。 */
import type ICoat from "../renderer/avatar/types/ICoat";

/**
 * 使用存档字段定义一套可编辑配色，未指定的浅色部位沿用原有默认值。
 * @param base 主色。
 * @param ink 花纹色。
 * @param eyes 眼睛颜色。
 * @param nose 鼻尖、喙或蛇信的颜色。
 * @param pattern 斑纹样式。
 * @param chest 胸口颜色。
 * @param belly 腹部颜色。
 * @param paws 四肢或侧斑颜色。
 * @param tip 尾尖或翅端颜色。
 * @param fluffy 是否启用蓬松或高光效果。
 * @returns 可用于创建新版外观草稿的预设。
 */
export default function colors(
    base: string, ink: string, eyes: string, nose: string, pattern: string,
    chest = "#fff8ed", belly = "#fff1de", paws = "#fffaf2", tip = "#fff5de", fluffy = true
): ICoat {
  return {
    generator: 1,
    seed: 37,
    base,
    ink,
    eyes,
    nose,
    chest,
    belly,
    paws,
    tip,
    pattern,
    fluffy,
    intensity: 68
  };
}
