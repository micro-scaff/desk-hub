/** 在实际展示页面比对双宠绘制、上下文恢复和静态模式。 */
import type IAvatarProps from "../../../src/modules/pets/types/avatar/IAvatarProps";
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

type TSample = NonNullable<Parameters<TExercise>[1]>;

const durations: Partial<Record<TSample, number>> = {
  walk: 680,
  roll: 1120,
  play: 435,
  rest: 3550,
  feed: 800
};

/**
 * 采样动作切换后的新帧，阶段切换时从新建画布的首帧重新计数。
 * @param pose 采样动作。
 * @param facing 角色朝向。
 * @returns 双宠已在当前画布绘制并完成采样时结束。
 */
async function sample(pose: TSample, facing: NonNullable<IAvatarProps["facing"]>): Promise<void> {
  const before = kinds.map(kind => {
    const record = probe.read(kind);

    return {
      record,
      frames: record?.frames ?? 0
    };
  });

  const start = performance.now();

  gait.reads = 0;

  if (pose === "walk" || pose === "roll") {
    render("idle", facing, false, pose);
  } else {
    render(pose, facing);
  }

  await waitFor(() => {
    return both(true) && kinds.every((kind, i) => {
      const record = probe.read(kind);

      return !!record && record.frames > (record === before[i].record ? before[i].frames : 0);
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

/**
 * 开启减少动态效果，检查每只宠物是否只绘制一次新的外观草稿。
 * @returns 双宠完成绘制且帧数符合预期时结束。
 */
async function reduced(): Promise<void> {
  preference.matches = true;
  preference.dispatchEvent(new Event("change"));
  await sleep(250);
  const before = probe.frames;

  ready.clear();
  render("idle", "right", true);
  await waitFor(() => {
    return both(true);
  }, "外观草稿未收到就绪通知");
  await sleep(500);
  assert(probe.frames === before + 2, "减少动态时每只宠物应只绘制一次新草稿");
}

/**
 * 模拟单只宠物的 WebGL 上下文丢失，验证恢复或超时降级。
 * @param restore 为真时主动恢复上下文，为假时等待降级到二维画布。
 * @param target 模拟上下文丢失的宠物种类。
 * @param other 用于检查故障隔离的另一只宠物种类。
 * @returns 恢复或降级完成且另一只宠物仍正常绘制时结束。
 */
async function lose(restore: boolean, target: IAvatarProps["kind"], other: IAvatarProps["kind"]): Promise<void> {
  preference.matches = false;
  preference.dispatchEvent(new Event("change"));
  await sleep(200);
  const gl = context(target);

  const extension = gl.getExtension("WEBGL_lose_context");

  assert(extension, "设备不支持上下文丢失模拟");
  extension.loseContext();
  await sleep(150);
  assert(hostState(target, true), "上下文丢失时应保留尺寸并等待恢复");
  const companion = probe.read(other);

  assert(companion?.webgl, "另一只宠物没有使用 WebGL");
  const last = companion.frames;

  if (restore) {
    const original = probe.read(target);

    assert(original?.webgl, "上下文丢失时没有保留宠物画布");
    const {
      frames
    } = original;

    extension.restoreContext();
    await waitFor(() => {
      return both(true) && (probe.read(target)?.frames ?? 0) > frames;
    }, "恢复上下文后未继续绘制");
    assert(probe.canvasAttempts === 0, "成功恢复上下文时触发了降级");
  } else {
    await waitFor(() => {
      const fallbackRecord = probe.read(target);

      return fallbackRecord?.webgl === false && fallbackRecord.frames > 0 && hostState(target, false);
    }, "上下文恢复超时后未使用二维画布", 5000);
    const current = probe.read(other);

    assert(current?.webgl && current.frames > last, "故障干扰了另一只宠物");
  }
}

/**
 * 按主进程指定的场景检查双宠，失败时输出当前渲染状态。
 * @param args 检查项，动作采样时还需传入姿态和朝向。
 * @returns 当前累计帧数、存活资源数和各宠物的就绪次数。
 */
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
      case "restore": {
        await lose(true, kinds[0], kinds[1]);
        await lose(true, kinds[1], kinds[0]);

        break;
      }
      case "timeout": {
        await lose(false, kinds[0], kinds[1]);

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
      ready: Object.fromEntries(ready)
    };
  } catch (error) {
    console.error(action, error instanceof Error ? error.message : String(error), JSON.stringify({
      gl: probe.glAttempts,
      fallback: probe.canvasAttempts,
      frames: probe.frames,
      ready: Object.fromEntries(ready),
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
