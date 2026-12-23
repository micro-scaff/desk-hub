import {
  get
} from "node:https";

const redirectCodes = new Set([
  301,
  302,
  303,
  307,
  308
]);

interface IRequestOptions {
  timeoutMs?: number;
  locationOnly?: boolean;
}

/**
 * 读取发布信息，超时覆盖 DNS、响应头和正文，不自动跟随跳转。
 * @param url 请求地址
 * @param accept 接收的媒体类型
 * @param options 请求限时及是否仅读取重定向地址
 * @returns 响应正文或待验证的发布页地址
 */
export default function readRelease(url: string, accept: string, options: IRequestOptions = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = get(url, {
      headers: {
        "User-Agent": "DeskHub",
        Accept: accept
      }
    });

    const timeout = setTimeout(() => {
      request.destroy(new Error("检查更新超时。"));
    }, options.timeoutMs ?? 10_000);

    request.once("error", reject);
    request.once("close", () => {
      clearTimeout(timeout);
    });
    request.once("response", response => {
      if (options.locationOnly) {
        clearTimeout(timeout);

        if (redirectCodes.has(response.statusCode ?? 0) && response.headers.location) {
          resolve(response.headers.location);
        } else {
          reject(new Error("无法获取最新发布页。"));
        }

        response.destroy();

        return;
      }

      if (response.statusCode !== 200) {
        reject(new Error(`检查更新失败，HTTP ${response.statusCode}`));
        response.destroy();

        return;
      }

      let body = "";

      response.once("error", reject);
      response.setEncoding("utf8");
      response.on("data", (part: string) => {
        body += part;

        if (body.length > 2 * 1024 * 1024) {
          request.destroy(new Error("版本信息过大。"));
        }
      });
      response.once("end", () => {
        clearTimeout(timeout);
        resolve(body);
      });
    });
  });
}
