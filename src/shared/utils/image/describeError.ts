/** 移除 Electron 为远程方法添加的错误前缀，只向用户展示具体原因。 */
export default function describeError(error: unknown): string {
  return error instanceof Error ? error.message.replace(/^Error invoking remote method .+?: Error: /, "") : "处理失败，请重试。";
}
