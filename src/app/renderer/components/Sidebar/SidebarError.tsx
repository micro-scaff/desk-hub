import {
  X
} from "lucide-react";

import t from "@/i18";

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
        aria-label={t("common:dismissError")}
        onClick={dismiss}>
        <X size={16} />
      </button>
    </div>
  );
}
