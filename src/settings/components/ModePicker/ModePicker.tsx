import {
  Check
} from "lucide-react";

import type {
  ISettings
} from "../../schema";
import styles from "./ModePicker.module.css";

const modes = [
  {
    id: "system",
    name: "跟随系统"
  },
  {
    id: "light",
    name: "浅色"
  },
  {
    id: "dark",
    name: "深色"
  }
] as const;

interface IModePickerProps {
  mode: ISettings["appearance"]["mode"];
  busy: boolean;
  change: (mode: ISettings["appearance"]["mode"]) => void;
}

/** 预览使用独立的明暗底色，窗口控件始终采用当前主题色。 */
function Preview({
  dark
}: { dark: boolean }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 134 56"
      preserveAspectRatio="none"
      data-dark={dark}>
      <path
        fill="currentColor"
        opacity=".08"
        d="M0 0h40v56H0z" />

      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".25"
        d="M8 9h.1m5 0h.1m5 0h.1M9 32h20M9 41h15M51 27h68M51 35h52" />

      <path
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".66"
        d="M51 14h27" />

      <path
        stroke="var(--accent)"
        strokeWidth="6"
        strokeLinecap="round"
        d="M10 21h20m97 26h-18" />
    </svg>
  );
}

export default function ModePicker({
  mode, busy, change
}: IModePickerProps): React.JSX.Element {
  return (
    <div
      className={styles.modes}
      role="group"
      aria-label="显示模式">
      {modes.map(({
        id, name
      }) => {
        return (
          <button
            key={id}
            aria-pressed={mode === id}
            aria-disabled={busy}
            onClick={() => {
              if (mode !== id) {
                change(id);
              }
            }}>
            <span
              aria-hidden
              className={styles.preview}>
              <Preview dark={id === "dark"} />
              {id === "system" && <Preview dark />}
            </span>

            <span className={styles.name}>
              {name}

              {mode === id && (
                <Check
                  size={15}
                  strokeWidth={2.5}
                  aria-hidden />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
