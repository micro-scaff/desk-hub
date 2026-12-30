import type {
  PropsWithChildren,
  ReactElement
} from "react";

import {
  SlidersHorizontal
} from "lucide-react";

import styles from "./ImagePanel.module.css";

/**
 * 为图像处理参数提供带标题的分组区域。
 * @param props 参数面板配置。
 * @param props.title 分组标题。
 * @param props.children 分组中的设置控件。
 * @returns 图像处理设置面板。
 */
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
