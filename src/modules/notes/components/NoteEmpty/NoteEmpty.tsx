import type {
  JSX,
  ReactNode
} from "react";

import {
  SearchX,
  StickyNote
} from "lucide-react";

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

        <h2>没有匹配的便签</h2>

        <button
          className="btn"
          onClick={clear}>
          清除搜索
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

      <h2>还没有便签</h2>
      <p>在桌面随手记录，支持 Markdown、粘贴图片和置顶。</p>
      {children}
    </div>
  );
}
