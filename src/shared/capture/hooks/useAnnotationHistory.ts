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
  replace: (marks: TAnnotation[]) => void;
  clear?: () => void;
  undo?: () => void;
  redo?: () => void;
}

function identify(mark: TAnnotation): TAnnotation {
  return {
    ...mark,
    id: crypto.randomUUID()
  };
}

/**
 * 记录标注列表的变更并维护撤销与重做历史。
 * @param initial 初次载入的标注列表，默认空列表。
 * @returns 当前标注、历史状态和编辑操作。
 */
export default function useAnnotationHistory(initial: TAnnotation[] = []): IHistory {
  const [
    {
      marks, past, redo
    },
    dispatch
  ] = useReducer(annotationHistory, initial, items => {
    return {
      marks: items.map(item => {
        return identify(item);
      }),
      past: [],
      redo: []
    };
  });

  return {
    marks,
    commit: mark => {
      return dispatch(identify(mark));
    },
    replace: dispatch,
    clear:
      marks.length > 0
        ? () => {
          return dispatch("clear");
        }
        : undefined,
    undo: past?.length
      ? () => {
        return dispatch("undo");
      }
      : undefined,
    redo:
      redo.length > 0
        ? () => {
          return dispatch("redo");
        }
        : undefined
  };
}
