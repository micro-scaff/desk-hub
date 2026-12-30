import {
  LoaderCircle,
  TextSearch
} from "lucide-react";

import styles from "./ResultHint.module.css";

interface IProps {
  id?: string;
  busy?: boolean;
  message: string;
}

/**
 * 在结果区展示处理进度或操作提示。
 * @param props 提示内容配置。
 * @param props.id 供控件关联的提示标识。
 * @param props.busy 是否正在处理。
 * @param props.message 需要显示的提示文案。
 * @returns 带状态图标的提示区域。
 */
export default function ResultHint({
  id, busy, message
}: IProps): React.JSX.Element {
  const Icon = busy ? LoaderCircle : TextSearch;

  return (
    <div
      id={id}
      className={styles.hint}
      data-busy={busy}>
      <Icon
        size={28}
        strokeWidth={1.6}
        aria-hidden />

      {message}
    </div>
  );
}
