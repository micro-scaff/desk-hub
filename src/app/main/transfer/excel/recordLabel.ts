/**
 * 生成图片续行中的编号或标题提示，长值仅缩短展示，完整值仍保存在正文数据行。
 * @param value 业务记录的编号或标题。
 * @returns 不超过一百个字符的行归属提示。
 */
export default function recordLabel(value: string): string {
  if (value.length <= 100) {
    return value;
  }

  const characters = [
    ...value
  ];

  return characters.length > 100 ? `${characters.slice(0, 99).join("")}…` : value;
}
