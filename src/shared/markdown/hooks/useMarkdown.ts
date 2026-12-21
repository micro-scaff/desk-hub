import {
  useRef,
  useState
} from "react";
import type {
  RefObject
} from "react";

import useMarkdownImages from "./useMarkdownImages";

interface IMarkdown {
  text: string;
  setText: (text: string) => void;
  preview: boolean;
  setPreview: (preview: boolean) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  pickerRef: RefObject<HTMLInputElement | null>;
  images: ReturnType<typeof useMarkdownImages>;
  format: (before: string, after: string, placeholder: string) => void;
  disabled: boolean;
}

/** 编辑、预览和读图过程中始终复用同一份原文和选区。 */
export default function useMarkdown(initial: string, previewFirst: boolean, disabled: boolean, onChange?: (value: string) => void): IMarkdown {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [
    preview,
    setPreview
  ] = useState(previewFirst);

  const [
    text,
    setText
  ] = useState(initial);

  const pickerRef = useRef<HTMLInputElement>(null);

  function change(value: string): void {
    setText(value);
    onChange?.(value);
  }

  function replace(value: string, start: number, end: number, selectFrom: number, selectTo: number): void {
    const input = textareaRef.current;

    if (!input) {
      return;
    }

    input.setRangeText(value, start, end, "end");
    change(input.value);
    setPreview(false);

    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + selectFrom, start + selectTo);
    });
  }

  function insert(markdown: string): void {
    const input = textareaRef.current;

    if (!input) {
      return;
    }

    const {
      value
    } = input;

    // 预览时看不见选区，追加图片以免意外覆盖先前选中的文字。
    const start = preview ? value.length : input.selectionStart;

    const end = preview ? value.length : input.selectionEnd;

    const prefix = start && value[start - 1] !== "\n" ? "\n" : "";

    const result = prefix + markdown + (value[end] === "\n" ? "" : "\n");

    replace(result, start, end, result.length, result.length);
  }

  const images = useMarkdownImages({
    textareaRef,
    disabled,
    onInsert: insert
  });

  function format(before: string, after: string, placeholder: string): void {
    const input = textareaRef.current;

    if (!input || disabled || images.busy || preview) {
      return;
    }

    const {
      selectionStart: start, selectionEnd: end, value
    } = input;

    const content = value.slice(start, end) || placeholder;

    const prefix = !after && start && value[start - 1] !== "\n" ? `\n${before}` : before;

    const formatted = after ? content : content.replaceAll("\n", () => {
      return `\n${before}`;
    });

    replace(prefix + formatted + after, start, end, prefix.length, prefix.length + formatted.length);
  }

  return {
    text,
    setText: change,
    preview,
    setPreview,
    textareaRef,
    pickerRef,
    images,
    format,
    disabled: disabled || images.busy
  };
}
