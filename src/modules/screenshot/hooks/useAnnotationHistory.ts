import {
  useState
} from "react";

import type {
  TAnnotation
} from "../utils/drawing";

interface IHistory {
  marks: TAnnotation[];
  commit: (mark: TAnnotation) => void;
  undo?: () => void;
  redo?: () => void;
}

/** 分开保存已提交和已撤销的标注，新增标注后清空重做栈。 */
export default function useAnnotationHistory(): IHistory {
  const [
    marks,
    setMarks
  ] = useState<TAnnotation[]>([]);

  const [
    redo,
    setRedo
  ] = useState<TAnnotation[]>([]);

  function commit(mark: TAnnotation): void {
    setMarks([
      ...marks,
      mark
    ]);
    setRedo([]);
  }

  function undoMark(): void {
    setRedo([
      ...redo,
      marks[marks.length - 1]
    ]);
    setMarks(marks.slice(0, -1));
  }

  function redoMark(): void {
    setMarks([
      ...marks,
      redo[redo.length - 1]
    ]);
    setRedo(redo.slice(0, -1));
  }

  return {
    marks,
    commit,
    undo: marks.length > 0 ? undoMark : undefined,
    redo: redo.length > 0 ? redoMark : undefined
  };
}
