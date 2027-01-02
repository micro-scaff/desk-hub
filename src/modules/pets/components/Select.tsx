/** 宠物庭院、外观和陪伴设置使用的单选控件。 */
import {
  useId,
  useRef,
  useState
} from "react";
import type {
  JSX,
  KeyboardEvent
} from "react";

import {
  Check,
  ChevronDown
} from "lucide-react";

import SelectPanel from "./SelectPanel";
import type ISelectProps from "./ISelectProps";
import styles from "./Select.module.css";

/**
 * 将焦点留在触发按钮上，浏览选项时不更新宠物档案。
 * @param props 当前值、选项和确认后的更新方法。
 * @returns 带键盘导航和浮动列表的选择按钮。
 */
export default function Select(props: ISelectProps): JSX.Element {
  const {
    label, value, options, onChange, disabled, className = ""
  } = props;

  const id = useId();

  const ref = useRef<HTMLButtonElement>(null);

  const [
    cursor,
    setCursor
  ] = useState(-1);

  const current = options.findIndex(option => {
    return String(option.value) === String(value);
  });

  const initial = Math.max(0, current);

  const title = options[current]?.label ?? String(value);

  const open = !disabled && cursor >= 0 && cursor < options.length;

  if (!open && cursor !== -1) {
    setCursor(-1);
  }

  /**
   * 放弃尚未确认的预览项。
   * @returns {void} 无返回值。
   */
  function close(): void {
    setCursor(-1);
  }

  /**
   * 确认选择并恢复按钮焦点，不重复提交已选值。
   * @param index 选项在列表中的索引。
   * @returns {void} 无返回值。
   */
  function choose(index: number): void {
    close();
    ref.current?.focus({
      preventScroll: true
    });

    if (index !== current) {
      onChange(String(options[index].value));
    }
  }

  /**
   * 支持方向键、首尾跳转、首字母查找和确认或撤销操作。
   * @param event 选择按钮的键盘事件。
   * @returns {void} 无返回值。
   */
  function handleKey(event: KeyboardEvent<HTMLButtonElement>): void {
    const {
      key
    } = event;

    if (event.nativeEvent.isComposing || event.metaKey || event.ctrlKey) {
      return;
    }

    if (key === "Tab") {
      close();

      return;
    }

    if (key === "ArrowDown" || key === "ArrowUp") {
      const next = cursor + (key === "ArrowUp" ? -1 : 1);

      setCursor(open ? (next + options.length) % options.length : initial);
    } else if (key === "Home" || key === "End") {
      setCursor(key === "Home" ? 0 : options.length - 1);
    } else if (key === "Escape" && open) {
      close();
    } else if (key === "Enter" || key === " ") {
      if (open) {
        choose(cursor);
      } else {
        setCursor(initial);
      }
    } else if (key.length === 1 && !event.altKey) {
      const match = options.findIndex(option => {
        return option.label.toLowerCase().startsWith(key.toLowerCase());
      });

      if (match !== -1) {
        setCursor(match);
      }
    } else {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <>
      <button
        ref={ref}
        type="button"
        role="combobox"
        data-select
        className={`${styles.trigger} ${className}`}
        aria-label={label}
        title={title}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${cursor}` : undefined}
        disabled={disabled || options.length === 0}
        onKeyDown={handleKey}
        onClick={() => {
          setCursor(open ? -1 : initial);
        }}>
        <span>
          {title}
        </span>

        <ChevronDown
          aria-hidden
          size={15} />
      </button>

      {open && (
        <SelectPanel
          id={id}
          label={label}
          anchor={ref}
          active={cursor}
          close={close}>
          {options.map((option, index) => {
            return (
              <div
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === current}
                data-active={index === cursor}
                className={styles.item}
                onMouseDown={event => {
                  event.preventDefault();
                }}
                onClick={() => {
                  choose(index);
                }}>
                <span>
                  {option.label}
                </span>

                {index === current && (
                  <Check
                    size={15}
                    aria-hidden />
                )}
              </div>
            );
          })}
        </SelectPanel>
      )}
    </>
  );
}
