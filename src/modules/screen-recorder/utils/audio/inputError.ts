/**
 * 将麦克风权限、断开或其他失败分类为本地语言提示。
 * @param error 系统或浏览器返回的错误。
 * @returns 录屏翻译键。
 */
export default function inputError(error: unknown): string {
  const name = error instanceof Error ? error.name : "";

  if (name === "NotAllowedError" || name === "SecurityError") {
    return "audioCheckPermission";
  }

  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "audioCheckNoMic";
  }

  return "audioCheckMicError";
}
