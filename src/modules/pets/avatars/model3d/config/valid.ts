import type preset from "./preset";

/**
 * 检查所有材质色值和旋转角度，禁止向图形层传递非法参数。
 * @param input 形象配置参数。
 * @returns 是否为可用模型。
 */
export default function valid(input: unknown): input is ReturnType<typeof preset> {
  if (!input || typeof input !== "object") {
    return false;
  }

  const model = input as ReturnType<typeof preset>;

  return model.generator === 1 && typeof model.pattern === "boolean" && typeof model.fluffy === "boolean"
    && Number.isSafeInteger(model.angle) && Math.abs(model.angle) <= 180
    && [
      model.eyes,
      model.ink,
      model.base,
      model.nose,
      model.chest,
      model.ears,
      model.paws
    ].every(color => {
      return typeof color === "string" && (/^#[\da-f]{6}$/iu).test(color);
    });
}
