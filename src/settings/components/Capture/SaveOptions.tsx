import {
  Check
} from "lucide-react";

import {
  Segments
} from "@/shared/components";

import settings from "../../Settings.module.css";
import type IOptions from "./IOptions";
import SaveDirectory from "./SaveDirectory";
import styles from "./Capture.module.css";

const titles = {
  copy: "复制",
  pin: "贴图",
  extract: "提取文字"
};

const retention = [
  1,
  7,
  30,
  90
].map(days => {
  return {
    value: days,
    label: `${days} 天`
  };
});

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
      <SaveDirectory
        prefs={prefs}
        busy={busy}
        run={run} />

      <div className={settings.row}>
        <span>
          <span>自动保存</span>

          <small>
            {prefs.directory ? "执行勾选的操作时，将截图另存到上述目录" : "请先更改截图保存目录"}
          </small>
        </span>

        <div
          className={styles.choices}
          role="group"
          aria-label="自动保存截图的操作">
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
                <Check
                  strokeWidth={2.5}
                  aria-hidden />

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
            <Segments
              label="历史保留天数"
              hideLabel
              className={styles.days}
              value={prefs.days}
              options={retention}
              disabled={busy}
              onChange={days => {
                void run(output.update({
                  days
                }));
              }} />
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
