/**
 * 保持侧栏当前工具可见，协调搜索弹窗的焦点恢复。
 */
import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

interface IFocus {
  remember: () => void;
  restore: () => void;
}

/**
 * 关闭面板后还原焦点。选工具则定位到新入口，未收藏工具对应「搜索工具」。
 * @param ref 侧栏容器引用。
 * @param expanded 工具面板是否展开。
 * @param page 当前页面。
 * @param favorites 当前收藏顺序，包含暂时停用的工具。
 * @returns 管理面板触发位置和焦点恢复的接口。
 */
export default function useSidebarFocus(
    ref: RefObject<HTMLElement | null>,
    expanded: boolean,
    page: TPage,
    favorites: TToolId[]
): IFocus {
  const triggerRef = useRef<HTMLElement | null>(null);

  const restoreRef = useRef(false);

  const previousRef = useRef({
    expanded,
    page: undefined as TPage | undefined,
    favorites
  });

  useLayoutEffect(() => {
    const previous = previousRef.current;

    previousRef.current = {
      expanded,
      page,
      favorites
    };
    const side = ref.current;

    if (!side) {
      return;
    }

    if (expanded) {
      const added = favorites.find(id => {
        return !previous.favorites.includes(id);
      });

      if (added) {
        side.querySelector(`[data-tool="${CSS.escape(added)}"]`)?.scrollIntoView({
          block: "nearest"
        });
      }

      return;
    }

    const current = side.querySelector<HTMLButtonElement>("button[aria-current]");

    if (previous.expanded && restoreRef.current) {
      const target = triggerRef.current;

      const fallback = side.querySelector<HTMLButtonElement>(":scope footer button[aria-haspopup='dialog']");

      // 新收藏可能已把侧栏滚到底部。恢复键盘焦点时让入口一同滚回可视区。
      (target?.isConnected ? target : fallback)?.focus();
    } else if (previous.expanded || previous.page !== page) {
      current?.scrollIntoView({
        block: "nearest"
      });

      if (previous.expanded || (previous.page === "settings" && document.activeElement === document.body)) {
        current?.focus({
          preventScroll: true
        });
      }
    }

    restoreRef.current = false;
    triggerRef.current = null;
  }, [
    ref,
    expanded,
    page,
    favorites
  ]);

  return {
    remember: () => {
      const el = document.activeElement;

      triggerRef.current = el instanceof HTMLElement && el !== document.body ? el : null;
    },
    restore: () => {
      restoreRef.current = true;
    }
  };
}
