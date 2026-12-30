import type TAnnotation from "./TAnnotation";
import paint from "./paint";

interface IScene {
  image: CanvasImageSource;
  marks: TAnnotation[];
  canvas: HTMLCanvasElement;
}

/**
 * 已有画面与标注前缀一致时只绘制新增标注，撤销、换图或替换历史时从底图重建。
 * @param context 承载完整合成图的绘图上下文。
 * @param image 未添加标注的底图。
 * @param marks 本次应显示的完整标注列表。
 * @param previous 上次绘制的场景，用于判断能否追加绘制。
 * @returns 本次绘制的场景，供下一次更新时复用。
 */
export default function paintCommitted(context: CanvasRenderingContext2D, image: CanvasImageSource, marks: TAnnotation[], previous?: IScene): IScene {
  const {
    canvas
  } = context;

  const append =
    previous &&
    previous.canvas === canvas &&
    previous.image === image &&
    previous.marks.length <= marks.length &&
    previous.marks.every((mark, index) => {
      return marks[index] === mark;
    });

  if (!append) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0);
  }

  for (let i = append ? previous.marks.length : 0; i < marks.length; i++) {
    paint(context, marks[i], canvas, image);
  }

  return {
    image,
    canvas,
    marks
  };
}
