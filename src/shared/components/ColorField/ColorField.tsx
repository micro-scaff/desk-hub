import {
  useId,
  useRef,
  useState
} from "react";

import FloatingPanel from "../FloatingPanel/FloatingPanel";
import ColorEditor from "./ColorEditor";
import styles from "./ColorField.module.css";

interface IProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 展示当前颜色，并在用户确认选色后提交新值。
 * @param props 颜色字段配置。
 * @param props.value 当前十六进制色值。
 * @param props.label 颜色控件名称。
 * @param props.onChange 提交新色值的回调。
 * @param props.disabled 是否禁用选色。
 * @param props.className 附加样式类名。
 * @returns 带选色面板的颜色控件。
 */
export default function ColorField({
  value, label, onChange, disabled, className = ""
}: IProps): React.JSX.Element {
  const id = useId();

  const ref = useRef<HTMLButtonElement>(null);

  const [
    open,
    setOpen
  ] = useState(false);

  function close(): void {
    setOpen(false);
  }

  function apply(color: string): void {
    close();
    ref.current?.focus({
      preventScroll: true
    });
    onChange(color);
  }

  return (
    <>
      <button
        ref={ref}
        type="button"
        data-color-field
        className={`${styles.trigger} ${className}`}
        title={`${label} · ${value}`}
        aria-label={label}
        aria-description={value}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? id : undefined}
        disabled={disabled}
        onClick={() => {
          setOpen(!open);
        }}>
        <span
          aria-hidden
          style={{
            backgroundColor: value
          }} />
      </button>

      {open && !disabled && (
        <FloatingPanel
          anchor={ref}
          id={id}
          label={label}
          className={styles.panel}
          close={close}>
          <ColorEditor
            value={value}
            apply={apply} />
        </FloatingPanel>
      )}
    </>
  );
}
