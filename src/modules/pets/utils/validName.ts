/** 新名称与已保存名称遵循相同的长度和字符限制。 */

/**
 * 校验已去掉首尾空白的宠物名字，按 Unicode 码点计数。
 * @param name 待校验的名称。
 * @returns 名字包含 1 至 10 个字符且没有控制字符时返回真。
 */
export default function validName(name: unknown): name is string {
  if (typeof name !== "string" || !name || name.trim() !== name || (/\p{Cc}/u).test(name)) {
    return false;
  }

  return [
    ...name
  ].length <= 10;
}
