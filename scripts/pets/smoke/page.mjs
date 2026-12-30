import mount from "./mount.mjs";
import probe from "./probe.mjs";

const {
  kinds, root, ready, failed, preference, render, gait
} = mount;

const sleep = ms => {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
};

function assert(ok, reason) {
  if (!ok) {
    throw new Error(`${reason}，当前页面 ${document.querySelector("#root").innerHTML}`);
  }
}

async function waitFor(test, reason, limit = 12_000) {
  const deadline = performance.now() + limit;

  while (!test()) {
    assert(performance.now() < deadline, reason);
    // eslint-disable-next-line no-await-in-loop -- 同一段渲染依序检查到达条件或超时。
    await sleep(25);
  }
}

function hostState(kind, busy) {
  const cell = document.querySelector(`#${kind}`);

  const host = cell?.querySelector("[aria-busy]");

  return host?.getAttribute("aria-busy") === String(busy) && !host.querySelector("img") &&
    host.clientWidth > 0 && host.clientWidth === cell.clientWidth && host.clientHeight === cell.clientHeight;
}

function both(webgl) {
  return kinds.every(kind => {
    const record = probe.read(kind);

    return ready[kind] > 0 && record?.webgl === webgl && record.frames > 0 && hostState(kind, false);
  });
}

async function sample(pose, facing) {
  const before = kinds.map(kind => {
    return probe.read(kind)?.frames ?? 0;
  });

  const start = performance.now();

  gait.reads = 0;
  render(pose, facing);
  await waitFor(() => {
    return both(true) && kinds.every((kind, i) => {
      return probe.read(kind).frames > before[i];
    });
  }, "双宠未能使用 WebGL 绘制");
  const duration = {
    play: 435,
    rest: 3550,
    feed: 800
  }[pose] ?? 450;

  await sleep(Math.max(100, start + duration - performance.now()));
  assert(pose !== "run" || gait.reads > 0, "步态未读取桌面路线相位");
  assert(probe.canvasAttempts === 0 && failed.size === 0, "正常加载时触发了降级");
  assert(kinds.every(kind => {
    return probe.read(kind).busy;
  }), "绘制首帧前提前结束加载");
  assert(kinds.every(kind => {
    const record = probe.read(kind);

    return record.context instanceof WebGL2RenderingContext && record.draws > record.frames;
  }), "未使用 Cubism WebGL 2 分网格绘制");
  assert(document.querySelectorAll("canvas[data-renderer=live2d]").length === 2, "缺少 Live2D 画布");
}

async function reduced() {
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

async function lose(restore) {
  preference.matches = false;
  preference.dispatchEvent(new Event("change"));
  await sleep(200);
  const gl = probe.read("cat").context;

  const extension = gl.getExtension("WEBGL_lose_context");

  assert(extension, "设备不支持上下文丢失模拟");
  extension.loseContext();
  await sleep(150);
  assert(hostState("cat", true), "上下文丢失时应保留尺寸并等待恢复");
  const dogFrames = probe.read("dog").frames;

  if (restore) {
    const {
      frames
    } = probe.read("cat");

    extension.restoreContext();
    await waitFor(() => {
      return both(true) && probe.read("cat").frames > frames;
    }, "恢复上下文后未继续绘制");
    assert(probe.canvasAttempts === 0, "成功恢复上下文时触发了降级");
  } else {
    await waitFor(() => {
      const cat = probe.read("cat");

      return cat?.webgl === false && cat.frames > 0 && hostState("cat", false);
    }, "上下文恢复超时后未使用二维画布", 5000);
    assert(probe.read("dog").webgl && probe.read("dog").frames > dogFrames, "故障干扰了另一只宠物");
  }
}

async function fallback(mode) {
  root.render(null);
  await waitFor(() => {
    return !document.querySelector("#root > div");
  }, "组件未能卸载");
  await sleep(100);
  assert(probe.resources.size === 0, "卸载后仍持有 WebGL 资源");
  const before = probe.frames;

  if (mode === "release") {
    await sleep(200);
    assert(probe.frames === before, "卸载后仍继续绘制");

    return;
  }

  ready.cat = 0;
  ready.dog = 0;
  failed.clear();
  probe.mode = mode;
  const attempts = probe.glAttempts;

  if (mode === "webgl1") {
    Object.defineProperty(navigator, "hardwareConcurrency", {
      configurable: true,
      value: 2
    });
  } else if (mode === "slowShader") {
    preference.matches = true;
    probe.barrier = new Promise(resolve => {
      probe.resume = resolve;
    });
  }

  render("idle", "right", mode === "slowShader");

  switch (mode) {
    case "slowShader": {
      await waitFor(() => {
        return probe.pendingShaders > 0;
      }, "没有请求本地 Cubism 着色器");
      await sleep(200);
      assert(!ready.cat && !ready.dog && probe.frames === before, "着色器就绪前错误报告首帧成功");
      assert(kinds.every(kind => {
        return hostState(kind, true);
      }), "等待着色器时应保留尺寸和加载状态");
      probe.resume();
      await waitFor(() => {
        return both(true);
      }, "减少动态时未等待着色器并绘制首帧");
      await sleep(200);
      assert(probe.frames === before + 2, "减少动态时首帧完成后仍在绘制");
      preference.matches = false;

      break;
    }
    case "slowLoad": {
      await waitFor(() => {
        return probe.read("cat")?.webgl;
      }, "没有创建模型上下文");
      const calls = probe.canvasAttempts;

      const gl = probe.read("cat").context;

      const extension = gl.getExtension("WEBGL_lose_context");

      extension.loseContext();
      await sleep(150);
      extension.restoreContext();
      await sleep(2100);
      assert(!gl.isContextLost() && kinds.every(kind => {
        return hostState(kind, true);
      }), "恢复后没有继续等待离线模型");
      assert(probe.frames === before && probe.canvasAttempts === calls, "等待期间启动了备用动画");
      await waitFor(() => {
        return both(true);
      }, "加载中恢复上下文后模型未能显示");

      break;
    }
    case "webgl1": {
      await waitFor(() => {
        return both(true);
      }, "仅支持 WebGL 1 时未能绘制模型");

      for (const kind of kinds) {
        const gl = probe.read(kind).context;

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
          const image = document.querySelector(`#${kind} img`);

          return image?.complete && image.naturalWidth > 0 && image.currentSrc.endsWith(".png");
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
      assert(mode !== "missingShader" || probe.missingShaders > 0, "没有模拟着色器资源缺失");
      assert(mode !== "brokenModel" || probe.brokenFiles === 2, "没有模拟两个模型文件损坏");
    }
  }
}

async function exercise(action, pose, facing) {
  try {
    const actions = {
      pose: sample,
      reduced,
      restore: lose.bind(null, true),
      timeout: lose.bind(null, false)
    };

    const run = actions[action] ?? fallback.bind(null, action);

    await run(pose, facing);
    await sleep(35);
    assert(!probe.flashedImage, "宠物加载或恢复时闪现默认图片");

    return {
      frames: probe.frames,
      resources: probe.resources.size,
      ready
    };
  } catch (error) {
    console.error(action, error.message);

    throw error;
  }
}

Object.assign(window, {
  exercise
});
