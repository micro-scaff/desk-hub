import {
  useState
} from "react";

import t from "@/i18";
import toolDrafts from "@/shared/utils/toolDrafts";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type IPreviewProps from "./IPreviewProps";

interface ISelection {
  changes: TTransferKey[];
  selected: TTransferKey[];
  warning: string;
  toggle: (key: TTransferKey) => void;
  confirm: () => void;
}

/**
 * 只选择有变化的分类，确认时重新检查即将被重载或停用的工具。
 * @param props 预览统计与提交回调。
 * @returns 可选分类、当前选择和确认前的草稿保护提示。
 */
export default function useImportSelection(props: IPreviewProps): ISelection {
  const {
    file, apply
  } = props;

  const changes = file.items.filter(item => {
    return item.total > 0 && item.added + item.updated + (item.images ?? 0) > 0;
  }).map(item => {
    return item.key;
  });

  const [
    selected,
    setSelected
  ] = useState(changes);

  const [
    warning,
    setWarning
  ] = useState("");

  function confirm(): void {
    const affected = toolDrafts.affected(selected, selected.includes("settings") ? file.disabledTools : undefined);

    if (affected) {
      setWarning(t("common:draftBeforeImport", {
        tool: t(`tools:${affected}`)
      }));

      return;
    }

    void apply(selected);
  }

  function toggle(key: TTransferKey): void {
    setWarning("");
    setSelected(selected.includes(key) ? selected.filter(id => {
      return key !== id;
    }) : [
      ...selected,
      key
    ]);
  }

  return {
    changes,
    selected,
    warning,
    toggle,
    confirm
  };
}
