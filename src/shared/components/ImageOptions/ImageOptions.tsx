import type {
  ReactElement,
  ReactNode
} from "react";

import styles from "./ImageOptions.module.css";

interface IProps {
  disabled: boolean;
  children: ReactNode;
}

/**
 * 统一管理图像处理选项的禁用状态。
 * @param props 选项分组配置。
 * @param props.disabled 是否禁用整组选项。
 * @param props.children 具体处理参数控件。
 * @returns 承载图像选项的控件组。
 */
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
