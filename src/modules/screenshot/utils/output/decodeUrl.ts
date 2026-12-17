/** WebView 兼容版 Chromium 108 暂无 Uint8Array.fromBase64。 */
export default function decodeUrl(url: string): Uint8Array<ArrayBuffer> {
  // eslint-disable-next-line unicorn/prefer-uint8array-base64 -- 兼容旧版 Electron。
  const text = atob(url.slice(url.indexOf(",") + 1));

  return Uint8Array.from(text, c => {
    return c.codePointAt(0) ?? 0;
  });
}
