import {
  useEffectEvent,
  useLayoutEffect,
  useRef
} from "react";
import type {
  ReactNode,
  RefObject
} from "react";
import {
  createPortal
} from "react-dom";

import positionPanel from "./positionPanel";
import styles from "./FloatingPanel.module.css";

interface IProps {
  anchor: RefObject<HTMLButtonElement | null>;
  id: string;
  label: string;
  close: () => void;
  children: ReactNode;
  className?: string;
  list?: boolean;
  alignParent?: boolean;
  limit?: number;
}

/** 共享非模态浮层。在弹窗内挂载到最近的对话框，以保留原有焦点范围。 */
export default function FloatingPanel({
  anchor, id, label, children, close, className = "", list = false, alignParent = false, limit = 400
}: IProps): React.JSX.Element {
  const ref = useRef<HTMLElement>(null);

  const dismiss = useEffectEvent(close);

  useLayoutEffect(() => {
    const button = anchor.current;

    const panel = ref.current;

    if (!button || !panel) {
      return;
    }

    function place(): void {
      if (!button?.offsetWidth || !panel || button.disabled) {
        dismiss();

        return;
      }

      positionPanel(button, panel, alignParent);
    }

    function outside(event: Event): void {
      if (event.target instanceof Node && !panel?.contains(event.target) && !button?.contains(event.target)) {
        dismiss();
      }
    }

    place();
    const size = new ResizeObserver(place);

    const visibility = new IntersectionObserver(entries => {
      if (entries.every(item => {
        return !item.isIntersecting;
      })) {
        dismiss();
      }
    });

    size.observe(button);
    size.observe(panel);
    visibility.observe(button);
    size.observe(document.documentElement);

    let frame = 0;

    function reposition(event: Event): void {
      if (event.target !== panel && !frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          place();
        });
      }
    }

    document.addEventListener("scroll", reposition, {
      capture: true
    });
    document.addEventListener("pointerdown", outside, {
      capture: true
    });
    document.addEventListener("focusin", outside, {
      capture: true
    });

    return () => {
      size.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", reposition, true);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
    };
  }, [
    anchor,
    alignParent
  ]);

  useLayoutEffect(() => {
    const panel = ref.current;

    if (list && panel) {
      const option = panel.querySelector<HTMLElement>("[data-active=true]");

      if (option) {
        panel.scrollTop = option.offsetTop - (panel.clientHeight - option.offsetHeight) / 2;
      }
    } else {
      panel?.focus({
        preventScroll: true
      });
    }
  }, [
    list
  ]);

  return createPortal(
      <section
        ref={ref}
        id={id}
        data-floating-panel
        data-limit={limit}
        role={list ? "listbox" : "dialog"}
        aria-label={label}
        tabIndex={-1}
        className={`${styles.panel} ${className}`}
        onClick={event => {
          event.stopPropagation();
        }}
        onKeyDown={event => {
          event.stopPropagation();

          if (event.key === "Escape" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            close();
            anchor.current?.focus();
          }
        }}>
        {children}
      </section>,
      anchor.current?.closest("dialog") ?? document.body
  );
}
