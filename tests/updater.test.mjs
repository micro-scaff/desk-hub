import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import https from "node:https";
import {
  syncBuiltinESMExports
} from "node:module";
import {
  PassThrough
} from "node:stream";
import test from "node:test";

import fetchLatest from "@/app/main/updater/fetchLatest";
import readRelease from "@/app/main/updater/readRelease";

const base = "https://github.com/micro-scaff/desk-hub/releases";

test("检查更新收到响应头后仍会超时，读取完整正文后不会再中断请求", async t => {
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });

  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Node.js ClientRequest 的 once 和 emit 接口。
  const request = new EventEmitter();

  request.destroy = t.mock.fn(error => {
    request.emit("error", error);
    request.emit("close");
  });
  const get = t.mock.method(https, "get", () => {
    return request;
  });

  syncBuiltinESMExports();

  try {
    const waiting = readRelease(base, "application/json");

    const stalled = new PassThrough();

    stalled.statusCode = 200;
    request.emit("response", stalled);
    stalled.write("{");
    t.mock.timers.tick(10_000);
    await assert.rejects(waiting, /超时/);
    stalled.destroy();

    const finished = readRelease(base, "application/json");

    const body = new PassThrough();

    body.statusCode = 200;
    request.emit("response", body);
    body.write("版");
    body.end("本");
    const result = await finished;

    request.emit("close");
    t.mock.timers.tick(10_000);
    assert.equal(result, "版本");
    assert.equal(request.destroy.mock.callCount(), 1);
  } finally {
    get.mock.restore();
    syncBuiltinESMExports();
  }
});

test("更新检查只读取首条发布的标题，数字版本逐段比较，tag 中流水号不参与比较", async () => {
  const url = `${base}/tag/build-999-abcdef0`;

  const feed = async () => {
    return `<feed><entry><link href="${url}"/><title type="text">DeskHub 1.0.10</title></entry>
      <entry><title>DeskHub 1.0.8</title></entry></feed>`;
  };

  assert.deepEqual(await fetchLatest("1.0.9", feed), {
    current: "1.0.9",
    latest: "1.0.10",
    url
  });
  const same = await fetchLatest("1.0.10", feed);

  const older = await fetchLatest("1.1.0", feed);

  assert.equal(same.latest, null);
  assert.equal(older.latest, null);
});

test("发布列表失败时使用 API，发布链接限制在本项目，两个数据源都无效时报错", async () => {
  const requests = [];

  const info = await fetchLatest("1.0.0", async url => {
    requests.push(url);

    return url.endsWith(".atom") ? "<feed/>" : JSON.stringify({
      name: "DeskHub 2.0.0",
      "html_url": "https://example.org/other"
    });
  });

  assert.deepEqual(requests, [
    `${base}.atom`,
    "https://api.github.com/repos/micro-scaff/desk-hub/releases/latest"
  ]);
  assert.equal(info.latest, "2.0.0");
  assert.equal(info.url, `${base}/latest`);
  await assert.rejects(fetchLatest("1.0.0", async () => {
    return "{}";
  }), /版本/);
});
