/**
 * 解码数据网址中的 Base64 内容，兼容没有原生字节数组解码方法的旧版 Chromium。
 * @param url 含 Base64 数据的资源地址。
 * @returns 解码后的原始字节数组。
 */
export default function decodeUrl(url: string): Uint8Array<ArrayBuffer> {
  // eslint-disable-next-line unicorn/prefer-uint8array-base64 -- 兼容旧版 Electron。
  const text = atob(url.slice(url.indexOf(",") + 1));

  return Uint8Array.from(text, c => {
    return c.codePointAt(0) ?? 0;
  });
}
