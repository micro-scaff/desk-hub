const cache: { context?: CanvasRenderingContext2D | null } = {};

/** 仅取一个原图像素，不读贴图的棋盘格、工具条或窗口透明度。 */
export default function samplePin(image: HTMLImageElement, left: number, top: number): string | undefined {
  const bounds = image.getBoundingClientRect();

  if (!image.naturalWidth || left < bounds.x || top < bounds.y || left >= bounds.right || top >= bounds.bottom) {
    return;
  }

  if (!cache.context) {
    const canvas = document.createElement("canvas");

    canvas.width = 1;
    canvas.height = 1;
    cache.context = canvas.getContext("2d", {
      willReadFrequently: true
    });
  }

  const {
    context
  } = cache;

  if (!context) {
    return;
  }

  const x = Math.floor(((left - bounds.x) * image.naturalWidth) / bounds.width);

  const y = Math.floor(((top - bounds.y) * image.naturalHeight) / bounds.height);

  context.clearRect(0, 0, 1, 1);
  context.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
  const {
    data
  } = context.getImageData(0, 0, 1, 1);

  return `#${Array.from(data, n => {
    return n.toString(16).padStart(2, "0");
  }).join("")}`;
}
