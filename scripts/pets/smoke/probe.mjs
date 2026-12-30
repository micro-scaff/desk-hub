/** 仅在测试页面记录真实绘制和资源释放，模拟设备限制和上下文故障。 */
const records = new WeakMap();

const resources = new Map();

const probe = {
  mode: "normal",
  frames: 0,
  flashedImage: false,
  canvasAttempts: 0,
  glAttempts: 0,
  failedPrograms: 0,
  brokenFiles: 0,
  pendingShaders: 0,
  missingShaders: 0,
  resources,
  read(kind) {
    return records.get(document.querySelector(`#${kind} canvas`));
  }
};

// React 可能在两次采样之间挂载并移除默认图片，记录整个加载过程。
new MutationObserver(changes => {
  if (probe.mode !== "noCanvas") {
    for (const change of changes) {
      for (const node of change.addedNodes) {
        if (node instanceof Element && (node.matches("img") || node.querySelector("img"))) {
          probe.flashedImage = true;
        }
      }
    }
  }
}).observe(document.querySelector("#root"), {
  childList: true,
  subtree: true
});

const fetchAsset = window.fetch.bind(window);

Object.assign(window, {
  fetch: async (url, options) => {
    if (String(url).endsWith("/vertshadersrc.vert")) {
      if (probe.mode === "missingShader") {
        probe.missingShaders++;

        return new Response("", {
          status: 404
        });
      }

      if (probe.mode === "slowShader") {
        probe.pendingShaders++;
        await probe.barrier;
        probe.pendingShaders--;
      }
    }

    if (String(url).endsWith(".moc3")) {
      if (probe.mode === "brokenModel") {
        probe.brokenFiles++;

        return new Response(new Uint8Array(8));
      }

      if (probe.mode === "slowLoad") {
        await new Promise(resolve => {
          setTimeout(resolve, 2800);
        });
      }
    }

    return fetchAsset(url, options);
  }
});

function track(gl) {
  for (const type of [
    "Program",
    "Shader",
    "Texture",
    "Framebuffer",
    "Renderbuffer",
    "Buffer"
  ]) {
    const make = `create${type}`;

    const release = `delete${type}`;

    const create = gl[make].bind(gl);

    const dispose = gl[release].bind(gl);

    gl[make] = (...args) => {
      if (type === "Program" && probe.mode === "initError") {
        probe.failedPrograms++;

        return null;
      }

      const resource = create(...args);

      if (resource) {
        resources.set(resource, gl);
      }

      return resource;
    };

    gl[release] = resource => {
      resources.delete(resource);
      dispose(resource);
    };
  }

  gl.canvas.addEventListener("webglcontextlost", () => {
    for (const [
      resource,
      owner
    ] of resources) {
      if (owner === gl) {
        resources.delete(resource);
      }
    }
  });
}

const {
  getContext
} = HTMLCanvasElement.prototype;

HTMLCanvasElement.prototype.getContext = function(name, ...options) {
  const webgl = name.includes("webgl");

  if (webgl) {
    probe.glAttempts++;
  } else if (name === "2d") {
    probe.canvasAttempts++;
  }

  if (probe.mode === "noCanvas" || (webgl && probe.mode === "noWebGL") || (probe.mode === "webgl1" && name === "webgl2")) {
    return null;
  }

  // eslint-disable-next-line unicorn/no-this-outside-of-class -- 原生 getContext 必须绑定对应画布。
  const context = getContext.call(this, name, ...options);

  if (context && !records.has(context.canvas) && (webgl || name === "2d")) {
    if (webgl) {
      track(context);
    }

    const record = {
      context,
      webgl,
      draws: 0,
      frames: 0
    };

    records.set(context.canvas, record);

    // Cubism 每帧同步绘制多个网格，同一轮提交结束后按画布计一帧。
    const method = webgl ? "drawElements" : "clearRect";

    const draw = context[method].bind(context);

    let pending = false;

    context[method] = (...args) => {
      draw(...args);

      record.draws++;

      if (record.draws === 1) {
        record.busy = context.canvas.parentElement?.getAttribute("aria-busy") === "true";
      }

      if (!pending) {
        pending = true;
        queueMicrotask(() => {
          pending = false;
          probe.frames++;
          record.frames++;
        });
      }
    };
  }

  return context;
};

export default probe;
