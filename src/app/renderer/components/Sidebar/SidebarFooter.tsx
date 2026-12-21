import {
  useState
} from "react";

import {
  Settings
} from "lucide-react";

import SidebarError from "./SidebarError";
import styles from "./Sidebar.module.css";

interface IProps {
  current: boolean;
  update: boolean;
  open: () => void;
}

export default function SidebarFooter({
  current,
  open,
  update
}: IProps): React.JSX.Element {

  const [
    failed,
    setFailed
  ] = useState(false);

  return (
    <footer>
      <button
        type="button"
        aria-current={current ? "page" : undefined}
        aria-label="设置"
        data-tip={update ? "设置 · 有可用更新" : "设置"}
        aria-description={update ? "关于页面有可用更新" : undefined}
        onClick={open}>
        <Settings
          size={21}
          strokeWidth={1.8}
          aria-hidden />

        <span className={styles.name}>设置</span>

        {update && (
          <i
            className={styles.update}
            aria-hidden />
        )}
      </button>

      {failed && (
        <SidebarError
          error="未能保存侧边栏设置，请重试。"
          dismiss={() => {
            setFailed(false);
          }} />
      )}
    </footer>
  );
}
