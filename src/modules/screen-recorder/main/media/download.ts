import {
  createHash,
  randomUUID
} from "node:crypto";
import {
  createWriteStream
} from "node:fs";
import {
  rename,
  rm
} from "node:fs/promises";
import {
  get
} from "node:https";
import type {
  IncomingMessage
} from "node:http";
import {
  pipeline
} from "node:stream/promises";
import {
  join
} from "node:path";

import modelSource from "./modelSource";

async function request(start: URL): Promise<IncomingMessage> {
  let url = start;

  for (let remaining = 6; remaining >= 0; remaining--) {
    if (url.protocol !== "https:" || url.username || url.password || url.port
      || !(/(?:^|\.)(?:huggingface\.co|hf\.co)$/u).test(url.hostname)) {
      throw new Error("模型地址无效。");
    }

    const current = url;

    // eslint-disable-next-line no-await-in-loop -- 每次重定向都需要根据上一个响应确认允许访问的域名。
    const response = await new Promise<IncomingMessage>((resolve, reject) => {
      const client = get(current, resolve);

      client.setTimeout(60_000, () => {
        return client.destroy(new Error("模型下载超时。"));
      });
      client.once("error", reject);
    });

    if (response.statusCode === 200) {
      return response;
    }

    response.destroy();

    if (response.headers.location && [
      301,
      302,
      303,
      307,
      308
    ].includes(response.statusCode ?? 0)) {
      url = new URL(response.headers.location, url);

      continue;
    }

    break;
  }

  throw new Error("离线字幕资源下载失败，请检查网络后重试。");
}

/**
 * 用户补齐离线字幕时，从官方仓库下载多语言模型并校验发布摘要。
 * @param dir 本地模型存储位置。
 * @returns 通过长度与 SHA-256 校验的模型路径。
 */
export default async function download(dir: string): Promise<string> {
  const url = new URL(modelSource.url);

  const pending = join(dir, `${randomUUID()}.part`);

  const model = join(dir, modelSource.file);

  const hash = createHash("sha256");

  let length = 0;

  const {
    size
  } = modelSource;

  try {
    const response = await request(url);

    response.on("data", (chunk: Buffer) => {
      length += chunk.length;

      if (length > size) {
        response.destroy(new Error("模型大小异常。"));
      }

      hash.update(chunk);
    });
    await pipeline(response, createWriteStream(pending, {
      flags: "wx",
      mode: 0o600
    }));

    if (length !== size || hash.digest("hex") !== modelSource.sha256) {
      throw new Error("离线字幕资源校验失败，请重试。");
    }

    await rename(pending, model);

    return model;
  } finally {
    await rm(pending, {
      force: true
    });
  }
}
