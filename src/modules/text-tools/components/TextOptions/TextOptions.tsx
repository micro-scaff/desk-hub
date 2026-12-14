import type {
  JSX
} from "react";

import styles from "./TextOptions.module.css";

interface IOptions {
  selected: ReadonlySet<string>;
  options: Record<string, string>;
  onChange: (selected: Set<string>) => void;
}

export default function TextOptions({
  options, selected, onChange
}: IOptions): JSX.Element {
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

  return (
    <div
      className={styles.options}
      role="group"
      aria-label="处理选项">
      {Object.entries(options).map(([
        key,
        label
      ]) => {
        return (
          <label key={key}>
            <input
              type="checkbox"
              checked={selected.has(key)}
              onChange={() => {
                return toggle(key);
              }} />

            <span>
              {label}
            </span>
          </label>
        );
      })}
    </div>
  );
}
