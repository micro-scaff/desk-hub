/* eslint-disable no-await-in-loop -- 同一窗口按顺序切换动作、采样截图和注入故障。 */
/**
 * 独立 Electron 主进程，使用临时配置目录，窗口无预加载脚本和主应用 IPC。
 */
import {
  app,
  BrowserWindow
} from "electron";
import sharp from "sharp";

import assert from "node:assert/strict";
import {
  writeFileSync
} from "node:fs";
import {
  join
} from "node:path";

import type TExercise from "./TExercise";

const [
  page,
  output
] = process.argv.slice(-2);

const size = 320;

// 在原有七种场景间插入两种专项试播，覆盖分龄动作补绘。
const poses = [
  "idle",
  "walk",
  "run",
  "roll",
  "pet",
  "feed",
  "play",
  "rest",
  "stretch"
] as const;

const profile = app.commandLine.getSwitchValue("user-data-dir");

app.setPath("userData", profile);
app.setPath("sessionData", profile);
app.commandLine.appendSwitch("force-device-scale-factor", "1");
app.dock?.hide();
app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    transparent: true,
    backgroundColor: "#00000000",
    frame: false,
    width: 2 * size,
    height: size,
    useContentSize: true,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  const view = win.webContents;

  view.on("console-message", event => {
    console.info(event.message);
  });
  view.on("render-process-gone", (_event, details) => {
    console.error(details);
    app.exit(1);
  });

  /**
   * 通知渲染页执行一次检查，等待页面完成采样。
   * @param args 检查项，动作采样时还需传入姿态和朝向。
   * @returns 页面报告的绘制帧数、资源占用和就绪次数。
   */
  const check: TExercise = (...args) => {
    return view.executeJavaScript(`window.exercise(...${JSON.stringify(args)})`);
  };

  /**
   * 保存双宠截图，逐格检查透明边距、可见面积及指定场景的染色效果。
   * @param name 不含扩展名的截图名称，同时标识当前场景。
   * @returns 通过检查的 PNG 数据，供动作总览拼图使用。
   */
  async function capture(name: string): Promise<Buffer> {
    const image = await view.capturePage(undefined, {
      stayHidden: true
    });

    const png = await sharp(image.toPNG()).resize(size * 2, size).png().toBuffer();

    writeFileSync(join(output, `${name}.png`), png);
    const rgba = await sharp(png).ensureAlpha().raw().toBuffer();

    for (const side of [
      0,
      1
    ]) {
      let area = 0;

      let blue = 0;

      let margin = size;

      for (let i = 0; i < size * size; i++) {
        const x = i % size;

        const y = Math.floor(i / size);

        const offset = ((2 * y + side) * size + x) * 4;

        if (rgba[offset + 3] > 64) {
          margin = Math.min(margin, x, y, size - 1 - x, size - 1 - y);
        }

        area += Number(rgba[offset + 3] > 24);
        blue += Number(rgba[offset + 3] > 224 && rgba[offset + 2] - rgba[offset] > 45);
      }

      assert.ok(area > 0.1 * size * size && area < 0.85 * size * size, `${name} 第 ${side + 1} 格内容缺失或窗口不透明`);
      assert.ok(margin >= 2, `${name} 第 ${side + 1} 格角色或道具贴边`);

      // 灰蓝色草稿与默认配色区分开，慢加载时只绘制一帧，截图就是实际首帧。
      if ([
        "slowAtlas",
        "reduced",
        "restore"
      ].includes(name)) {
        assert.ok(blue > area * 0.15, `${name} 第 ${side + 1} 格未使用灰蓝色草稿`);
      }
    }

    return png;
  }

  await win.loadFile(page, {
    query: {
      pair: process.env.PETS_PAIR ?? "0"
    }
  });
  const sheets: sharp.OverlayOptions[] = [];

  const start = performance.now();

  let drawn = 0;

  for (const [
    col,
    facing
  ] of ([
      "right",
      "left"
    ] as const).entries()) {
    for (const [
      row,
      pose
    ] of poses.entries()) {
      const result = await check("pose", pose, facing);

      drawn = result.frames;
      sheets.push({
        input: await capture(`${pose}-${facing}`),
        left: col * size * 2,
        top: row * size
      });
    }
  }

  const elapsed = (performance.now() - start) / 1000;

  console.info("含首次加载和截图的双宠采样", {
    seconds: elapsed.toFixed(2),
    frames: drawn,
    averageFpsPerAvatar: (drawn / 2 / elapsed).toFixed(1)
  });
  await sharp({
    create: {
      width: 4 * size,
      height: poses.length * size,
      channels: 4,
      background: "#eef3f5"
    }
  }).composite(sheets).png().toFile(join(output, "poses.png"));
  console.info("两种朝向、九种动作和双宠透明截图通过", output);

  for (const action of [
    "reduced",
    "restore",
    "timeout",
    "slowLoad",
    "slowAtlas",
    "webgl1",
    "initError",
    "missingAtlas",
    "brokenModel",
    "noWebGL",
    "noCanvas",
    "release"
  ] as const) {
    const result = await check(action);

    if (action !== "release") {
      await capture(action);
    }

    console.info(action, result);
  }

  win.destroy();
  app.quit();
}).catch(error => {
  console.error(error);
  app.exit(1);
});
