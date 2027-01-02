/** 统一校验正文和工作簿中的本地图片相对路径。 */
/**
 * 仅允许 images 目录中的标准时间戳 PNG 文件名。
 * @param value 来自 Markdown 或迁移文件的待检查路径。
 * @returns 是否为支持的本地 PNG 资源相对路径。
 */
export default function isMarkdownImage(value: unknown): value is string {
  return typeof value === "string" && (/^images\/\d{14}\.png$/).test(value);
}
