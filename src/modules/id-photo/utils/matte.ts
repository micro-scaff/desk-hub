import {
  canvasBytes,
  decodeImage,
  getCanvasContext
} from "@/shared/utils/image";

export async function separatePortrait(blob: Blob, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const photo = await decodeImage(blob);

  signal.throwIfAborted();
  const bytes = await canvasBytes(photo);

  signal.throwIfAborted();
  const output = await window.deskHub.cutout(bytes);

  signal.throwIfAborted();
  const context = getCanvasContext(photo, {
    willReadFrequently: true
  });

  const mask = await createImageBitmap(new Blob([
    new Uint8Array(output)
  ], {
    type: "image/png"
  }));

  let image: ImageData;

  try {
    signal.throwIfAborted();
    image = context.getImageData(0, 0, photo.width, photo.height);
    context.drawImage(mask, 0, 0, photo.width, photo.height);
  } finally {
    mask.close();
  }

  const matte = context.getImageData(0, 0, photo.width, photo.height);

  let foreground = 0;

  for (let offset = 0; offset < image.data.length; offset += 4) {
    const alpha = Math.min(image.data[offset + 3], matte.data[offset]);

    image.data[offset + 3] = alpha;

    if (alpha > 128) {
      foreground++;
    }
  }

  if (foreground < photo.width * photo.height * 0.005) {
    throw new Error("没有识别到清晰的人像，请换用正面单人照片。");
  }

  context.putImageData(image, 0, 0);

  return photo;
}

export function composite(portrait: HTMLCanvasElement, color: string, format: "png" | "jpg"): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");

  canvas.width = portrait.width;
  canvas.height = portrait.height;
  const context = getCanvasContext(canvas);

  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(portrait, 0, 0);

  return canvasBytes(canvas, format);
}
