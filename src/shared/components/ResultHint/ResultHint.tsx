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
