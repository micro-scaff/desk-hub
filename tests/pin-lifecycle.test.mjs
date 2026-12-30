import sharp from "sharp";

import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import fs, {
  mkdtemp,
  readFile,
  rm
} from "node:fs/promises";
import {
  registerHooks,
  syncBuiltinESMExports
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

// 用事件替身验证 preload 同名消息。只在临时目录中保存用户明确要求的组。
const fake = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const handlers={};
  export const ipcMain=new EventEmitter();
  ipcMain.handle=(channel,fn)=>{handlers[channel]=fn;};
  export const app={},Menu={},BrowserWindow={},nativeImage={};
  export const dialog={showMessageBox:async()=>({response:0})};
  export const clipboard={readBuffer:()=>Buffer.alloc(0),readText:()=>"#112233",readImage:()=>({isEmpty:()=>true})};
  const workArea={x:0,y:0,width:1200,height:800};
  export const screen={getDisplayMatching:()=>({workArea:workArea})};
`)}`;

const loader = registerHooks({
  resolve(specifier, context, next) {
    return specifier === "electron"
      ? {
        shortCircuit: true,
        url: fake
      }
      : next(specifier, context);
  }
});

const {
  registerPins
} = await import("@/modules/screenshot/main/pin");

const {
  ipcMain, handlers, app
} = await import(fake);

// eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Electron 的窗口事件接口。
class Window extends EventEmitter {
  constructor(bounds, id) {
    super();
    this.bounds = bounds;
    // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 WebContents。
    this.webContents = Object.assign(new EventEmitter(), {
      id,
      send: (name, state) => {
        this.state = state;
      }
    });
  }

  getBounds() {
    return this.bounds;
  }

  setBounds(bounds) {
    this.bounds = bounds;
  }

  setOpacity(value) {
    this.opacity = value;
  }

  setAlwaysOnTop(value) {
    this.pinned = value;
  }

  setSkipTaskbar(value) {
    this.skip = value;
  }

  setVisibleOnAllWorkspaces(value) {
    this.spaces = value;
  }

  show() {
    this.visible = true;
  }

  isVisible() {
    return this.visible;
  }

  isDestroyed() {
    return Boolean(this.destroyed);
  }

  destroy() {
    this.destroyed = true;
    this.emit("closed");
  }
}

test("剪贴板卡片、贴图编辑、缩略与用户主动保存组均按窗口权限工作", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskhub-pin-"));

  app.getPath = () => {
    return root;
  };

  t.after(async () => {
    loader.deregister();
    await rm(root, {
      recursive: true,
      force: true
    });
  });
  const main = new Window(
      {
        x: 0,
        y: 0,
        width: 960,
        height: 660
      },
      1
  );

  const windows = [];

  registerPins({
    getMainWindow: () => {
      return main;
    },
    frame: () => {
      return undefined;
    },
    create: bounds => {
      const win = new Window(bounds, windows.length + 2);

      windows.push(win);
      queueMicrotask(() => {
        ipcMain.emit(
            "pin:ready",
            {
              sender: win.webContents
            },
            true
        );
      });

      return win;
    }
  });

  const send = (win, name, payload) => {
    return handlers[`pin:${name}`](
        {
          sender: win.webContents
        },
        payload
    );
  };

  const add = payload => {
    return send(main, "add", payload);
  };

  const manage = payload => {
    return send(main, "manage", payload);
  };

  await add({
    kind: "url",
    url: "https://example.com/photo.png"
  });
  assert.equal(windows.length, 0);
  await add({
    kind: "clipboard"
  });
  const [
    card
  ] = windows;

  assert.equal(send(card, "state").card.text, "#112233ff");
  await send(card, "change", {
    kind: "card",
    text: "rgba(18,53,255,0.5)"
  });
  assert.equal(send(card, "state").card.text, "#1235ff80");
  assert.throws(() => {
    send(card, "image");
  }, /没有图片/);
  await assert.rejects(send(card, "panel"), /主窗口/);
  await assert.rejects(
      send(card, "manage", {
        kind: "all"
      }),
      /主窗口/
  );
  const image = await sharp({
    create: {
      width: 400,
      height: 200,
      channels: 4,
      background: "#e62e5199"
    }
  }).
      png().
      toBuffer();

  await add({
    kind: "image",
    bytes: image
  });
  const [
    , picture
  ] = windows;

  const change = payload => {
    return send(picture, "change", payload);
  };

  const initial = picture.getBounds();

  const original = send(picture, "image");

  await t.test("标注工具条临时扩展窗口，管理面板仍显示原尺寸，退出后保留移动距离", async () => {
    assert.throws(() => {
      return send(main, "workspace", true);
    }, /贴图已失效/);
    assert.throws(() => {
      return send(card, "workspace", true);
    }, /无法切换/);
    assert.throws(() => {
      return send(picture, "workspace", "true");
    }, /无法切换/);
    send(picture, "workspace", true);
    const expanded = picture.getBounds();

    assert.ok(expanded.width > initial.width && expanded.height > initial.height);
    const panel = await send(main, "panel");

    const entry = panel.pins.find(item => {
      return item.id === picture.webContents.id;
    });

    assert.equal(entry.width, initial.width);
    assert.equal(entry.height, initial.height);
    await assert.rejects(change({
      kind: "right"
    }), /等待/);
    picture.setBounds({
      ...expanded,
      x: expanded.x + 7,
      y: expanded.y - 3
    });
    send(picture, "workspace", false);
    assert.deepEqual(picture.getBounds(), {
      ...initial,
      x: initial.x + 7,
      y: initial.y - 3
    });
    assert.equal(send(picture, "image"), original);
    picture.setBounds(initial);
  });

  await t.test("标注保留窗口，可继续旋转、撤销和还原，过期或损坏的提交不影响内容", async () => {
    const state = () => {
      return send(picture, "state");
    };

    const marked = await sharp(image).negate({
      alpha: false
    }).png().toBuffer();

    const action = {
      kind: "annotate",
      revision: state().revision,
      png: marked
    };

    assert.equal(state().canUndo, false);
    await assert.rejects(send(card, "change", action), /仅适用于图片/);
    await assert.rejects(change({
      ...action,
      png: marked.subarray(0, 33)
    }), /无法读取/);
    await change({
      kind: "thumb"
    });
    assert.throws(() => {
      return send(picture, "workspace", true);
    }, /无法切换/);
    await assert.rejects(change(action), /贴图已变化/);
    assert.ok(state().thumb);
    await change({
      kind: "thumb"
    });
    assert.equal(state().revision, action.revision);
    assert.equal(state().canUndo, false);
    assert.equal(send(picture, "image"), original);
    await change({
      kind: "gray"
    });
    const filtered = send(picture, "image");

    await assert.rejects(change(action), /贴图已变化/);
    assert.equal(send(picture, "image"), filtered);
    send(picture, "workspace", true);
    await change({
      ...action,
      revision: state().revision
    });
    send(picture, "workspace", false);
    assert.equal(windows.length, 2);
    assert.deepEqual(picture.getBounds(), initial);
    assert.equal(state().canUndo, true);
    assert.equal(state().revision, action.revision + 2);
    const edited = send(picture, "image");

    assert.deepEqual(await sharp(edited).raw().toBuffer(), await sharp(marked).raw().toBuffer());
    await change({
      kind: "right"
    });
    assert.equal(state().width, 200);
    await change({
      kind: "undo"
    });
    assert.equal(send(picture, "image"), edited);
    await change({
      kind: "undo"
    });
    assert.deepEqual(send(picture, "image"), filtered);
    await change({
      kind: "undo"
    });
    assert.equal(state().canUndo, false);
    assert.equal(send(picture, "image"), original);
    await change({
      ...action,
      revision: state().revision
    });
    await change({
      kind: "original"
    });
    assert.equal(send(picture, "image"), original);
  });

  const edge = {
    ...initial,
    x: 1151,
    y: 0
  };

  picture.setBounds(edge);
  await change({
    kind: "right"
  });
  await change({
    kind: "right"
  });
  await change({
    kind: "right"
  });
  await change({
    kind: "right"
  });
  assert.deepEqual(picture.getBounds(), edge);
  picture.setBounds(initial);
  await change({
    kind: "original"
  });

  await change({
    kind: "thumb"
  });
  assert.equal(picture.getBounds().width, 160);
  await change({
    kind: "thumb"
  });
  assert.deepEqual(picture.getBounds(), initial);
  const rect = {
    x: 5,
    y: 6,
    width: 100,
    height: 60
  };

  await change({
    kind: "region",
    rect
  });
  await change({
    kind: "resize",
    width: 200,
    height: 100,
    lock: false
  });
  assert.equal(picture.getBounds().width, 200);
  assert.deepEqual(send(picture, "state").region, rect);
  assert.equal(send(picture, "image"), original);
  await change({
    kind: "thumb"
  });
  await change({
    kind: "crop",
    rect
  });
  assert.equal(send(picture, "state").width, 100);
  await change({
    kind: "undo"
  });
  assert.equal(send(picture, "image"), original);
  await change({
    kind: "crop",
    rect
  });
  await manage({
    kind: "all"
  });
  await manage({
    kind: "create",
    group: "项目参考"
  });
  let panel = await send(main, "panel");

  assert.equal(panel.archives.length, 0);

  // 模拟其他写入先占用了临时文件名，本次保存不能误删对方的文件。
  const {
    open
  } = fs;

  let occupied;

  const conflict = t.mock.method(fs, "open", async (path, flags, mode) => {
    occupied = path;
    await fs.writeFile(path, "其他写入", {
      flag: "wx"
    });

    return open(path, flags, mode);
  });

  syncBuiltinESMExports();

  try {
    await assert.rejects(manage({
      kind: "archive",
      group: "项目参考"
    }), {
      code: "EEXIST"
    });
  } finally {
    conflict.mock.restore();
    syncBuiltinESMExports();
  }

  assert.equal(await readFile(occupied, "utf8"), "其他写入");
  await manage({
    kind: "archive",
    group: "项目参考"
  });
  panel = await send(main, "panel");
  const [
    {
      id, name
    }
  ] = panel.archives;

  assert.equal(name, "项目参考");
  await assert.rejects(
      manage({
        kind: "restore",
        id: "../outside"
      }),
      /找不到/
  );
  await manage({
    kind: "restore",
    id
  });
  assert.equal(windows.length, 4);
  assert.equal(send(windows[2], "state").card.text, "#1235ff80");
  await send(windows[3], "change", {
    kind: "original"
  });
  assert.equal(send(windows[3], "state").width, 100, "存档不能还原被裁剪掉的内容");
  assert.deepEqual(windows[3].getBounds(), picture.getBounds());
});
