import type TAnnotation from "./TAnnotation";

type TStep = TAnnotation | "clear";

interface IHistory {
  marks: TAnnotation[];
  cleared: TAnnotation[][];
  redo: TStep[];
}

/** 每次清空只保留当时的标注列表引用，撤销时整组恢复，无需存储截图或复制笔迹。 */
export default function annotationHistory(state: IHistory, action: TStep | "undo" | "redo"): IHistory {
  const {
    marks, cleared, redo
  } = state;

  if (action === "undo") {
    const last = marks.at(-1);

    if (last) {
      return {
        marks: marks.slice(0, -1),
        cleared,
        redo: [
          ...redo,
          last
        ]
      };
    }

    // 后续新增的标注都已撤销，下一步才跨过上一次清空。
    const previous = cleared.at(-1);

    if (!previous) {
      return state;
    }

    return {
      marks: previous,
      cleared: cleared.slice(0, -1),
      redo: [
        ...redo,
        "clear"
      ]
    };
  }

  const step = action === "redo" ? redo.at(-1) : action;

  if (!step || (step === "clear" && marks.length === 0)) {
    return state;
  }

  // 新操作会取代已撤销的分支，重做则只消费栈顶的一步。
  const remaining = action === "redo" ? redo.slice(0, -1) : [];

  if (step === "clear") {
    return {
      marks: [],
      cleared: [
        ...cleared,
        marks
      ],
      redo: remaining
    };
  }

  return {
    marks: [
      ...marks,
      step
    ],
    cleared,
    redo: remaining
  };
}
