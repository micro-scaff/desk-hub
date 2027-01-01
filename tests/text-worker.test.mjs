/**
 * 验证文字处理线程的语言、结果一致性、连续编辑、清空和异常回退。
 */
import {
  createElement
} from "react";
import {
  initReactI18next
} from "react-i18next";

import {
  use as registerPlugin
} from "i18next";
import {
  renderToStaticMarkup
} from "react-dom/server";

import assert from "node:assert/strict";
import {
  once
} from "node:events";
import test from "node:test";
import {
  Worker
} from "node:worker_threads";

import initialize from "@/i18/initialize";
import checkIds from "@/modules/id-check/services/checkIds";
import cleanText from "@/modules/text-clean/services/cleanText";
import extractFields from "@/modules/text-extract/services/extractFields";
import maskFields from "@/modules/text-mask/services/maskFields";
import TextWorkerContext from "@/shared/components/TextWorkspace/TextWorkerContext";
import useTextResult from "@/shared/components/TextWorkspace/useTextResult";
import createTextQueue from "@/shared/utils/text/createTextQueue";

registerPlugin(initReactI18next);

/**
 * 让独立的 Node 线程通过标准消息接口加载与桌面窗口相同的文字处理入口。
 * @returns 可收发结构化克隆消息的独立线程。
 */
function startWorker() {
  const script = `
    import { parentPort } from "node:worker_threads";
    globalThis.addEventListener = (type, callback) => parentPort.on(type, data => callback({ data }));
    globalThis.postMessage = data => parentPort.postMessage(data);
    await import("@/app/registry/textWorker");
  `;

  return new Worker(new URL(`data:text/javascript,${encodeURIComponent(script)}`));
}

test("独立线程处理四类文字时与原规则一致，同一线程可切换中英文及空结果提示", async t => {
  const worker = startWorker();

  t.after(() => {
    return worker.terminate();
  });
  const sample = " 姓名：张三\t13812345678  \r\n\r\n sample@example.org  １２３\r\n".repeat(1800);

  const cases = [
    [
      "text-clean",
      cleanText,
      sample,
      [
        "halfWidth",
        "trim",
        "blanks",
        "unique"
      ]
    ],
    [
      "text-extract",
      extractFields,
      sample,
      [
        "mail",
        "phone"
      ]
    ],
    [
      "text-mask",
      maskFields,
      sample,
      [
        "name",
        "mail",
        "phone",
        "all"
      ]
    ],
    [
      "id-check",
      checkIds,
      "11010519491231002x\r\n无效\r\n".repeat(2800),
      [
        "details"
      ]
    ],
    [
      "id-check",
      checkIds,
      "11010519491231002X\n".repeat(3500),
      [
        "onlyErrors"
      ]
    ]
  ];

  for (const language of [
    "en-US",
    "zh-CN"
  ]) {
    // eslint-disable-next-line no-await-in-loop -- 必须在同一份资源上依次切换语言。
    await initialize(language);

    for (const [
      id,
      processText,
      input,
      options
    ] of cases) {
      const selected = new Set(options);

      const message = once(worker, "message");

      worker.postMessage({
        id,
        input,
        language,
        selected
      });
      // eslint-disable-next-line no-await-in-loop -- 模拟实际队列在上一个结果返回后才派发下一次请求。
      const response = await message;

      assert.deepEqual(response[0], processText(input, selected));
    }
  }
});

test("短文本立即可用，大文本未就绪时不暴露可复制或保存的正文", async () => {
  await initialize("zh-CN");
  const selected = new Set([
    "trim"
  ]);

  /**
   * 读取实际工作区在发起异步处理之前交给复制与保存按钮的值。
   * @param props 文字工作区的模拟输入。
   * @param props.input 要处理的原文。
   * @returns 交给操作按钮的正文。
   */
  function Result({
    input
  }) {
    return useTextResult(input, selected, cleanText).output;
  }

  /**
   * 模拟主窗口按需提供工作线程，不在渲染阶段创建线程。
   * @param input 输入框当前内容。
   * @returns 首次渲染中的结果正文。
   */
  function render(input) {
    return renderToStaticMarkup(createElement(TextWorkerContext, {
      value: {
        id: "text-clean",
        createWorker: assert.fail
      }
    }, createElement(Result, {
      input
    })));
  }

  assert.equal(render("   测试   "), "测试");
  assert.equal(render("测".repeat(65_536)), "");
});

test("不能创建本地线程时走原有的同步回退", () => {
  const queue = createTextQueue(() => {
    throw new Error("模拟线程不可用");
  });

  let fallback = false;

  queue.submit({
    job: 1,
    complete: data => {
      fallback = data === undefined;
    }
  });
  assert.equal(fallback, true);
});

test("编辑期间只派发首尾两次，清空和释放后的旧消息不覆盖新输入，异常仅回退最新请求", t => {
  const sent = [];

  const done = [];

  const workers = [];

  const queue = createTextQueue(() => {
    const worker = new EventTarget();

    worker.postMessage = job => {
      sent.push(job);
    };

    worker.terminate = () => {
      worker.closed = true;
    };

    workers.push(worker);

    return worker;
  });

  t.after(queue.close);

  /**
   * 以序号标记模拟请求及接收结果的回调。
   * @param job 模拟的输入序号。
   * @returns {void} 无返回值。
   */
  function submit(job) {
    queue.submit({
      job,
      complete: data => {
        done.push([
          job,
          data
        ]);
      }
    });
  }

  submit(1);
  submit(2);
  submit(3);
  assert.deepEqual(sent, [
    1
  ]);
  workers[0].dispatchEvent(new MessageEvent("message", {
    data: "旧"
  }));
  assert.deepEqual(sent, [
    1,
    3
  ]);
  assert.deepEqual(done, []);
  workers[0].dispatchEvent(new MessageEvent("message", {
    data: "新"
  }));
  assert.deepEqual(done, [
    [
      3,
      "新"
    ]
  ]);
  submit(4);
  queue.close();
  assert.equal(workers[0].closed, true);
  submit(5);
  workers[0].dispatchEvent(new MessageEvent("message", {
    data: "过期"
  }));
  workers[0].dispatchEvent(new Event("error"));
  submit(6);
  workers[1].dispatchEvent(new Event("messageerror"));
  assert.equal(workers[1].closed, true);
  assert.deepEqual(done, [
    [
      3,
      "新"
    ],
    [
      6,
      undefined
    ]
  ]);
});
