import {
  useId,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  CalendarClock,
  ChevronDown,
  X
} from "lucide-react";

import t from "@/i18";

import {
  formatDeadline,
  quickDeadline
} from "../../utils";
import localDeadline from "../../utils/localDeadline";
import DeadlinePanel from "./DeadlinePanel";
import styles from "./DeadlinePicker.module.css";

interface IPickerProps {
  value: string;
  now: number;
  disabled: boolean;
  onOpen: () => void;
  change: (due: string, focus: boolean) => void;
}

// 旧存档也可能包含日期或带时区的 ISO 字符串，先转为本地年月日和时分。
function initialDeadline(value: string): string {
  const date = new Date(value);

  if (date.getFullYear() >= 1 && date.getFullYear() <= 9999) {
    return localDeadline(date);
  }

  return quickDeadline("1 小时后", Date.now());
}

/**
 * 选择、清除或修改待办截止时间。
 * @param props 原截止时间、编辑状态和变更回调。
 * @returns 截止时间选择器。
 */
export default function DeadlinePicker(props: IPickerProps): JSX.Element {
  const {
    value, now, disabled, change, onOpen
  } = props;

  const id = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);

  const changedRef = useRef(false);

  const [
    custom,
    setCustom
  ] = useState<string>();

  function close(): void {
    changedRef.current = false;
    setCustom(undefined);
    triggerRef.current?.focus();
  }

  // 收起或直接提交时保留手动修改，不自动采用预填时间。
  function collapse(): void {
    if (custom && changedRef.current) {
      change(custom, false);
    }

    changedRef.current = false;
    setCustom(undefined);
  }

  function update(next: string): void {
    changedRef.current = true;
    setCustom(custom && custom.length > 16 ? localDeadline(new Date(custom), next) : next);
  }

  function choose(due: string): void {
    changedRef.current = false;
    setCustom(undefined);
    change(due, true);
  }

  return (
    <div
      className={styles.picker}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          collapse();
        }
      }}
      onKeyDown={event => {
        if (custom && event.key === "Escape") {
          event.stopPropagation();
          close();
        }

        if (custom && event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          choose(custom);
        }
      }}>
      <div
        className={styles.compact}
        data-selected={Boolean(value)}>
        <button
          type="button"
          className={styles.trigger}
          disabled={disabled}
          ref={triggerRef}
          aria-expanded={Boolean(custom)}
          aria-controls={custom ? id : undefined}
          aria-label={value ? t("tasks:dueTime3", {
            value1: String(formatDeadline(value, now))
          }) : t("tasks:setDueTime")}
          onClick={() => {
            if (custom) {
              collapse();
            } else {
              onOpen();
              setCustom(initialDeadline(value));
            }
          }}>
          <CalendarClock
            size={16}
            aria-hidden />

          {formatDeadline(value, now) || t("tasks:dueTime2")}

          {!value && (
            <ChevronDown
              size={14}
              aria-hidden />
          )}
        </button>

        {value && (
          <button
            type="button"
            className={styles.clear}
            disabled={disabled}
            aria-label={t("tasks:clearDueTime")}
            title={t("tasks:clearDueTime")}
            onClick={() => {
              choose("");
            }}>
            <X
              size={14}
              aria-hidden />
          </button>
        )}
      </div>

      {custom && (
        <DeadlinePanel
          id={id}
          custom={custom}
          now={now}
          update={update}
          choose={choose}
          close={close} />
      )}
    </div>
  );
}
