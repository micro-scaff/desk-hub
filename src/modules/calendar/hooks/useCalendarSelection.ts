import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  RefObject
} from "react";

import type {
  IEditor
} from "../types";

interface ISelection {
  selected: string;
  editor?: IEditor;
  wide: boolean;
  setWide: (value: boolean) => void;
  createRef: RefObject<HTMLButtonElement | null>;
  open: (editor: IEditor) => void;
  close: (savedDate?: string) => void;
  selectDate: (key: string) => void;
}

export default function useCalendarSelection(today: string): ISelection {
  const [
    pickedDate,
    setPickedDate
  ] = useState<string>();

  const [
    editor,
    setEditor
  ] = useState<IEditor>();

  const [
    wide,
    setWide
  ] = useState(false);

  const createRef = useRef<HTMLButtonElement>(null);

  const editingRef = useRef(false);

  useLayoutEffect(() => {
    if (!editor && editingRef.current) {
      createRef.current?.focus();
    }

    editingRef.current = Boolean(editor);
  }, [
    editor
  ]);

  // 编辑期间月历只更新草稿日期。取消后恢复先前浏览的日期。
  const selected = editor?.item.date ?? pickedDate ?? today;

  function selectDate(key: string): void {
    if (editor) {
      setEditor({
        ...editor,
        item: {
          ...editor.item,
          date: key
        }
      });
    } else {
      setPickedDate(key === today ? undefined : key);
    }
  }

  function close(savedDate?: string): void {
    if (savedDate) {
      setPickedDate(savedDate === today ? undefined : savedDate);
    }

    setWide(false);
    setEditor(undefined);
  }

  return {
    selected,
    selectDate,
    editor,
    wide,
    setWide,
    open: setEditor,
    close,
    createRef
  };
}
