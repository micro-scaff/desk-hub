import type {
  ReactElement,
  ReactNode
} from "react";

import styles from "./ImageOptions.module.css";

interface IProps {
  disabled: boolean;
  children: ReactNode;
}

export default function ImageOptions({
  disabled, children
}: IProps): ReactElement {
  return (
    <fieldset
      className={styles.group}
      disabled={disabled}>
      {children}
    </fieldset>
  );
}
