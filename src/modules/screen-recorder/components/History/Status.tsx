import {
  CircleAlert,
  FolderSearch,
  Video
} from "lucide-react";

import message from "../../utils/message";
import styles from "./history.module.css";

interface IProps {
  state: "loading" | "ready" | "failed";
  empty: boolean;
  reload: () => void;
  back: () => void;
  reset: () => void;
}

/**
 * 区分尚无录制、筛选无结果、加载中和读取错误，提供下一步操作。
 * @param props 加载进度、是否存在历史记录及恢复操作。
 * @returns 文本提示和可用按钮。
 */
export default function Status(props: IProps): React.JSX.Element {
  const {
    state, empty, reload, back, reset
  } = props;

  if (state === "loading") {
    return (
      <p
        className={styles.status}
        role="status">
        {message("working")}
      </p>
    );
  }

  const error = state === "failed";

  const Icon = empty ? Video : FolderSearch;

  const title = empty ? "historyEmpty" : "historyNoMatch";

  const action = empty ? "historyReturn" : "historyReset";

  return (
    <div className={styles.status}>
      {error ? (
        <CircleAlert
          size={30}
          aria-hidden />
      ) : (
        <Icon
          size={30}
          aria-hidden />
      )}

      <h2 role={error ? "alert" : "status"}>
        {message(error ? "historyLoadFailed" : title)}
      </h2>

      {!error && empty && (
        <p>
          {message("historyEmptyHint")}
        </p>
      )}

      <button
        type="button"
        className="btn"
        onClick={error ? reload : (empty ? back : reset)}>
        {message(error ? "reload" : action)}
      </button>
    </div>
  );
}
