import type TAnnotation from "./TAnnotation";

interface IHistory {
  marks: TAnnotation[];
  past?: TAnnotation[][];
  redo: TAnnotation[][];
}

type TAction = TAnnotation | TAnnotation[] | "clear" | "undo" | "redo";

/** 不可变对象使各版本共享未改动的标注和图像资源，一次手势只提交一版。 */
export default function annotationHistory(state: IHistory, action: TAction): IHistory {
  const {
    marks, past = [], redo
  } = state;

  if (action === "undo") {
    const previous = past.at(-1);

    return previous
      ? {
        marks: previous,
        past: past.slice(0, -1),
        redo: [
          ...redo,
          marks
        ]
      }
      : state;
  }

  let next: TAnnotation[] | undefined;

  if (action === "clear") {
    next = [];
  } else if (action === "redo") {
    next = redo.at(-1);
  } else {
    next = Array.isArray(action) ? action : [
      ...marks,
      action
    ];
  }

  if (
    !next ||
    (next.length === marks.length &&
      next.every((mark, i) => {
        return mark === marks[i];
      }))
  ) {
    return state;
  }

  return {
    marks: next,
    past: [
      ...past.slice(-149),
      marks
    ],
    redo: action === "redo" ? redo.slice(0, -1) : []
  };
}
