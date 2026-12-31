import type {
  Protocol,
  ProtocolResponse
} from "electron";

import {
  createReadStream
} from "node:fs";
import {
  lstat
} from "node:fs/promises";
import {
  Readable
} from "node:stream";

import type {
  TTrack
} from "../../types";
import type recordingStore from "./recordingStore";
import parseRange from "./parseRange";

type TReader = ReturnType<typeof recordingStore>["file"];

interface IResponse {
  statusCode: number;
  headers: Record<string, string>;
  data?: ReturnType<typeof createReadStream>;
}

async function playback(read: TReader, url: string, method: string, range?: string): Promise<IResponse> {
  const match = (/^desk-record:\/\/media\/([\da-f-]{36})\/(video|system|mic)$/u).exec(url);

  if (!match || ![
    "GET",
    "HEAD"
  ].includes(method)) {
    throw new Error("录制地址无效。");
  }

  const track = match[2] as TTrack;

  const {
    path, audioOnly
  } = await read(match[1], track);

  const {
    size
  } = await lstat(path);

  const span = parseRange(size, range);

  const headers: Record<string, string> = {
    "Accept-Ranges": "bytes",
    "Access-Control-Allow-Origin": "*",
    "Content-Type": audioOnly || track !== "video" ? "audio/webm" : "video/webm",
    "Cache-Control": "no-store"
  };

  if (!span) {
    headers["Content-Range"] = `bytes */${size}`;

    return {
      statusCode: 416,
      headers
    };
  }

  const {
    start, end
  } = span;

  headers["Content-Length"] = String(end - start + 1);

  if (range) {
    headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }

  return {
    statusCode: range ? 206 : 200,
    headers,
    data: method === "GET" ? createReadStream(path, span) : undefined
  };
}

/**
 * 提供只读、按需加载的预览协议；不接受本地路径和任意文件名。
 * @param protocol 主窗口所属会话的自定义协议服务。
 * @param read 录制轨道解析与边界检查。
 * @returns 注销协议的回调。
 */
export default function registerPlayback(protocol: Protocol, read: TReader): () => void {
  const scheme = "desk-record";

  if (typeof protocol.handle === "function") {
    protocol.handle(scheme, async request => {
      try {
        const {
          data, headers, statusCode
        } = await playback(read, request.url, request.method, request.headers.get("range") ?? undefined);

        const body = data ? Readable.toWeb(data) as ReadableStream<Uint8Array> : null;

        return new Response(body, {
          status: statusCode,
          headers
        });
      } catch {
        return new Response(null, {
          status: 404
        });
      }
    });

    return () => {
      return protocol.unhandle(scheme);
    };
  }

  // Win7 所用的 Electron 22 尚未提供 protocol.handle。
  protocol.registerStreamProtocol(scheme, (request, respond) => {
    const {
      headers, method, url
    } = request;

    void playback(read, url, method, headers.Range ?? headers.range).then((response: ProtocolResponse) => {
      respond({
        ...response,
        data: response.data ?? Readable.from([])
      });
    }).catch(() => {
      return respond({
        statusCode: 404,
        data: Readable.from([])
      });
    });
  });

  return () => {
    return protocol.unregisterProtocol(scheme);
  };
}
