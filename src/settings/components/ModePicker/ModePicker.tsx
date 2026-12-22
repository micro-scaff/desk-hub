import {
  Check
} from "lucide-react";

import t from "@/i18";

import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import SidebarPreview from "./SidebarPreview";
import styles from "./ModePicker.module.css";

const modes = [
  {
    id: "system",
    name: "跟随系统",
    preview: (
      <>
        <Preview dark={false} />
        <Preview dark />
      </>
    )
  },
  {
    id: "light",
    name: "浅色",
    preview: <Preview dark={false} />
  },
  {
    id: "dark",
    name: "深色",
    preview: <Preview dark />
  }
] as const;

const sidebars = [
  {
    id: "icons",
    name: "仅图标",
    preview: <SidebarPreview labels={false} />
  },
  {
    id: "labels",
    name: "图标 + 名称",
    preview: <SidebarPreview labels />
  }
] as const;

interface IModePickerProps {
  appearance: ISettings["appearance"];
  busy: boolean;
  onChange: (value: Partial<ISettings["appearance"]>) => Promise<boolean>;
}

interface IOption<T> {
  id: T;
  name: string;
  preview: React.JSX.Element;
}

interface ICardsProps<T> {
  mode: T;
  busy: boolean;
  change: (mode: T) => void;
  label: string;
  options: readonly IOption<T>[];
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

function Cards<T extends string>({
  mode, busy, change, label, options
}: ICardsProps<T>): React.JSX.Element {
  return (
    <div className={settings.row}>
      <span>
        {label}
      </span>

      <div
        className={styles.modes}
        data-count={options.length}
        role="group"
        aria-label={label}>
        {options.map(({
          id, name, preview
        }) => {
          return (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              aria-disabled={busy}
              onClick={() => {
                if (!busy && mode !== id) {
                  change(id);
                }
              }}>
              <span
                aria-hidden
                className={styles.preview}>
                {preview}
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
    </div>
  );
}

export default function ModePicker({
  appearance, busy, onChange
}: IModePickerProps): React.JSX.Element {
  return (
    <>
      <Cards
        label={t("common:displayMode")}
        options={modes}
        mode={appearance.mode}
        busy={busy}
        change={mode => {
          void onChange({
            mode
          });
        }} />

      <Cards
        label={t("common:sidebarDisplayMode")}
        options={sidebars}
        mode={appearance.sidebarMode}
        busy={busy}
        change={sidebarMode => {
          void onChange({
            sidebarMode
          });
        }} />
    </>
  );
}
