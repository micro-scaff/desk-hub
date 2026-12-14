import type {
  PropsWithChildren,
  ReactElement
} from "react";

import styles from "./ImagePanelRow.module.css";

export function ImagePanelRow({
  children
}: PropsWithChildren): ReactElement {
  return (
    <div className={styles.row}>
      {children}
    </div>
  );
}
