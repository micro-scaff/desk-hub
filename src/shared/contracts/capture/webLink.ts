/**
 * 识码结果完全不可信。只接受无凭据的绝对网页地址，系统协议和本地文件不能打开。
 * @param value 待检查的识码文本。
 * @returns 可在浏览器打开的网页地址，无效时返回 undefined。
 */
export default function webLink(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 4096 || !(/^https?:\/\//i).test(value) || (/[\s\\]/).test(value)) {
    return;
  }

  try {
    const url = new URL(value);

    if (url.hostname && !url.username && !url.password && (url.protocol === "http:" || url.protocol === "https:")) {
      return url.href;
    }
  } catch {}
}
