import {
  get
} from "node:https";

const maxBytes = 1_000_000;

/**
 * 下载固定节假日服务的数据，兼容 Node 16，并限制响应大小及总耗时。
 * @param url 服务内部构建的 HTTPS 地址。
 * @param createRequest HTTPS 请求方法，可在测试中模拟传输异常。
 * @returns 响应正文，服务器返回 HTTP 404 时返回 null。
 */
export default function requestHoliday(url: string, createRequest = get): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const request = createRequest(url, {
      headers: {
        "User-Agent": "DeskHub",
        Accept: "application/json,text/html;q=0.9"
      }
    });

    let settled = false;

    const timeout = setTimeout(() => {
      fail(new Error("节假日数据请求超时"));
    }, 7000);

    function settle(): boolean {
      if (settled) {
        return false;
      }

      settled = true;
      clearTimeout(timeout);

      return true;
    }

    function fail(error: Error): void {
      if (!settle()) {
        return;
      }

      reject(error);
      request.destroy();
    }

    function finish(body: string | null): void {
      if (settle()) {
        resolve(body);
      }
    }

    function incomplete(): void {
      fail(new Error("节假日响应提前断开"));
    }

    request.once("error", fail);
    request.once("close", incomplete);
    request.once("response", response => {
      response.once("error", fail);
      response.once("aborted", incomplete);
      response.once("close", incomplete);

      if (response.statusCode === 404) {
        finish(null);
        response.destroy();

        return;
      }

      if (response.statusCode !== 200) {
        fail(new Error(`HTTP ${response.statusCode}`));
        response.destroy();

        return;
      }

      const chunks: Buffer[] = [];

      let bytes = 0;

      response.on("data", (part: Buffer) => {
        if (settled) {
          return;
        }

        bytes += part.length;

        if (bytes > maxBytes) {
          fail(new Error("节假日数据超过大小限制"));
          response.destroy();

          return;
        }

        chunks.push(part);
      });
      response.once("end", () => {
        if (response.complete) {
          finish(Buffer.concat(chunks).toString("utf8"));
        } else {
          incomplete();
        }
      });
    });
  });
}
