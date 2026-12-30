/**
 * 检查正文中的图片路径，兼容早期日程使用的 imges 目录名。
 * @param value 来自 Markdown 或迁移文件的待检查路径。
 * @returns 是否为支持的本地 PNG 资源相对路径。
 */
export default function isMarkdownImage(value: unknown): value is string {
  return typeof value === "string" && (/^(?:images|imges)\/\d{14}\.png$/).test(value);
}
