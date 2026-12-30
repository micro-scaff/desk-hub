import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import guardGuideKeys from "./guardGuideKeys";

interface IFocus {
  dialogRef: RefObject<HTMLDialogElement | null>;
  primaryRef: RefObject<HTMLButtonElement | null>;
  retryRef: RefObject<HTMLButtonElement | null>;
}

/**
 * 用原生模态框锁定背景并在关闭时还原焦点，保存失败后将焦点移至重试。
 * @param index 当前步骤序号。
 * @param error 是否可重试上次操作。
 * @returns 对话框和焦点目标的引用。
 */
export default function useGuideModal(index: number, error: boolean): IFocus {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const primaryRef = useRef<HTMLButtonElement>(null);

  const retryRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const modal = dialogRef.current;

    if (!modal) {
      return;
    }

    const guard = (event: KeyboardEvent): void => {
      guardGuideKeys(modal, event);
    };

    modal.showModal();
    window.addEventListener("keydown", guard, {
      capture: true
    });
    window.addEventListener("keyup", guard, {
      capture: true
    });

    return () => {
      window.removeEventListener("keydown", guard, true);
      window.removeEventListener("keyup", guard, true);
      modal.close();
    };
  }, []);

  useLayoutEffect(() => {
    if (error) {
      retryRef.current?.focus();
    } else if (!index || !dialogRef.current?.contains(document.activeElement)) {
      primaryRef.current?.focus();
    }
  }, [
    index,
    error
  ]);

  return {
    dialogRef,
    primaryRef,
    retryRef
  };
}
