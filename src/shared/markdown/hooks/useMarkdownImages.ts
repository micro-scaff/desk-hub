import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  ClipboardEventHandler,
  DragEventHandler,
  RefObject
} from "react";

import importMarkdownImages from "../services/importMarkdownImages";

interface IOptions {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onInsert: (markdown: string) => void;
  disabled: boolean;
}

interface IImages {
  busy: boolean;
  error: string;
  dismiss: () => void;
  dragging: boolean;
  onFiles: (files: FileList | null) => void;
  onPaste: ClipboardEventHandler<HTMLDivElement>;
  onDragOver: DragEventHandler<HTMLDivElement>;
  onDragLeave: DragEventHandler<HTMLDivElement>;
  onDrop: DragEventHandler<HTMLDivElement>;
}

/**
 * 管理编辑器的图片导入批次，在组件卸载后停止读取和插入。
 * @param props 图片插入目标及交互状态。
 * @param props.textareaRef 接收图片标记的正文输入框引用。
 * @param props.onInsert 将成功导入的图片标记插入正文。
 * @param props.disabled 是否暂停接收新图片。
 * @returns 导入和拖动状态、错误提示以及文件选择、粘贴和拖放处理方法。
 */
export default function useMarkdownImages({
  textareaRef, onInsert, disabled
}: IOptions): IImages {
  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    error,
    setError
  ] = useState("");

  const [
    dragging,
    setDragging
  ] = useState(false);

  const taskRef = useRef<AbortController | null>(null);

  const insertRef = useRef(onInsert);

  useLayoutEffect(() => {
    insertRef.current = onInsert;
  }, [
    onInsert
  ]);

  useLayoutEffect(() => {
    return () => {
      taskRef.current?.abort();
    };
  }, []);

  async function onFiles(files: FileList | null): Promise<void> {
    if (!files?.length || disabled || taskRef.current) {
      return;
    }

    const task = new AbortController();

    taskRef.current = task;
    setBusy(true);
    setError("");
    setDragging(false);

    try {

      // 原生粘贴和拖放事件结束后 FileList 会失效，必须在第一次等待前复制。
      const result = await importMarkdownImages([
        ...files
      ], window.deskHub.markdown.saveImage, task.signal);

      if (!task.signal.aborted) {
        setError(result.error);

        if (result.markdown) {
          insertRef.current(result.markdown);
        }
      }
    } finally {
      taskRef.current = null;

      if (!task.signal.aborted) {
        setBusy(false);
      }
    }
  }

  return {
    busy,
    error,
    dismiss() {
      setError("");
    },
    dragging: dragging && !disabled && !busy,
    onFiles,
    onPaste(event) {
      const {
        target
      } = event;

      // 保留工具栏中其他输入框及正文纯文本的原生粘贴行为。
      if (event.defaultPrevented || (target !== textareaRef.current && target instanceof HTMLElement
        && target.matches("input, textarea, [contenteditable=true]"))) {
        return;
      }

      const {
        files
      } = event.clipboardData;

      const hasImage = [
        ...files
      ].some(file => {
        return file.type.startsWith("image/") || (/\.(?:png|jpe?g|webp)$/iu).test(file.name);
      });

      if (!hasImage) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      void onFiles(files);
    },
    onDragOver(event) {
      if (event.defaultPrevented || !event.dataTransfer.types.includes("Files")) {
        return;
      }

      event.preventDefault();
      const accept = !disabled && !taskRef.current;

      event.dataTransfer.dropEffect = accept ? "copy" : "none";
      setDragging(accept);
    },
    onDragLeave(event) {
      if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
        setDragging(false);
      }
    },
    onDrop(event) {
      setDragging(false);

      if (event.defaultPrevented || event.dataTransfer.files.length === 0) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      void onFiles(event.dataTransfer.files);
    }
  };
}
