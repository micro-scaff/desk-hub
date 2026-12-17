import type {
  PropsWithChildren,
  ReactElement
} from "react";

import {
  SlidersHorizontal
} from "lucide-react";

import styles from "./ImagePanel.module.css";

export default function ImagePanel({
  title, children
}: PropsWithChildren<{title?: string}>): ReactElement {
  return (
    <div className={styles.panel}>
      {title && (
        <h2>
          <SlidersHorizontal
            size={16}
            aria-hidden />

          {title}
        </h2>
      )}

      {children}
    </div>
  );
}
