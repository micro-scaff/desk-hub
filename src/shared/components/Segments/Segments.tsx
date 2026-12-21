import {
  useId
} from "react";
import type {
  JSX
} from "react";

import styles from "./Segments.module.css";

interface ISegments<T extends string | number> {
  label: string;
  value: T;
  options: readonly {
    label: string;
    value: T;
    disabled?: boolean;
  }[];
  onChange: (value: T) => void;
  hideLabel?: boolean;
  disabled?: boolean;
  className?: string;
}

/** 短选项直接并排展示，保留单选组的 Tab 入口、方向键与 fieldset 禁用行为。 */
export default function Segments<const T extends string | number>({
  label, value, options, onChange, hideLabel, disabled, className
}: ISegments<T>): JSX.Element {
  const groupId = useId();

  return (
    <div className={`${styles.field} ${className ?? ""}`}>
      {!hideLabel && (
        <span>
          {label}
        </span>
      )}

      <div
        role="radiogroup"
        aria-label={label}
        className={styles.bar}>
        {options.map(option => {
          return (
            <label key={option.value}>
              <input
                type="radio"
                name={groupId}
                value={option.value}
                checked={value === option.value}
                disabled={disabled || option.disabled}
                onChange={() => {
                  onChange(option.value);
                }} />

              <span>
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
