/** 在双宠页面模拟资源损坏、设备限制和完整的降级流程。 */
import images from "../../../src/modules/pets/renderer/assets/images";
import assert from "./assert";
import checks from "./checks";
import mount from "./mount";
import probe from "./probe";

const {
  kinds, root, ready, failed, preference, render, gait
} = mount;

const {
  sleep, waitFor, hostState, both, context
} = checks;

/**
 * 卸载双宠并注入指定故障，检查资源回收和引擎选择。
 * @param mode 要模拟的设备能力、资源故障或单独的卸载检查。
 * @returns 验证完成后结束，失败时抛出带页面信息的错误。
 */
export default async function fallback(mode: Exclude<typeof probe.mode, "normal"> | "release"): Promise<void> {
  root.render(null);
  await waitFor(() => {
    return !document.querySelector("#root > div");
  }, "组件未能卸载");
  await sleep(100);
  const leaked = Array.from(probe.resources.keys(), resource => {
    return resource.constructor.name;
  });

  assert(leaked.length === 0, `卸载后仍持有 WebGL 资源 ${leaked.join(", ")}`);
  const before = probe.frames;

  if (mode === "release") {
    await sleep(200);
    assert(probe.frames === before, "卸载后仍继续绘制");

    return;
  }

  ready.clear();
  failed.clear();
  probe.mode = mode;
  const attempts = probe.glAttempts;

  if (mode === "webgl1") {
    Object.defineProperty(navigator, "hardwareConcurrency", {
      configurable: true,
      value: 2
    });
  } else if (mode === "slowAtlas" || mode === "slowLoad") {
    preference.matches = mode === "slowAtlas";
    probe.barrier = new Promise<void>(resolve => {
      probe.resume = resolve;
    });
  }

  render("idle", "right", mode === "slowAtlas");

  switch (mode) {
    case "slowAtlas": {
      await waitFor(() => {
        return probe.pendingAtlases === 2;
      }, "未请求两只宠物的本地图集");
      await sleep(200);
      assert(ready.size === 0 && probe.frames === before, "图集解码前错误报告首帧成功");
      assert(kinds.every(kind => {
        return hostState(kind, true);
      }), "等待图集时应保留尺寸和加载状态");
      probe.resume();
      await waitFor(() => {
        return both(true);
      }, "减少动态时未等待图集并绘制首帧");
      await sleep(200);
      assert(probe.frames === before + 2, "减少动态时首帧完成后仍在绘制");
      preference.matches = false;

      break;
    }
    case "slowLoad": {
      await waitFor(() => {
        return probe.pendingFiles === 2 && probe.read(kinds[0])?.webgl === true;
      }, "未请求图集元数据或未创建宠物上下文");
      const calls = probe.canvasAttempts;

      const gl = context(kinds[0]);

      const extension = gl.getExtension("WEBGL_lose_context");

      assert(extension, "设备不支持上下文丢失模拟");
      extension.loseContext();
      await sleep(150);
      extension.restoreContext();
      await sleep(2100);
      assert(!gl.isContextLost() && kinds.every(kind => {
        return hostState(kind, true);
      }), "恢复后没有继续等待图集元数据");
      assert(probe.frames === before && probe.canvasAttempts === calls, "等待期间启动了备用动画");
      probe.resume();
      await waitFor(() => {
        return both(true);
      }, "加载中恢复上下文后宠物未能显示");

      break;
    }
    case "webgl1": {
      await waitFor(() => {
        return both(true);
      }, "仅支持 WebGL 1 时未能绘制模型");

      for (const kind of kinds) {
        const gl = context(kind);

        assert(gl instanceof WebGLRenderingContext && gl.getContextAttributes()?.alpha, "没有使用透明的 WebGL 1 上下文");
      }

      const start = performance.now();

      const {
        frames
      } = probe;

      await sleep(700);
      const seconds = (performance.now() - start) / 1000;

      const fps = (probe.frames - frames) / 2 / seconds;

      assert(fps > 0 && fps < 15, "低配设备未在保留模型的同时降低刷新率");
      console.info("模拟双核设备的单宠帧率", fps.toFixed(1));
      Reflect.deleteProperty(navigator, "hardwareConcurrency");

      break;
    }
    case "noCanvas": {
      await waitFor(() => {
        return failed.size === 2 && kinds.every(kind => {
          const image = document.querySelector<HTMLImageElement>(`#${kind} img`);

          const fallback = new URL(images(kind, "preview"), document.baseURI);

          return image?.complete && image.naturalWidth > 0 && image.currentSrc === fallback.href;
        });
      }, "两种引擎都不可用时没有显示静态图");
      assert(!document.querySelector("canvas") && probe.frames === before, "静态兜底仍保留画布");

      break;
    }
    default: {
      await waitFor(() => {
        return both(false);
      }, "降级后未成功绘制");
      assert(probe.glAttempts > attempts && failed.size === 0, "未尝试 WebGL 或过早报告失败");
      assert(mode !== "initError" || probe.failedPrograms >= 2, "没有模拟着色器初始化失败");
      assert(mode !== "missingAtlas" || probe.missingAtlases === 2, "没有模拟图集解码失败");
      assert(mode !== "brokenModel" || probe.brokenFiles === 2, "没有模拟两个图集的元数据损坏");

      if (mode === "noWebGL") {
        const idle = kinds.map(kind => {
          const record = probe.read(kind);

          return {
            record,
            frames: record?.frames ?? 0
          };
        });

        gait.reads = 0;
        render("run", "left");
        await waitFor(() => {
          return both(false) && gait.reads > 0 && kinds.every((kind, index) => {
            const record = probe.read(kind);

            return !!record && record.frames >= (record === idle[index].record ? idle[index].frames : 0) + 2;
          });
        }, "降级后没有同步桌面步态或未能持续绘制");
      }
    }
  }
}
