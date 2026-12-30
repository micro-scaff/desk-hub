import {
  CircleAlert,
  CircleCheck
} from "lucide-react";

import styles from "./DataTransfer.module.css";

interface IProps {
  text: string;
  error?: boolean;
}

/**
 * 向用户反馈数据导入或导出的结果。
 * @param props 迁移结果。
 * @param props.text 要展示的反馈文案。
 * @param props.error 是否按错误提示展示。
 * @returns 迁移结果提示区域。
 */
export default function TransferNotice({
  text, error
}: IProps): React.JSX.Element {
  const Icon = error ? CircleAlert : CircleCheck;

  return (
    <p
      role={error ? "alert" : "status"}
      className={styles.notice}>
      <Icon
        size={16}
        aria-hidden />

      {text}
    </p>
  );
}
