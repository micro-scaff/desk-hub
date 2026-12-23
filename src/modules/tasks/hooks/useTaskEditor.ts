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
  preview?: boolean;
}

interface IEditor {
  current?: ITask;
  newFormKey?: string;
  preview: boolean;
  edit: (id: string, preview?: boolean) => void;
  finish: (id: string) => void;
}

/**
 * 管理待办表单以及提醒发起的查看请求，编辑期间推迟外部跳转。
 * @param items 当前已加载的事项。
 * @param busy 是否正在读取或写入列表。
 * @returns 编辑操作和当前表单状态。
 */
export default function useTaskEditor(items: ITask[], busy: boolean): IEditor {
  const [
    selection,
    setSelection
  ] = useState<ISelection>();

  // 新建成功后连同 Markdown 选区、撤销历史与上次上传提示一起重置。
  const [
    newFormKey,
    setNewFormKey
  ] = useState<string>();

  const current = selection?.action === "edit" ? items.find(item => {
    return item.id === selection.id;
  }) : undefined;

  useLayoutEffect(() => {
    if (current || busy) {
      return;
    }

    return window.deskHub.onAgendaOpen("tasks", id => {
      if (items.some(item => {
        return item.id === id;
      })) {
        setSelection({
          id,
          action: "edit",
          preview: true
        });
      }
    });
  }, [
    items,
    busy,
    current
  ]);

  // 按截止时间排序后，新事项可能在可视区域外。仅退出编辑时把键盘焦点交还给列表。
  useLayoutEffect(() => {
    if (!selection || selection.action === "edit") {
      return;
    }

    const row = document.querySelector(`#task-${CSS.escape(selection.id)}`);

    row?.scrollIntoView({
      block: "nearest"
    });

    if (selection.action === "create") {
      document.querySelector<HTMLInputElement>("#task-new-title")?.focus({
        preventScroll: true
      });
    } else {
      const button = row?.querySelector<HTMLButtonElement>(selection.preview ? "[data-preview]" : "[data-edit]")
        ?? row?.querySelector<HTMLButtonElement>("[data-edit]")
        ?? document.querySelector<HTMLInputElement>("#task-new-title");

      button?.focus({
        preventScroll: true
      });
    }
  }, [
    selection
  ]);

  function edit(id: string, preview = false): void {
    setSelection({
      id,
      preview,
      action: "edit"
    });
  }

  function finish(id: string): void {
    if (!current) {
      setNewFormKey(id);
    }

    setSelection({
      id,
      preview: selection?.preview,
      action: current ? "return" : "create"
    });
  }

  return {
    current,
    newFormKey,
    preview: Boolean(selection?.preview),
    edit,
    finish
  };
}
