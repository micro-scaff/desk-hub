import type {
  PropsWithChildren,
  ReactElement
} from "react";

import styles from "./ImagePanelRow.module.css";

export default function ImagePanelRow({
  children
}: PropsWithChildren): ReactElement {
  return (
    <div className={styles.row}>
      {children}
    </div>
  );
}
