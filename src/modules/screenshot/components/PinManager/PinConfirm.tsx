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

/** 原按钮切换为取消，连续点击或重复按回车不会误执行破坏性操作。 */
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
