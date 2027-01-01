/**
 * 校验私有索引和临时封装文件中的录制编号。
 */

/**
 * 索引以 UUID 标识录制，不使用面向用户的文件夹名称。
 * @param value 待校验的录制编号。
 * @returns 是否为录制服务使用的 UUID 格式。
 */
export default function recordingId(value: unknown): value is string {
  return typeof value === "string" && (/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u).test(value);
}
