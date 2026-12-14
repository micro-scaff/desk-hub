import {
  InferenceSession,
  Tensor
} from "onnxruntime-node";

// 缓存加载中的任务，避免多个请求同时初始化同一份模型。
const sessions = new Map<string, Promise<InferenceSession>>();

function loadModel(path: string): Promise<InferenceSession> {
  const existing = sessions.get(path);

  if (existing) {
    return existing;
  }

  const pending = InferenceSession.create(path, {
    intraOpNumThreads: 2
  }).catch(error => {

    // 失败的任务不能复用，下次请求需要重新加载。
    sessions.delete(path);

    throw error;
  });

  sessions.set(path, pending);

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

/** 把 Sharp 逐像素交错存储的 RGB 转为模型需要的「批次、通道、高、宽」布局。 */
export async function inferImage(path: string, image: IImageInput, normalization: INormalization): Promise<Float32Array> {
  const session = await loadModel(path);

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
