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

/** 关面板后再还原焦点。选工具则定位到新入口，未收藏工具对应「全部」。 */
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

      const fallback = side.querySelector<HTMLButtonElement>("button[aria-keyshortcuts]");

      (target?.isConnected ? target : fallback)?.focus({
        preventScroll: true
      });
    } else if (previous.expanded || previous.page !== page) {
      current?.scrollIntoView({
        block: "nearest"
      });

      if (previous.expanded) {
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
