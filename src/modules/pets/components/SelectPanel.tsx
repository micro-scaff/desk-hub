/** 管理宠物下拉列表的挂载位置、滚动跟随与焦点范围。 */
import {
  useEffectEvent,
  useLayoutEffect,
  useRef
} from "react";
import type {
  JSX,
  ReactNode,
  RefObject
} from "react";
import {
  createPortal
} from "react-dom";

import positionPanel from "./positionPanel";
import ui from "../styles";
import styles from "./Select.module.css";

interface IProps {
  id: string;
  anchor: RefObject<HTMLButtonElement | null>;
  label: string;
  close: () => void;
  active: number;
  children: ReactNode;
}

/**
 * 在最近的对话框或页面根部显示选项，避免列表被滚动容器裁切。
 * @param props 选择器锚点、活动项、可访问名称、关闭方法与列表内容。
 * @returns 与选择按钮关联的浮动列表。
 */
export default function SelectPanel(props: IProps): JSX.Element {
  const {
    id, anchor, label, active, close, children
  } = props;

  const ref = useRef<HTMLElement>(null);

  const dismiss = useEffectEvent(close);

  useLayoutEffect(() => {
    const button = anchor.current;

    const panel = ref.current;

    if (!button || !panel) {
      return;
    }

    /**
     * 锚点隐藏或禁用时收起列表，否则根据当前可见空间重新定位。
     * @returns {void} 无返回值。
     */
    function place(): void {
      if (!button?.offsetWidth || !panel || button.disabled) {
        dismiss();

        return;
      }

      positionPanel(button, panel);
    }

    /**
     * 点击或焦点移到按钮和列表之外时关闭列表。
     * @param event 文档捕获的指针或焦点事件。
     * @returns {void} 无返回值。
     */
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

    /**
     * 合并同一帧的外部滚动事件，忽略列表自身的滚动。
     * @param event 文档捕获的滚动事件。
     * @returns {void} 无返回值。
     */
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
    anchor
  ]);

  useLayoutEffect(() => {
    const panel = ref.current;

    const option = panel?.querySelector<HTMLElement>("[data-active=true]");

    if (panel && option) {
      panel.scrollTop = option.offsetTop - (panel.clientHeight - option.offsetHeight) / 2;
    }
  }, []);

  useLayoutEffect(() => {
    ref.current?.querySelector("[data-active=true]")?.scrollIntoView({
      block: "nearest"
    });
  }, [
    active
  ]);

  return createPortal(
      <section
        ref={ref}
        id={id}
        data-floating-panel
        role="listbox"
        aria-label={label}
        tabIndex={-1}
        className={`${ui.scope} ${styles.list}`}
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
