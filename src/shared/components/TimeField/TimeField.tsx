import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ChevronDown,
  ChevronUp,
  Clock3
} from "lucide-react";

import t from "@/i18";

import styles from "./TimeField.module.css";

interface IProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  label?: string;
}

interface IPartProps extends IProps {
  limit: number;
  unit: string;
}

function TimePart({
  value, onChange, disabled, unit, limit
}: IPartProps): JSX.Element {
  const [
    draft,
    setDraft
  ] = useState<string>();

  function step(offset: number): void {
    setDraft(undefined);
    onChange(String((Number(value) + offset + limit) % limit).padStart(2, "0"));
  }

  return (
    <span className={styles.part}>
      <input
        aria-label={unit}
        role="spinbutton"
        aria-valuemin={0}
        aria-valuemax={limit - 1}
        aria-valuenow={Number(value)}
        type="text"
        inputMode="numeric"
        maxLength={2}
        disabled={disabled}
        value={draft ?? value}
        onFocus={event => {
          event.target.select();
        }}
        onClick={event => {
          event.currentTarget.select();
        }}
        onBlur={() => {
          setDraft(undefined);
        }}
        onKeyDown={event => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
            return;
          }

          event.preventDefault();
          step(event.key === "ArrowUp" ? 1 : -1);
          event.currentTarget.select();
        }}
        onChange={event => {
          const next = event.target.value;

          if ((/^\d{0,2}$/).test(next) && Number(next) < limit) {
            setDraft(next);
            onChange(next.padStart(2, "0"));
          }
        }} />

      <span className={styles.steps}>
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label={t("common:increase", {
            value1: String(unit)
          })}
          onClick={() => {
            step(1);
          }}>
          <ChevronUp
            size={14}
            aria-hidden />
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label={t("common:decrease", {
            value1: String(unit)
          })}
          onClick={() => {
            step(-1);
          }}>
          <ChevronDown
            size={14}
            aria-hidden />
        </button>
      </span>
    </span>
  );
}

/**
 * 时间始终以 HH:mm 回传，点击数字后可直接输入，或使用上下键逐步调整。
 * @param props 时间输入配置。
 * @param props.value 当前时分文本。
 * @param props.onChange 提交新时间的回调。
 * @param props.disabled 是否禁用输入。
 * @param props.label 时间控件的名称。
 * @returns 可独立调整小时和分钟的时间输入框。
 */
export default function TimeField({
  value, onChange, disabled, label = "时间"
}: IProps): JSX.Element {
  const [
    hour,
    minute
  ] = value.split(":");

  return (
    <div
      className={styles.field}
      role="group"
      aria-label={label}>
      <Clock3
        size={16}
        aria-hidden />

      <TimePart
        unit={t("common:hours")}
        limit={24}
        value={hour}
        disabled={disabled}
        onChange={next => {
          onChange(`${next}:${minute}`);
        }} />

      <span aria-hidden>:</span>

      <TimePart
        unit={t("common:minutes")}
        limit={60}
        value={minute}
        disabled={disabled}
        onChange={next => {
          onChange(`${hour}:${next}`);
        }} />
    </div>
  );
}
