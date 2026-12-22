import type {
  JSX,
  ReactNode
} from "react";

import {
  SearchX,
  StickyNote
} from "lucide-react";

import t from "@/i18";

import styles from "./NoteEmpty.module.css";

interface IEmptyProps {
  searching: boolean;
  clear: () => void;
  children: ReactNode;
}

export default function NoteEmpty({
  searching, clear, children
}: IEmptyProps): JSX.Element {
  if (searching) {
    return (
      <div className={styles.empty}>
        <SearchX
          size={40}
          strokeWidth={1.5}
          aria-hidden />

        <h2>
          {t("notes:noMatchingNotes")}
        </h2>

        <button
          className="btn"
          onClick={clear}>
          {t("notes:clearSearch")}
        </button>
      </div>
    );
  }

  return (
    <div className={styles.empty}>
      <div className={styles.graphic}>
        <StickyNote
          size={52}
          strokeWidth={1.4}
          aria-hidden />
      </div>

      <h2>
        {t("notes:noNotesYet")}
      </h2>

      <p>
        {t("notes:captureNotesOnYourDesktopWithMarkdownImage")}
      </p>

      {children}
    </div>
  );
}
