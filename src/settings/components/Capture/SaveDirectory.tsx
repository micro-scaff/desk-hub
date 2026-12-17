import {
  useState
} from "react";

import {
  FolderOpen,
  RotateCcw
} from "lucide-react";

import imageFileName from "@/shared/utils/imageFileName";

import settings from "../../Settings.module.css";
import type IOptions from "./IOptions";
import styles from "./Capture.module.css";

export default function SaveDirectory({
  prefs, busy, run
}: IOptions): React.JSX.Element {
  const {
    output
  } = window.deskHub;

  const {
    directory, usingDefault
  } = prefs;

  const [
    example
  ] = useState(() => {
    return imageFileName("png");
  });

  return (
    <div className={settings.row}>
      <div className={styles.details}>
        <div className={styles.heading}>
          <span>截图保存目录</span>
          {usingDefault && <span className={styles.badge}>默认</span>}
        </div>

        {directory ? (
          <small
            className={styles.path}
            title={directory}>
            {directory}
          </small>
        ) : (
          <small role="alert">系统图片目录暂不可用，请更改保存目录</small>
        )}

        <small>
          {`命名格式 yyyyMMddHHmmss.png，示例 ${example}`}
        </small>
      </div>

      <div className={styles.actions}>
        <button
          className="btn"
          disabled={busy || !directory}
          onClick={() => {
            return void run(output.openDirectory());
          }}>
          <FolderOpen aria-hidden />
          打开
        </button>

        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            return void run(output.chooseDirectory());
          }}>
          更改
        </button>

        <button
          className={styles.restore}
          title="恢复默认目录"
          aria-label="恢复默认目录"
          disabled={busy || usingDefault}
          onClick={() => {
            return void run(output.resetDirectory());
          }}>
          <RotateCcw
            size={16}
            aria-hidden />
        </button>
      </div>
    </div>
  );
}
