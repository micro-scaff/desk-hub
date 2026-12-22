import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import test from "node:test";

import requestHoliday from "@/modules/calendar/main/requestHoliday";

function transport(callback) {
  return () => {

    // 模拟 Node HTTPS 请求与响应的 EventEmitter 接口。
    // eslint-disable-next-line unicorn/prefer-event-target
    const request = new EventEmitter();

    // eslint-disable-next-line unicorn/prefer-event-target
    const response = new EventEmitter();

    request.destroy = () => {
      request.emit("close");
    };

    response.destroy = () => {
      response.emit("close");
    };

    response.statusCode = 200;
    response.complete = false;

    queueMicrotask(() => {
      return callback(request, response);
    });

    return request;
  };
}

const url = "https://example.test/calendar.json";

test("完整响应返回正文，404 表示尚未发布", async () => {
  const valid = await requestHoliday(url, transport((request, response) => {
    request.emit("response", response);
    response.emit("data", Buffer.from("数据"));
    response.complete = true;
    response.emit("end");
    response.emit("close");
    request.emit("close");
  }));

  assert.equal(valid, "数据");
  const missing = await requestHoliday(url, transport((request, response) => {
    response.statusCode = 404;
    request.emit("response", response);
    request.emit("close");
  }));

  assert.equal(missing, null);
});

test("提前断开、内容超限及无响应都拒绝且不会挂起", async t => {
  await assert.rejects(requestHoliday(url, transport((request, response) => {
    request.emit("response", response);
    response.emit("data", Buffer.from("partial"));
    response.emit("close");
  })), /提前断开/);

  await assert.rejects(requestHoliday(url, transport((request, response) => {
    request.emit("response", response);
    response.emit("data", Buffer.alloc(1_000_001));
    response.complete = true;
    response.emit("end");
  })), /大小限制/);

  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  const timeout = requestHoliday(url, transport(() => {
    return undefined;
  }));

  const rejected = assert.rejects(timeout, /超时/);

  t.mock.timers.tick(7000);
  await rejected;
});
