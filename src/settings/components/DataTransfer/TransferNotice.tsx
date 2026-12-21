import {
  CircleAlert,
  CircleCheck
} from "lucide-react";

import styles from "./DataTransfer.module.css";

interface IProps {
  text: string;
  error?: boolean;
}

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
