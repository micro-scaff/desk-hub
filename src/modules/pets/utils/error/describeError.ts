/**
 * 移除 Electron 远程方法的错误前缀，保留可展示给用户的具体原因。
 * @param error 宠物交互或主进程调用抛出的异常。
 * @returns 简化后的错误信息，无法提取时返回通用失败提示。
 */
export default function describeError(error: unknown): string {
  return error instanceof Error ? error.message.replace(/^Error invoking remote method .+?: Error: /, "") : "处理失败，请重试。";
}
