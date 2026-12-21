import {
  canvasBytes,
  createSurface
} from "@/shared/utils/image";

export default async function createWhiteboard(width: number, height: number, color?: string): Promise<Blob> {
  const canvas = createSurface(width, height, color);

  try {
    const data = await canvasBytes(canvas);

    return new Blob([
      new Uint8Array(data)
    ], {
      type: "image/png"
    });
  } finally {
    canvas.width = 0;
  }
}
