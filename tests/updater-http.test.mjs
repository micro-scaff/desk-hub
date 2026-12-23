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
import {
  setImmediate as nextTurn
} from "node:timers/promises";

import fetchLatest from "@/app/main/updater/fetchLatest";
import readRelease from "@/app/main/updater/readRelease";

const base = "https://github.com/micro-scaff/desk-hub/releases";

const latestPage = `${base}/latest`;

const tag = `${base}/tag/build-999-abcdef0`;

const api = "https://api.github.com/repos/micro-scaff/desk-hub/releases/latest";

const proxyApi = `https://gh-proxy.com/${api}`;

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

test("官网跳转与订阅读取共用三秒，官方接口另有三秒，超时后才向代理发请求", async t => {
  t.mock.timers.enable({
    apis: [
      "Date",
      "setTimeout"
    ],
    now: 100_000
  });

  const requests = [];

  const get = t.mock.method(https, "get", url => {
    // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Node.js 请求的错误与关闭事件。
    const request = new EventEmitter();

    request.destroy = t.mock.fn(error => {
      request.emit("error", error);
      request.emit("close");
    });
    requests.push({
      url,
      request
    });

    return request;
  });

  syncBuiltinESMExports();

  try {
    const result = fetchLatest("1.0.0");

    assert.equal(requests[0].url, latestPage);
    t.mock.timers.tick(2500);

    const redirect = new PassThrough();

    redirect.statusCode = 302;
    redirect.headers = {
      location: tag
    };
    requests[0].request.emit("response", redirect);
    requests[0].request.emit("close");
    await nextTurn();
    assert.equal(requests[1].url, `${base}.atom`);

    const feed = new PassThrough();

    feed.statusCode = 200;
    requests[1].request.emit("response", feed);
    feed.write("<feed>");
    t.mock.timers.tick(499);
    await nextTurn();
    assert.equal(requests.length, 2);
    t.mock.timers.tick(1);
    await nextTurn();
    assert.equal(requests[1].request.destroy.mock.callCount(), 1);
    feed.destroy();
    assert.equal(requests[2].url, api);

    t.mock.timers.tick(2999);
    await nextTurn();
    assert.equal(requests.length, 3);
    t.mock.timers.tick(1);
    await nextTurn();
    assert.equal(requests[3].url, proxyApi);

    const response = new PassThrough();

    response.statusCode = 200;
    requests[3].request.emit("response", response);
    response.end(JSON.stringify({
      name: "1.1.0"
    }));
    const info = await result;

    assert.equal(info.proxyHost, "gh-proxy.com");
    t.mock.timers.tick(10_000);
    assert.equal(requests[3].request.destroy.mock.callCount(), 0);
  } finally {
    get.mock.restore();
    syncBuiltinESMExports();
  }
});
