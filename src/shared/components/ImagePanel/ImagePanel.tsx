import type {
  PropsWithChildren,
  ReactElement
} from "react";

import styles from "./ImagePanel.module.css";

export function ImagePanel({
  children
}: PropsWithChildren): ReactElement {
  return (
    <div className={styles.panel}>
      {children}
    </div>
  );
}
