import {
  useReducer
} from "react";

import {
  annotationHistory
} from "../utils/drawing";
import type {
  TAnnotation
} from "../utils/drawing";

interface IHistory {
  marks: TAnnotation[];
  commit: (mark: TAnnotation) => void;
  clear?: () => void;
  undo?: () => void;
  redo?: () => void;
}

/** 原图和选区由编辑器单独管理，清空、撤销和重做仅影响当前图片的标注。 */
export default function useAnnotationHistory(): IHistory {
  const [
    {
      marks, cleared, redo
    },
    dispatch
  ] = useReducer(annotationHistory, {
    marks: [],
    cleared: [],
    redo: []
  });

  return {
    marks,
    commit: dispatch,
    clear: marks.length > 0 ? () => {
      return dispatch("clear");
    } : undefined,
    undo: marks.length > 0 || cleared.length > 0 ? () => {
      return dispatch("undo");
    } : undefined,
    redo: redo.length > 0 ? () => {
      return dispatch("redo");
    } : undefined
  };
}
