import type {
  JSX
} from "react";

import {
  RotateCcw,
  SlidersHorizontal
} from "lucide-react";

import t from "@/i18";

import styles from "./TextOptions.module.css";

interface IOptions {
  selected: ReadonlySet<string>;
  defaults: string[];
  options: Record<string, string>;
  disabled: boolean;
  exclusive?: string[];
  onChange: (selected: Set<string>) => void;
}

export default function TextOptions({
  options, selected, defaults, disabled, exclusive, onChange
}: IOptions): JSX.Element {
  const unchanged = defaults.length === selected.size && defaults.every(key => {
    return selected.has(key);
  });

  function toggle(key: string): void {
    const next = new Set(selected);

    if (next.has(key)) {
      next.delete(key);
    } else {
      if (exclusive?.includes(key)) {
        for (const option of exclusive) {
          next.delete(option);
        }
      }

      next.add(key);
    }

    onChange(next);
  }

  const entries = Object.entries(options);

  return (
    <section
      className={styles.options}
      aria-label={t("common:processingOptions")}>
      <div className={styles.top}>
        <SlidersHorizontal
          size={16}
          aria-hidden />

        <h2>
          {t("common:processingOptions")}
        </h2>

        <button
          disabled={disabled || unchanged}
          onClick={() => {
            onChange(new Set(defaults));
          }}>
          <RotateCcw
            size={14}
            aria-hidden />

          {t("common:restoreDefaults")}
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
