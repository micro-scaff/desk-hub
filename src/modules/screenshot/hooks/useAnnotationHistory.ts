import {
  useState
} from "react";

import type {
  IShape
} from "../utils/drawing";

interface IHistory {
  marks: IShape[];
  commit: (mark: IShape) => void;
  undo?: () => void;
  redo?: () => void;
}

export function useAnnotationHistory(): IHistory {
  const [
    marks,
    setMarks
  ] = useState<IShape[]>([]);

  const [
    redo,
    setRedo
  ] = useState<IShape[]>([]);

  function commit(mark: IShape): void {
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
