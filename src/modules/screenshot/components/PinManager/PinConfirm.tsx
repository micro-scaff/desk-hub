/**
 * 为贴图管理中的批量操作提供就地确认。
 */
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

  /**
   * 结束确认并恢复原按钮焦点。
   * @returns {void} 无返回值。
   */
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

    /**
     * 等点击落到目标后再收起，避免误点下一行。
     * @param event 管理面板收到的点击事件。
     * @returns {void} 无返回值。
     */
    function outside(event: MouseEvent): void {
      if (event.target instanceof Node && !row?.contains(event.target)) {
        setPending(false);
      }
    }

    ref.current?.focus();
    warningRef.current?.scrollIntoView({
      block: "nearest"
    });

    panel?.addEventListener("click", outside, true);

    return () => {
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
