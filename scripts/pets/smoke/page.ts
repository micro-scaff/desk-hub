import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import assert from "./assert";
import checks from "./checks";
import fallback from "./fallback";
import mount from "./mount";
import probe from "./probe";
import type TExercise from "./TExercise";

const {
  kinds, ready, failed, preference, render, gait
} = mount;

const {
  sleep, waitFor, hostState, both, context
} = checks;

const durations: Partial<Record<IAvatarProps["pose"], number>> = {
  play: 435,
  rest: 3550,
  feed: 800
};

async function sample(pose: IAvatarProps["pose"], facing: NonNullable<IAvatarProps["facing"]>): Promise<void> {
  const before = kinds.map(kind => {
    return probe.read(kind)?.frames ?? 0;
  });

  const start = performance.now();

  gait.reads = 0;
  render(pose, facing);
  await waitFor(() => {
    return both(true) && kinds.every((kind, i) => {
      return (probe.read(kind)?.frames ?? 0) > before[i];
    });
  }, "双宠未能使用 WebGL 绘制");
  const duration = durations[pose] ?? 450;

  await sleep(Math.max(100, start + duration - performance.now()));
  assert(pose !== "run" || gait.reads > 0, "步态未读取桌面路线相位");
  assert(probe.canvasAttempts === 0 && failed.size === 0, "正常加载时触发了降级");
  assert(kinds.every(kind => {
    return probe.read(kind)?.busy;
  }), "绘制首帧前提前结束加载");
  assert(kinds.every(kind => {
    const record = probe.read(kind);

    return record?.context instanceof WebGL2RenderingContext && record.draws === record.frames;
  }), "PixiJS 未使用 WebGL 2 或每帧提交了多批网格");
  assert(document.querySelectorAll("canvas[data-renderer=pixi]").length === 2, "缺少 PixiJS 画布");
}

async function reduced(): Promise<void> {
  preference.matches = true;
  preference.dispatchEvent(new Event("change"));
  await sleep(250);
  const before = probe.frames;

  ready.cat = 0;
  ready.dog = 0;
  render("idle", "right", true);
  await waitFor(() => {
    return both(true);
  }, "外观草稿未收到就绪通知");
  await sleep(500);
  assert(probe.frames === before + 2, "减少动态时每只宠物应只绘制一次新草稿");
}

async function lose(restore: boolean): Promise<void> {
  preference.matches = false;
  preference.dispatchEvent(new Event("change"));
  await sleep(200);
  const gl = context("cat");

  const extension = gl.getExtension("WEBGL_lose_context");

  assert(extension, "设备不支持上下文丢失模拟");
  extension.loseContext();
  await sleep(150);
  assert(hostState("cat", true), "上下文丢失时应保留尺寸并等待恢复");
  const dog = probe.read("dog");

  assert(dog?.webgl, "另一只宠物没有使用 WebGL");
  const dogFrames = dog.frames;

  if (restore) {
    const cat = probe.read("cat");

    assert(cat?.webgl, "上下文丢失时没有保留宠物画布");
    const {
      frames
    } = cat;

    extension.restoreContext();
    await waitFor(() => {
      return both(true) && (probe.read("cat")?.frames ?? 0) > frames;
    }, "恢复上下文后未继续绘制");
    assert(probe.canvasAttempts === 0, "成功恢复上下文时触发了降级");
  } else {
    await waitFor(() => {
      const cat = probe.read("cat");

      return cat?.webgl === false && cat.frames > 0 && hostState("cat", false);
    }, "上下文恢复超时后未使用二维画布", 5000);
    const current = probe.read("dog");

    assert(current?.webgl && current.frames > dogFrames, "故障干扰了另一只宠物");
  }
}

const exercise: TExercise = async (...args) => {
  const [
    action,
    pose,
    facing
  ] = args;

  try {
    switch (action) {
      case "pose": {
        await sample(pose, facing);

        break;
      }
      case "reduced": {
        await reduced();

        break;
      }
      case "restore":
      case "timeout": {
        await lose(action === "restore");

        break;
      }
      default: {
        await fallback(action);
      }
    }

    await sleep(35);
    assert(!probe.flashedImage, "宠物加载或恢复时闪现默认图片");

    return {
      frames: probe.frames,
      resources: probe.resources.size,
      ready
    };
  } catch (error) {
    console.error(action, error instanceof Error ? error.message : String(error), JSON.stringify({
      gl: probe.glAttempts,
      fallback: probe.canvasAttempts,
      frames: probe.frames,
      ready,
      failed: [
        ...failed
      ]
    }));

    throw error;
  }
};

Object.assign(window, {
  exercise
});
