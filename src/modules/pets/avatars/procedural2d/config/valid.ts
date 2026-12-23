import type preset from "./preset";

/**
 * 验证外观存档中的颜色、区域、种子及生成规则版本。
 * @param value 从形象配置中读取的未知值。
 * @returns 是否可以安全复现当前款式。
 */
export default function valid(value: unknown): value is ReturnType<typeof preset> {
  if (!value || typeof value !== "object") {
    return false;
  }

  const coat = value as ReturnType<typeof preset>;

  const color = (item: unknown): boolean => {
    return typeof item === "string" && (/^#[\da-f]{6}$/iu).test(item);
  };

  return coat.generator === 1 && Number.isSafeInteger(coat.seed) && coat.seed >= 0 && coat.seed < 1_000_000
    && typeof coat.fluffy === "boolean"
    && Number.isSafeInteger(coat.intensity) && coat.intensity >= 0 && coat.intensity <= 100
    && [
      "plain",
      "stripes",
      "spots",
      "patch"
    ].includes(coat.pattern)
    && [
      coat.base,
      coat.ink,
      coat.eyes,
      coat.nose
    ].every(item => {
      return color(item);
    })
    && [
      coat.chest,
      coat.belly,
      coat.paws,
      coat.tip
    ].every(item => {
      return item === "" || color(item);
    });
}
