import type {
  JSX
} from "react";

import {
  RotateCcw,
  SlidersHorizontal
} from "lucide-react";

import styles from "./TextOptions.module.css";

interface IOptions {
  selected: ReadonlySet<string>;
  defaults: string[];
  options: Record<string, string>;
  disabled: boolean;
  onChange: (selected: Set<string>) => void;
}

export default function TextOptions({
  options, selected, defaults, disabled, onChange
}: IOptions): JSX.Element {
  const unchanged = defaults.length === selected.size && defaults.every(key => {
    return selected.has(key);
  });

  function toggle(key: string): void {
    const next = new Set(selected);

    if (next.has(key)) {
      next.delete(key);
    } else {

      // 两种空格处理方式互斥，界面所选项与实际处理保持一致。
      if (key === "noSpaces" || key === "spaces") {
        next.delete(key === "noSpaces" ? "spaces" : "noSpaces");
      }

      next.add(key);
    }

    onChange(next);
  }

  const entries = Object.entries(options);

  return (
    <section
      className={styles.options}
      aria-label="处理选项">
      <div className={styles.top}>
        <SlidersHorizontal
          size={16}
          aria-hidden />

        <h2>处理选项</h2>

        <button
          disabled={disabled || unchanged}
          onClick={() => {
            onChange(new Set(defaults));
          }}>
          <RotateCcw
            size={14}
            aria-hidden />
          恢复默认
        </button>
      </div>

      <div
        className={styles.choices}
        data-count={entries.length}>
        {entries.map(([
          key,
          label
        ]) => {
          return (
            <label key={key}>
              <input
                type="checkbox"
                disabled={disabled}
                checked={selected.has(key)}
                onChange={() => {
                  toggle(key);
                }} />

              <span>
                {label}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
