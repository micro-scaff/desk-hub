import {
  FolderOpen
} from "lucide-react";

import settings from "../../Settings.module.css";
import type IOptions from "./IOptions";
import styles from "./Capture.module.css";

const titles = {
  copy: "复制",
  pin: "贴图",
  extract: "提取文字"
};

const choices = [
  "copy",
  "pin",
  "extract"
] as const;

export default function SaveOptions({
  prefs, busy, run
}: IOptions): React.JSX.Element {
  const {
    output
  } = window.deskHub;

  function toggle(action: (typeof choices)[number]): void {
    const current = prefs.automatic;

    const automatic = current.includes(action)
      ? current.filter(key => {
        return key !== action;
      })
      : [
        ...current,
        action
      ];

    void run(output.update({
      automatic
    }));
  }

  return (
    <>
      <div className={settings.row}>
        <span className={styles.path}>
          <span>快速保存目录</span>

          <small>
            {prefs.directory || "首次快速保存时选择，之后直接保存 PNG"}
          </small>
        </span>

        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            return void run(output.choose("directory"));
          }}>
          <FolderOpen />
          选择目录
        </button>
      </div>

      <div className={settings.row}>
        <span>
          <span>自动保存</span>

          <small>
            {prefs.directory ? "执行勾选的操作时，另存一份到上述目录" : "先选择快速保存目录，再勾选触发动作"}
          </small>
        </span>

        <div className={styles.choices}>
          {choices.map(action => {
            return (
              <button
                key={action}
                className="btn"
                aria-pressed={prefs.automatic.includes(action)}
                disabled={busy || !prefs.directory}
                onClick={() => {
                  return toggle(action);
                }}>
                {titles[action]}
              </button>
            );
          })}
        </div>
      </div>

      <div className={settings.row}>
        <span>
          <span>退出后保留截图历史</span>
          <small>最多 24 张、128 MB。关闭后不再写入新记录，已有历史可在截图页清空。</small>
        </span>

        <div className={styles.choices}>
          {prefs.disk && (
            <select
              aria-label="历史保留天数"
              value={prefs.days}
              disabled={busy}
              onChange={e => {
                return void run(output.update({
                  days: Number(e.target.value)
                }));
              }}>
              {[
                1,
                7,
                30,
                90
              ].map(day => {
                return (
                  <option
                    key={day}
                    value={day}>
                    {`${day} 天`}
                  </option>
                );
              })}
            </select>
          )}

          <input
            type="checkbox"
            role="switch"
            aria-label="退出后保留截图历史"
            disabled={busy}
            checked={prefs.disk}
            onChange={event => {
              return void run(output.update({
                disk: event.target.checked
              }));
            }} />
        </div>
      </div>
    </>
  );
}
