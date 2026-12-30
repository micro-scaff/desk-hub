import {
  lookup
} from "node:dns/promises";
import {
  get
} from "node:https";

/**
 * 向已核验的公网 IPv4 地址请求 HTTPS 图片，限制响应类型和大小。
 * @param url 用户确认下载的图片直链。
 * @returns 下载的图片字节，供后续解码校验。
 */
export default async function downloadPin(url: URL): Promise<Uint8Array> {
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.href.length > 4096) {
    throw new Error("请使用无账号、无自定义端口的 HTTPS 图片链接。");
  }

  const {
    address
  } = await lookup(url.hostname, {
    family: 4
  });

  const [
    a,
    b,
    c
  ] = address.split(".").map(Number);

  if (
    !a ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && [
      18,
      19,
      51
    ].includes(b)) ||
    (a === 203 && b === 0 && c === 113)
  ) {
    throw new Error("不支持下载内网图片，请直接复制图片内容。");
  }

  return new Promise((resolve, reject) => {
    const request = get(
        url,
        {
          family: 4,
          agent: false,
          lookup: (_name, _options, callback) => {
            callback(null, address, 4);
          },
          headers: {
            Accept: "image/png,image/jpeg,image/webp,image/gif"
          }
        },
        response => {
          if (response.statusCode !== 200 || !(/^image\/(?:png|jpeg|webp|gif)(?:;|$)/i).test(response.headers["content-type"] ?? "")) {
            response.destroy();
            reject(new Error("链接不是图片直链或格式不支持。"));

            return;
          }

          const parts: Buffer[] = [];

          let size = 0;

          response.on("data", (part: Buffer) => {
            size += part.length;

            if (size > 20 * 1024 * 1024) {
              response.destroy(new Error("网页图片不能超过 20 MB。"));

              return;
            }

            parts.push(part);
          });
          response.on("error", reject);
          response.on("end", () => {
            resolve(Buffer.concat(parts));
          });
        }
    );

    const timer = setTimeout(() => {
      request.destroy(new Error("下载图片超时，请稍后重试。"));
    }, 15_000);

    request.on("close", () => {
      clearTimeout(timer);
    });
    request.on("error", reject);
  });
}
