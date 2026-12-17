import assert from "node:assert/strict";
import test from "node:test";

import addPinInput from "@/modules/screenshot/utils/pin/addPinInput";

test("空拖放、网页临时地址和合成粘贴事件均不得回退到系统剪贴板", async t => {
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
          stopPropagation: t.mock.fn(),
          preventDefault: t.mock.fn(),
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
  assert.equal(notice.mock.callCount(), 4);
  assert.equal(add.mock.callCount(), 0);
  await handle("paste", true, "");
  assert.deepEqual(add.mock.calls[0].arguments[0], {
    kind: "clipboard"
  });
  await handle("drop", true, "#456");
  assert.deepEqual(add.mock.calls[1].arguments[0], {
    kind: "color",
    text: "#445566ff"
  });
});
