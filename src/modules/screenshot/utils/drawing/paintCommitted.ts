import type TAnnotation from "./TAnnotation";
import paint from "./paint";

interface IScene {
  image: CanvasImageSource;
  marks: TAnnotation[];
  canvas: HTMLCanvasElement;
}

/** 只向已合成的原图追加新标注，撤销、替换历史或换图时才从底图重建。 */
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
