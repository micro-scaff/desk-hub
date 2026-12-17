import {
  useLayoutEffect,
  useState
} from "react";

import type {
  ITask
} from "../types";

interface ISelection {
  id: string;
  action: "edit" | "return" | "create";
}

interface IEditor {
  current?: ITask;
  edit: (id: string) => void;
  finish: (id: string) => void;
}

export default function useTaskEditor(items: ITask[]): IEditor {
  const [
    selection,
    setSelection
  ] = useState<ISelection>();

  const current = selection?.action === "edit" ? items.find(item => {
    return item.id === selection.id;
  }) : undefined;

  // 按截止时间排序后，新事项可能在可视区域外。仅退出编辑时把键盘焦点交还给列表。
  useLayoutEffect(() => {
    if (!selection || selection.action === "edit") {
      return;
    }

    const row = document.querySelector(`#task-${CSS.escape(selection.id)}`);

    row?.scrollIntoView({
      block: "nearest"
    });

    if (selection.action === "return") {
      const button = row?.querySelector("button") ?? document.querySelector<HTMLInputElement>("#task-new-title");

      button?.focus({
        preventScroll: true
      });
    }
  }, [
    selection
  ]);

  function edit(id: string): void {
    setSelection({
      id,
      action: "edit"
    });
  }

  function finish(id: string): void {
    setSelection({
      id,
      action: current ? "return" : "create"
    });
  }

  return {
    current,
    edit,
    finish
  };
}
