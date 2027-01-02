/** 记录实际渲染与资源回收，并向主图集加载流程注入可重复的故障。 */
import type IAvatarProps from "../../../src/modules/pets/types/avatar/IAvatarProps";
import modelAssets from "../../../src/modules/pets/renderer/assets/modelAssets";
import mount from "./mount";
import recordDraws from "./recordDraws";
import track from "./track";
import type TExercise from "./TExercise";

type TMode = "normal" | Exclude<Parameters<TExercise>[0], "pose" | "reduced" | "restore" | "timeout" | "release">;

type TWebGl = WebGLRenderingContext | WebGL2RenderingContext;

type TRecord = ReturnType<typeof recordDraws>;

const records = new WeakMap<HTMLCanvasElement, TRecord>();

/**
 * 仅在测试页面记录真实绘制和资源释放，模拟设备限制和上下文故障。
 */
const probe = {
  mode: "normal" as TMode,
  frames: 0,
  flashedImage: false,
  canvasAttempts: 0,
  glAttempts: 0,
  failedPrograms: 0,
  brokenFiles: 0,
  pendingAtlases: 0,
  missingAtlases: 0,
  pendingFiles: 0,
  resources: new Map<object, TWebGl>(),
  barrier: Promise.resolve(),

  /**
   * 恢复测试中暂停的资源请求，未设置等待点时抛出错误。
   * @returns {void} 无返回值。
   */
  resume(): void {
    throw new Error("没有等待中的资源请求");
  },

  /**
   * 读取当前挂载的宠物画布绘制记录。
   * @param kind 待检查的宠物种类。
   * @returns 当前画布的采样记录，尚未绘制时返回 undefined。
   */
  read(kind: IAvatarProps["kind"]): TRecord | undefined {
    const canvas = document.querySelector<HTMLCanvasElement>(`#${kind} canvas`);

    return canvas ? records.get(canvas) : undefined;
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
}).observe(mount.container, {
  childList: true,
  subtree: true
});

const fetchAsset = window.fetch.bind(window);

/**
 * 按场景模拟图集清单损坏或加载延迟，其余请求交给浏览器。
 * @param url 资源地址或请求对象。
 * @param options 可选的原始请求配置。
 * @returns 损坏场景下的空清单响应，或浏览器的实际响应。
 */
const fetchWithFaults: typeof window.fetch = async (url, options) => {
  const asset = new URL(url instanceof Request ? url.url : url, document.baseURI);

  if (asset.pathname.endsWith(".json")) {
    if (probe.mode === "brokenModel") {
      probe.brokenFiles++;

      return Response.json({});
    }

    if (probe.mode === "slowLoad") {
      probe.pendingFiles++;
      await probe.barrier;
      probe.pendingFiles--;
    }
  }

  return fetchAsset(url, options);
};

Object.assign(window, {
  fetch: fetchWithFaults
});

const {
  decode
} = HTMLImageElement.prototype;

const rejected = new Set<string>();

// 用实际加载的图集地址注入故障，避免把静态图片或其他格式误当成图集。
const textures = new Set<string>();

for (const kind of mount.kinds) {
  for (const stage of [
    0,
    1,
    2
  ] as const) {
    const {
      texture
    } = modelAssets(kind, stage);

    textures.add(new URL(texture, document.baseURI).href);
  }
}

/**
 * 单次中断每个主图集的解码，允许二维模式重新读取同一份纹理。
 * @returns 注入故障后的原生解码结果。
 */
HTMLImageElement.prototype.decode = async function(this: HTMLImageElement): Promise<void> {
  // eslint-disable-next-line unicorn/no-this-outside-of-class -- 仅拦截图集解码，不改变图片地址和装载方式。
  const url = this.src;

  if (textures.has(url)) {
    if (probe.mode === "missingAtlas" && !rejected.has(url)) {
      rejected.add(url);
      probe.missingAtlases++;

      throw new DOMException("图集解码失败", "EncodingError");
    }

    if (probe.mode === "slowAtlas") {
      probe.pendingAtlases++;
      await probe.barrier;
      probe.pendingAtlases--;
    }
  }

  // eslint-disable-next-line unicorn/no-this-outside-of-class -- 保留原生图片实例。
  return decode.call(this);
};

/**
 * 每当任一宠物完成一帧绘制时更新双宠累计帧数。
 * @returns {void} 无返回值。
 */
function onFrame(): void {
  probe.frames++;
}

/**
 * 在初始化故障场景中记录每次被拦截的 WebGL 程序创建请求。
 * @returns 是否应模拟程序创建失败。
 */
function failProgram(): boolean {
  if (probe.mode !== "initError") {
    return false;
  }

  probe.failedPrograms++;

  return true;
}

HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {

  /**
   * 按场景限制宠物画布可用的渲染引擎，并为首次创建的上下文登记绘制记录。
   * @param getContext 原生上下文获取方法。
   * @param canvas 发起请求的画布。
   * @param args 请求的上下文类型和可选配置。
   * @returns 原生渲染上下文，模拟限制或创建失败时返回 null。
   */
  apply(getContext, canvas: HTMLCanvasElement, args: [string, unknown?]): RenderingContext | null {
    const create = getContext.bind(canvas);

    // PixiJS 会创建未挂载的能力探测画布。只给真实宠物视图注入故障和统计资源。
    if (!canvas.closest("#root [aria-busy]")) {
      return create(...args);
    }

    const [
      name
    ] = args;

    const webgl = name.includes("webgl");

    if (webgl) {
      probe.glAttempts++;
    } else if (name === "2d") {
      probe.canvasAttempts++;
    }

    if (probe.mode === "noCanvas" || (webgl && probe.mode === "noWebGL") || (probe.mode === "webgl1" && name === "webgl2")) {
      return null;
    }

    const context = create(...args);

    if (context && !records.has(canvas)) {
      if ("drawElements" in context) {
        track(context, probe.resources, failProgram);
        records.set(canvas, recordDraws(canvas, {
          context,
          webgl: true
        }, onFrame));
      } else if (context instanceof CanvasRenderingContext2D) {
        records.set(canvas, recordDraws(canvas, {
          context,
          webgl: false
        }, onFrame));
      }
    }

    return context;
  }
});

export default probe;
