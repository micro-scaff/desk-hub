import type {
  InferenceSession,
  Tensor
} from "onnxruntime-node";

interface IModel {
  session: InferenceSession;
  Tensor: typeof Tensor;
}

interface IRuntime {
  api: typeof import("onnxruntime-web");
  options: InferenceSession.SessionOptions;
}

function supportsNative(): boolean {
  if (import.meta.env?.MODE === "win7" || (process.platform === "win32" && process.arch === "ia32")) {
    return false;
  }

  // Electron 的最低版本为 macOS 12，随包的 ONNX Runtime 1.23.2 原生库以 13.4 为最低目标。
  if (process.platform === "darwin" && typeof process.getSystemVersion === "function") {
    const [
      major,
      minor = 0
    ] = process.getSystemVersion().split(".").map(Number);

    return major > 13 || (major === 13 && minor >= 4);
  }

  return true;
}

async function loadRuntime(): Promise<IRuntime> {
  if (supportsNative()) {
    try {
      return {
        api: await import("onnxruntime-node"),
        options: {
          intraOpNumThreads: 2
        }
      };
    } catch (error) {
      console.warn("无法加载原生推理库，改用本地 WASM。", error);
    }
  }

  const api = await import("onnxruntime-web");

  api.env.wasm.numThreads = 1;

  return {
    api,
    options: {
      executionProviders: [
        "wasm"
      ]
    }
  };
}

// 两个工具在同一进程中共用运行时和模型，同时请求时只初始化一次。
const cache: {
  runtime?: Promise<IRuntime>;
  sessions: Map<string, Promise<IModel>>;
} = {
  sessions: new Map()
};

async function createModel(path: string): Promise<IModel> {
  cache.runtime ??= loadRuntime().catch(error => {
    cache.runtime = undefined;

    throw error;
  });

  const {
    api, options
  } = await cache.runtime;

  // 回退只处理原生库导入错误，模型损坏或加载失败时保留原始错误。
  return {
    session: await api.InferenceSession.create(path, options),
    Tensor: api.Tensor
  };
}

function loadModel(path: string): Promise<IModel> {
  const existing = cache.sessions.get(path);

  if (existing) {
    return existing;
  }

  const pending = createModel(path).catch(error => {

    // 失败的任务不能复用，下次请求需要重新加载。
    cache.sessions.delete(path);

    throw error;
  });

  cache.sessions.set(path, pending);

  return pending;
}

interface IImageInput {
  data: Uint8Array;
  info: {
    width: number;
    height: number;
  };
}

interface INormalization {
  order: "rgb" | "bgr";
  mean?: [number, number, number];
  std?: [number, number, number];
}

/**
 * 把 Sharp 逐像素交错存储的 RGB 转为模型需要的「批次、通道、高、宽」布局。
 * @param path 本地模型文件路径。
 * @param image 包含尺寸和交错 RGB 字节的图像。
 * @param normalization 模型所需的通道顺序、均值和标准差。
 * @returns 模型首个输出张量的单精度浮点数据。
 */
export async function inferImage(path: string, image: IImageInput, normalization: INormalization): Promise<Float32Array> {
  const {
    session, Tensor
  } = await loadModel(path);

  const {
    width, height
  } = image.info;

  const pixels = width * height;

  const values = new Float32Array(pixels * 3);

  for (let channel = 0; channel < 3; channel++) {

    // 模型的通道顺序可能不同，按目标通道选取原图数据，再应用对应的均值和标准差。
    const offset = normalization.order === "rgb" ? channel : 2 - channel;

    const mean = normalization.mean?.[channel] ?? 0.5;

    const std = normalization.std?.[channel] ?? 0.5;

    for (let index = 0; index < pixels; index++) {
      values[channel * pixels + index] = (image.data[index * 3 + offset] / 255 - mean) / std;
    }
  }

  const input = new Tensor("float32", values, [
    1,
    3,
    height,
    width
  ]);

  const result = await session.run({
    [session.inputNames[0]]: input
  });

  const output = result[session.outputNames[0]].data;

  if (!(output instanceof Float32Array)) {
    throw new TypeError("模型输出格式错误");
  }

  return output;
}
