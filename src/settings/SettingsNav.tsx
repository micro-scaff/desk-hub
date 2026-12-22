import type {
  KeyboardEvent
} from "react";

import {
  Database,
  Info,
  LayoutGrid,
  Palette,
  ScanLine,
  SlidersHorizontal
} from "lucide-react";

import t from "@/i18";

import styles from "./SettingsNav.module.css";

const sections = [
  {
    id: "appearance",
    label: t("common:appearance"),
    icon: Palette
  },
  {
    id: "general",
    label: t("common:general"),
    icon: SlidersHorizontal
  },
  {
    id: "capture",
    label: t("common:screenshotsPins"),
    icon: ScanLine
  },
  {
    id: "tools",
    label: t("common:toolManagement"),
    icon: LayoutGrid
  },
  {
    id: "data",
    label: t("common:dataMigration"),
    icon: Database
  },
  {
    id: "about",
    label: t("common:about"),
    icon: Info
  }
] as const;

type TSection = (typeof sections)[number]["id"];

interface IProps {
  section: TSection;
  update: boolean;
  setSection: (section: TSection) => void;
}

export default function SettingsNav({
  section, setSection, update
}: IProps): React.JSX.Element {
  function move(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) {
      return;
    }

    const current = sections.findIndex(item => {
      return item.id === section;
    });

    const count = sections.length;

    const destinations: Record<string, number> = {
      ArrowUp: (current + count - 1) % count,
      ArrowDown: (current + 1) % count,
      Home: 0,
      End: count - 1
    };

    const next = sections[destinations[event.key]];

    if (next) {
      event.preventDefault();
      event.currentTarget.querySelector<HTMLButtonElement>(`#settings-tab-${next.id}`)?.focus();
      setSection(next.id);
    }
  }

  return (
    <div
      className={styles.nav}
      role="tablist"
      aria-orientation="vertical"
      onKeyDown={move}
      aria-label={t("common:settingsCategories")}>
      {sections.map(({
        id, label, icon
      }) => {
        const Icon = icon;

        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`settings-tab-${id}`}
            aria-controls="settings-panel"
            aria-selected={section === id}
            tabIndex={section === id ? 0 : -1}
            onClick={() => {
              setSection(id);
            }}>
            <Icon
              size={18}
              aria-hidden />

            {label}

            {id === "about" && update && (
              <span className={styles.update}>
                {t("common:newVersion")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
