import type IScanOptions from "../types/IScanOptions";
import findPaper from "../utils/findPaper";
import rectify from "../utils/rectify";
import enhance from "../utils/enhance";
import binarize from "../utils/binarize";
import skewAngle from "../utils/skewAngle";

interface IRequest {
  file: Blob;
  edge: number;
  options: IScanOptions | null;
}

async function read(file: Blob, edge: number): Promise<ImageData> {
  const source = await createImageBitmap(file).catch(() => {
    throw new Error("无法打开图片，请使用 PNG、JPEG 或 WebP 文件。");
  });

  try {
    const {
      width, height
    } = source;

    if (width * height > 40_000_000 || Math.max(width, height) > 16_384) {
      throw new Error("图片分辨率过高，请先缩小图片。");
    }

    const scale = Math.min(1, edge / Math.max(width, height));

    const canvas = new OffscreenCanvas(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));

    const context = canvas.getContext("2d", {
      willReadFrequently: true
    });

    if (!context) {
      throw new Error("无法读取图片，请缩小图片后重试。");
    }

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);

    canvas.width = 0;

    return pixels;
  } finally {
    source.close();
  }
}

async function rotate(image: ImageData, degrees: number, edge: number, mono: boolean): Promise<ImageBitmap> {
  const {
    width, height
  } = image;

  const radians = Math.PI * degrees / 180;

  const sine = Math.abs(Math.sin(radians));

  const cosine = Math.abs(Math.cos(radians));

  const w = Math.ceil(width * cosine + height * sine - 1e-8);

  const h = Math.ceil(height * cosine + width * sine - 1e-8);

  // 完整保留纠偏后的外接框，大图只在超出画布安全上限时等比缩小。
  const scale = Math.min(1, edge / Math.max(w, h), Math.sqrt(40_000_000 / (w * h)));

  if (degrees === 0 && scale === 1) {
    if (mono) {
      binarize(image);
    }

    return createImageBitmap(image);
  }

  const bitmap = await createImageBitmap(image);

  try {
    const canvas = new OffscreenCanvas(Math.max(1, Math.floor(w * scale)), Math.max(1, Math.floor(h * scale)));

    const context = canvas.getContext("2d", {
      willReadFrequently: mono
    });

    if (!context) {
      throw new Error("无法旋转图片，请缩小图片后重试。");
    }

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.translate(canvas.width / 2, canvas.height / 2);
    context.scale(scale, scale);
    context.rotate(radians);
    context.drawImage(bitmap, -width / 2, -height / 2);

    if (mono) {

      // 对旋转插值和纸张边缘的抗锯齿一并二值化。分块读取，避免再分配整张大图。
      const rows = Math.max(1, Math.floor(1_048_576 / canvas.width));

      for (let y = 0; y < canvas.height; y += rows) {
        const strip = context.getImageData(0, y, canvas.width, Math.min(rows, canvas.height - y));

        binarize(strip);
        context.putImageData(strip, 0, y);
      }
    }

    return canvas.transferToImageBitmap();
  } finally {
    bitmap.close();
  }
}

async function run({
  file, edge, options
}: IRequest): Promise<void> {
  const input = await read(file, edge);

  if (!options) {
    postMessage({
      result: findPaper(input)
    });

    return;
  }

  const image = rectify(input, options);

  enhance(image, options);
  const correction = options.auto ? skewAngle(image, options.turns) : 0;

  const degrees = options.turns * 90 + options.angle + correction;

  const result = await rotate(image, degrees, edge, options.mode === "mono");

  postMessage({
    result
  }, {
    transfer: [
      result
    ]
  });
}

addEventListener("message", (event: MessageEvent<IRequest>) => {
  run(event.data).catch((error: unknown) => {
    postMessage({
      error: error instanceof Error ? error.message : "无法生成扫描件。"
    });
  });
});
