import {
  useId,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  KeyboardEvent
} from "react";

import {
  ChevronDown
} from "lucide-react";

import FloatingPanel from "../FloatingPanel/FloatingPanel";
import SelectOptions from "./SelectOptions";
import type ISelectOption from "./ISelectOption";
import styles from "./Select.module.css";

interface IProps {
  label: string;
  value: string | number;
  options: readonly ISelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 在选择按钮上保留焦点，用户按回车或点击选项后才提交预览值。
 * @param props 下拉选择配置。
 * @param props.label 控件名称。
 * @param props.value 当前选中的值。
 * @param props.options 可供浏览的选项。
 * @param props.onChange 确认选择后的回调。
 * @param props.disabled 是否禁用选择器。
 * @param props.className 附加样式类名。
 * @returns 带浮动选项列表的选择按钮。
 */
export default function Select({
  label, value, options, onChange, disabled, className = ""
}: IProps): React.JSX.Element {
  const id = useId();

  const ref = useRef<HTMLButtonElement>(null);

  const [
    cursor,
    setCursor
  ] = useState(-1);

  const current = options.findIndex(item => {
    return String(item.value) === String(value);
  });

  const enabled = options.map((item, index) => {
    return item.disabled ? -1 : index;
  }).filter(index => {
    return index >= 0;
  });

  const active = enabled.includes(cursor) ? cursor : -1;

  const open = active !== -1 && !disabled;

  if (!open && cursor !== -1) {
    setCursor(-1);
  }

  const title = options[current]?.label ?? String(value);

  useLayoutEffect(() => {
    if (open) {
      document.querySelector(`#${CSS.escape(`${id}-${active}`)}`)?.scrollIntoView({
        block: "nearest"
      });
    }
  }, [
    id,
    active,
    open
  ]);

  function close(): void {
    setCursor(-1);
  }

  function choose(index: number): void {
    if (!enabled.includes(index)) {
      return;
    }

    close();
    ref.current?.focus({
      preventScroll: true
    });

    if (index !== current) {
      onChange(String(options[index].value));
    }
  }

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

    const next = enabled.indexOf(active) + (key === "ArrowUp" ? -1 : 1);

    const initial = enabled.includes(current) ? current : enabled[0];

    if (key === "ArrowDown" || key === "ArrowUp") {
      setCursor(open ? enabled[(next + enabled.length) % enabled.length] : initial);
    } else if (key === "Home" || key === "End") {
      setCursor(key === "Home" ? enabled[0] : enabled[enabled.length - 1]);
    } else if (key === "Escape" && open) {
      close();
    } else if (key === "Enter" || key === " ") {
      if (open) {
        choose(active);
      } else {
        setCursor(initial);
      }
    } else if (key.length === 1 && !event.altKey) {
      const match = enabled.find(index => {
        return options[index].label.toLowerCase().startsWith(key.toLowerCase());
      });

      if (match !== undefined) {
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
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={disabled || enabled.length === 0}
        onKeyDown={handleKey}
        onClick={() => {
          setCursor(open ? -1 : (enabled.includes(current) ? current : enabled[0]));
        }}>
        <span>
          {title}
        </span>

        <ChevronDown
          aria-hidden
          size={15} />
      </button>

      {open && (
        <FloatingPanel
          id={id}
          list
          label={label}
          anchor={ref}
          className={styles.list}
          close={close}
          limit={300}>
          <SelectOptions
            options={options}
            id={id}
            active={active}
            current={current}
            choose={choose} />
        </FloatingPanel>
      )}
    </>
  );
}
