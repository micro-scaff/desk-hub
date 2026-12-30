import {
  useState
} from "react";

import type {
  IOfficeJob
} from "@/shared/office/types";

/**
 * 按文件编号保留当前操作的编辑内容，移出队列时同步释放。
 * @param documents 文件队列和当前选择。
 * @param initial 新文件的初始值。
 * @returns 当前文件的值、更新方法和合并导出时各文件的设置。
 */
export default function useDocumentState<T>(documents: IOfficeJob, initial: T): [T, (value: T) => void, ReadonlyMap<string, T>] {
  const {
    items, current
  } = documents;

  const [
    state,
    setState
  ] = useState(() => {
    return {
      items,
      values: new Map<string, T>()
    };
  });

  if (state.items !== items) {
    const ids = new Set(items.map(item => {
      return item.id;
    }));

    const values = new Map([
      ...state.values
    ].filter(([
      id
    ]) => {
      return ids.has(id);
    }));

    setState({
      items,
      values
    });
  }

  function update(value: T): void {
    if (current) {
      setState(previous => {
        return {
          items: previous.items,
          values: new Map(previous.values).set(current.id, value)
        };
      });
    }
  }

  return [
    current ? state.values.get(current.id) ?? initial : initial,
    update,
    state.values
  ];
}
