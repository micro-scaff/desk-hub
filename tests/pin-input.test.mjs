/**
 * 验证贴图拖放导入与剪贴板操作相互独立。
 */
import assert from "node:assert/strict";
import test from "node:test";

import addPinInput from "@/modules/screenshot/utils/pin/addPinInput";

test("拖放不回退到剪贴板，粘贴事件不创建贴图或拦截原生输入", async t => {
  const add = t.mock.fn();

  const notice = t.mock.fn();

  /* eslint-disable unicorn/no-global-object-property-assignment -- Node 测试进程模拟 DOM 和隔离桥接，结束后立即清除。 */
  globalThis.window = {
    deskHub: {
      pin: {
        add
      }
    }
  };
  globalThis.Element = class {};
  globalThis.document = {
    createElement: () => {
      return {
        content: {
          querySelector: () => {
            return null;
          }
        }
      };
    }
  };
  /* eslint-enable unicorn/no-global-object-property-assignment */
  t.after(() => {
    delete globalThis.window;
    delete globalThis.Element;
    delete globalThis.document;
  });

  /**
   * 模拟拖放或粘贴，检查只有拖放内容进入贴图解析。
   * @param type 事件名称。
   * @param isTrusted 是否模拟系统触发。
   * @param text 事件所携带的文本。
   * @returns 事件处理完成的信号。
   */
  function handle(type, isTrusted, text) {
    const data = {
      files: {
        item: () => {
          return null;
        }
      },
      getData: key => {
        return key === "text/plain" ? text : "";
      }
    };

    return addPinInput(
        {
          type,
          isTrusted,
          stopPropagation: type === "paste" ? assert.fail : t.mock.fn(),
          preventDefault: type === "paste" ? assert.fail : t.mock.fn(),
          ...(type === "paste" ? {
            clipboardData: data
          } : {
            dataTransfer: data
          })
        },
        notice
    );
  }

  await handle("drop", true, "");
  await handle("drop", true, "blob:https://example.com/example");
  await handle("drop", true, "file:///tmp/local.png");
  await handle("paste", false, "");
  await handle("paste", true, "");
  await handle("paste", true, "#abc");
  assert.equal(notice.mock.callCount(), 3);
  assert.equal(add.mock.callCount(), 0);
  await handle("drop", true, "#456");
  assert.deepEqual(add.mock.calls[0].arguments[0], {
    kind: "color",
    text: "#445566ff"
  });
});
