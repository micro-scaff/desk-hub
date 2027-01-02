/** 准备二维网格绘制会话的纹理和像素缓冲区。 */
import type IAvatarProps from "../../avatar/IAvatarProps";
import raster from "./raster";

interface ISource<K extends string> {
  texture: string;
  vertices: Float32Array;
  indices: Uint16Array;
  advance: (input: IAvatarProps<K>, delta: number) => void;
}

interface ISession<K extends string> {
  paint: (canvas: HTMLCanvasElement, input: IAvatarProps<K>, delta: number, size: number) => void;
}

/**
 * 解码轻量图集并预分配光栅化状态，尺寸不变时只更新像素。
 * @param source 由宿主提供的图集和动作驱动。
 * @returns 可绑定至任意二维画布的独立绘制会话。
 */
export default async function prepare<K extends string>(source: ISource<K>): Promise<ISession<K>> {
  const image = new Image();

  image.src = source.texture;
  await image.decode();
  const staging = document.createElement("canvas");

  staging.width = image.naturalWidth;
  staging.height = image.naturalHeight;
  const temporary = staging.getContext("2d", {
    willReadFrequently: true
  });

  if (!temporary) {
    throw new Error("无法解码分层图集");
  }

  temporary.drawImage(image, 0, 0);
  const render = raster(source, temporary.getImageData(0, 0, staging.width, staging.height));

  staging.width = 0;
  staging.height = 0;
  let output: ImageData | undefined;

  return {
    paint(canvas, input, delta, size) {
      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("无法创建二维画布");
      }

      if (output?.width !== size) {
        canvas.width = size;
        canvas.height = size;
        output = context.createImageData(size, size);
      }

      source.advance(input, delta);
      render(output.data, size);
      context.putImageData(output, 0, 0);
    }
  };
}
