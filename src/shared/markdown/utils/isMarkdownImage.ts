/** 正文只允许资源目录下的相对路径，旧日程中的 imges 只用于兼容读取。 */
export default function isMarkdownImage(value: unknown): value is string {
  return typeof value === "string" && (/^(?:images|imges)\/\d{14}\.png$/).test(value);
}
