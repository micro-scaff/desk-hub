import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Bell,
  CalendarClock,
  ChevronDown,
  X
} from "lucide-react";

import {
  formatDeadline,
  quickDeadline
} from "../../utils";
import styles from "./DeadlinePicker.module.css";

interface IPickerProps {
  value: string;
  now: number;
  disabled: boolean;
  change: (due: string, focus: boolean) => void;
}

const shortcuts = [
  "15 分钟后",
  "1 小时后",
  "明天 09:00"
] as const;

export default function DeadlinePicker({
  value, now, disabled, change
}: IPickerProps): JSX.Element {
  const triggerRef = useRef<HTMLButtonElement>(null);

  // 直接提交表单时保留手动输入的时间，未修改过的预填时间仍需确认。
  const changedRef = useRef(false);

  const [
    custom,
    setCustom
  ] = useState<string>();

  const open = custom !== undefined;

  function close(): void {
    setCustom(undefined);
    triggerRef.current?.focus();
  }

  function choose(due: string): void {
    setCustom(undefined);
    changedRef.current = false;
    change(due, true);
  }

  return (
    <div
      className={styles.picker}
      data-selected={Boolean(value)}
      onBlur={event => {
        if (event.currentTarget.contains(event.relatedTarget)) {
          return;
        }

        if (custom && changedRef.current) {
          change(custom, false);
        }

        setCustom(undefined);
      }}
      onKeyDown={event => {
        if (!(open && event.key === "Escape")) {
          return;
        }

        event.stopPropagation();
        close();
      }}>
      <button
        type="button"
        className={styles.trigger}
        disabled={disabled}
        ref={triggerRef}
        aria-expanded={open}
        aria-label={value ? `截止时间，${formatDeadline(value, now)}` : "设置截止时间"}
        onClick={() => {
          changedRef.current = false;
          setCustom(open ? undefined : value || quickDeadline("1 小时后", Date.now()));
        }}>
        <CalendarClock
          size={16}
          aria-hidden />

        {formatDeadline(value, now) || "截止时间"}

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
          aria-label="清除截止时间"
          title="清除截止时间"
          onClick={() => {
            choose("");
          }}>
          <X
            size={14}
            aria-hidden />
        </button>
      )}

      {open && (
        <div
          className={styles.panel}
          tabIndex={-1}
          role="group"
          aria-label="选择截止时间">
          <strong>设置截止时间</strong>

          <div className={styles.shortcuts}>
            {shortcuts.map(label => {
              return (
                <button
                  type="button"
                  key={label}
                  onClick={() => {
                    choose(quickDeadline(label, Date.now()));
                  }}>
                  {label}
                </button>
              );
            })}
          </div>

          <label>
            <span>自定义时间</span>

            <input
              type="datetime-local"
              value={custom}
              onKeyDown={event => {
                if (event.key !== "Enter") {
                  return;
                }

                event.preventDefault();

                if (custom && event.currentTarget.reportValidity()) {
                  choose(custom);
                }
              }}
              onChange={event => {
                changedRef.current = true;
                setCustom(event.target.value);
              }} />
          </label>

          <p>
            <Bell
              size={14}
              aria-hidden />

            {Date.parse(custom) <= now ? "时间已过，保存后不会提醒。" : "DeskHub 运行时，到期会发送系统通知。"}
          </p>

          <footer>
            <button
              type="button"
              className="btn"
              onClick={close}>
              取消
            </button>

            <button
              type="button"
              className="btn primary"
              disabled={!custom}
              onClick={() => {
                choose(custom);
              }}>
              确定
            </button>
          </footer>
        </div>
      )}
    </div>
  );
}
