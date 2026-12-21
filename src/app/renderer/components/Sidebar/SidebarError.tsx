import {
  X
} from "lucide-react";

import styles from "./SidebarError.module.css";

interface IProps {
  error: string;
  dismiss: () => void;
}

export default function SidebarError({
  error, dismiss
}: IProps): React.JSX.Element {
  return (
    <div
      role="alert"
      className={styles.failure}>
      {error}

      <button
        aria-label="关闭错误提示"
        onClick={dismiss}>
        <X size={16} />
      </button>
    </div>
  );
}
