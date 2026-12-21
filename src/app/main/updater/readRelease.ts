import {
  get
} from "node:https";

/** 兼容 Win7 版的 Node 16。超时覆盖 DNS、响应头和正文读取。 */
export default function readRelease(url: string, accept: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = get(url, {
      headers: {
        "User-Agent": "DeskHub",
        Accept: accept
      }
    });

    const timeout = setTimeout(() => {
      request.destroy(new Error("检查更新超时。"));
    }, 10_000);

    request.once("error", reject);
    request.once("close", () => {
      clearTimeout(timeout);
    });
    request.once("response", response => {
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
      });
      response.once("end", () => {
        resolve(body);
      });
    });
  });
}
