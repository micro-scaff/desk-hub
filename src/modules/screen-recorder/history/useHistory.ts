import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";

import t from "@/i18";

import type {
  IRecording
} from "../types";
import type IHistoryState from "./IHistoryState";
import type IHistoryView from "./IHistoryView";
import visibleRecordings from "./visibleRecordings";

/**
 * 管理历史加载、筛选和弹窗，恢复从编辑器返回时的滚动位置和焦点。
 * @param initial 进入历史页时的偏好和编辑来源行。
 * @returns 可见记录、当前交互状态和列表操作。
 */
export default function useHistory(initial: IHistoryView): IHistoryState {
  const [
    items,
    setItems
  ] = useState<IRecording[]>([]);

  const [
    state,
    setState
  ] = useState<IHistoryState["state"]>("loading");

  const [
    revision,
    setRevision
  ] = useState(0);

  const [
    view,
    setView
  ] = useState(initial);

  const [
    modal,
    setModal
  ] = useState<IHistoryState["modal"]>();

  const [
    notice,
    setNotice
  ] = useState("");

  const listRef = useRef<HTMLDivElement>(null);

  const focusRef = useRef(initial.resume);

  const visible = useMemo(() => {
    return visibleRecordings(items, view);
  }, [
    items,
    view
  ]);

  useEffect(() => {
    let valid = true;

    void window.deskHub.recorder.history().then(result => {
      if (!valid) {
        return;
      }

      setItems(result);
      setState("ready");
    }).catch(() => {
      if (valid) {
        setState("failed");
      }
    });

    return () => {
      valid = false;
    };
  }, [
    revision
  ]);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => {
      setNotice("");
    }, 2500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    notice
  ]);

  useLayoutEffect(() => {
    const list = listRef.current;

    const focus = focusRef.current;

    if (list && focus && state === "ready") {
      list.scrollTop = focus.offset;
      const button = list.querySelector<HTMLButtonElement>(`[data-edit="${CSS.escape(focus.id)}"]`);

      button?.focus({
        preventScroll: true
      });
      button?.scrollIntoView({
        block: "nearest"
      });
      focusRef.current = undefined;
    }
  }, [
    visible,
    state
  ]);

  function change(patch: Partial<IHistoryView>): void {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }

    setView({
      ...view,
      ...patch,
      resume: undefined
    });
  }

  function removed(item: IRecording): void {
    const index = visible.indexOf(item);

    const next = visible[index + 1] ?? visible[index - 1];

    if (next) {
      focusRef.current = {
        id: next.id,
        offset: listRef.current?.scrollTop ?? 0
      };
    }

    setItems(items.filter(record => {
      return record.id !== item.id;
    }));
    setNotice(t("recorder:historyRemoved", {
      name: item.name
    }));
    setModal(undefined);
  }

  return {
    view,
    listRef,
    visible,
    state,
    notice,
    modal,
    change,
    removed,
    empty: items.length === 0,
    reload() {
      setState("loading");
      setRevision(revision + 1);
    },
    show(item: IRecording, deleting: boolean) {
      setModal({
        item,
        deleting
      });
    },
    close() {
      setModal(undefined);
    }
  };
}
