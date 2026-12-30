import type {
  PropsWithChildren,
  ReactElement
} from "react";

import styles from "./ImagePanelRow.module.css";

/**
 * 将关联的图像处理选项排在同一行。
 * @param props 参数行内容。
 * @param props.children 需要并排展示的控件。
 * @returns 图像设置面板中的一行。
 */
export default function ImagePanelRow({
  children
}: PropsWithChildren): ReactElement {
  return (
    <div className={styles.row}>
      {children}
    </div>
  );
}
