import {
  useState
} from "react";

import type IOptions from "./IOptions";
import settings from "../../Settings.module.css";
import styles from "./Capture.module.css";

export default function SendOptions({
  prefs, busy, run
}: IOptions): React.JSX.Element {
  const {
    output
  } = window.deskHub;

  const saved = prefs.args.join("\n");

  const [
    text,
    setText
  ] = useState(saved);

  return (
    <>
      <div className={settings.row}>
        <span className={styles.path}>
          <span>接收截图的应用</span>

          <small>
            {prefs.application || "仅在手动发送并确认后启动本机程序"}
          </small>
        </span>

        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            return void run(output.choose("application"));
          }}>
          选择应用
        </button>
      </div>

      {prefs.application && (
        <div className={settings.row}>
          <label className={styles.args}>
            <span>启动参数</span>

            <textarea
              aria-label="启动参数"
              placeholder="每行一个参数"
              rows={2}
              value={text}
              disabled={busy}
              onChange={event => {
                return setText(event.target.value);
              }} />

            <small>
              {"用 {file} 表示截图路径，省略时自动追加。请勿输入密码或密钥。"}
            </small>
          </label>

          <button
            className="btn"
            disabled={busy || saved === text}
            onClick={() => {
              return void run(output.update({
                args: text ? text.split("\n") : []
              }));
            }}>
            保存参数
          </button>
        </div>
      )}
    </>
  );
}
