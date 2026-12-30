import {
  useId,
  useLayoutEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";

import styles from "./PinManager.module.css";

interface IProps {
  label: string;
  message: string;
  confirm: string;
  apply: () => void;
}

/**
 * 将原操作按钮切换为取消，避免连续点击或按回车误确认。
 * @param props 提示文案和确认动作。
 * @param props.label 发起操作的按钮文字。
 * @param props.message 确认前展示的操作说明。
 * @param props.confirm 最终确认按钮的文字。
 * @param props.apply 确认后执行的操作。
 * @returns 带二次确认的操作控件。
 */
export default function PinConfirm({
  label, message, confirm, apply
}: IProps): React.JSX.Element {
  const id = useId();

  const ref = useRef<HTMLButtonElement>(null);

  const warningRef = useRef<HTMLDivElement>(null);

  const [
    pending,
    setPending
  ] = useState(false);

  function reset(): void {
    setPending(false);
    ref.current?.focus();
  }

  useLayoutEffect(() => {
    if (!pending) {
      return;
    }

    const row = ref.current?.parentElement;

    const panel = row?.closest<HTMLElement>("[data-pins]");

    function cancel(event: KeyboardEvent): void {
      if (event.key !== "Escape" || event.isComposing || document.querySelector("[data-floating-panel]")) {
        return;
      }

      event.stopPropagation();
      event.preventDefault();
      reset();
    }

    // 等点击落在目标上再收起，避免失焦时提前收起把下一行移出鼠标下方。
    function outside(event: MouseEvent): void {
      if (event.target instanceof Node && !row?.contains(event.target)) {
        setPending(false);
      }
    }

    ref.current?.focus();
    warningRef.current?.scrollIntoView({
      block: "nearest"
    });

    panel?.addEventListener("keydown", cancel);
    panel?.addEventListener("click", outside, true);

    return () => {
      panel?.removeEventListener("keydown", cancel);
      panel?.removeEventListener("click", outside, true);
    };
  }, [
    pending
  ]);

  return (
    <div className={styles.confirm}>
      <button
        ref={ref}
        type="button"
        className={pending ? undefined : styles.danger}
        aria-expanded={pending}
        aria-controls={pending ? id : undefined}
        onClick={() => {
          setPending(!pending);
        }}>
        {pending ? t("screenshot:cancel") : label}
      </button>

      {pending && (
        <div
          ref={warningRef}
          id={id}
          className={styles.warning}>
          <span
            id={`${id}-message`}
            role="alert">
            {message}
          </span>

          <button
            type="button"
            aria-describedby={`${id}-message`}
            className={styles.danger}
            onClick={() => {
              reset();
              apply();
            }}>
            {confirm}
          </button>
        </div>
      )}
    </div>
  );
}
