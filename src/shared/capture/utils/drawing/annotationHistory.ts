import type TAnnotation from "./TAnnotation";

interface IHistory {
  marks: TAnnotation[];
  past?: TAnnotation[][];
  redo: TAnnotation[][];
}

type TAction = TAnnotation | TAnnotation[] | "clear" | "undo" | "redo";

/**
 * 按手势更新标注历史，版本之间共享未改动的标注与图片资源。
 * @param state 当前标注、已保存的历史版本和重做栈。
 * @param action 要追加的单个标注、替换后的完整列表或清空、撤销、重做命令。
 * @returns 更新后的历史状态，内容没有变化时返回原状态。
 */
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
