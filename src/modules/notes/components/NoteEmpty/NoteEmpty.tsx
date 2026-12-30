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

/**
 * 区分尚无便签和搜索未命中两种空状态。
 * @param props 搜索状态和可用操作。
 * @param props.searching 是否正在按关键词筛选。
 * @param props.clear 清除当前搜索条件。
 * @param props.children 尚无便签时显示的创建入口。
 * @returns 便签空状态提示。
 */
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
