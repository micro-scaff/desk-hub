import {
  useId
} from "react";

import {
  Check
} from "lucide-react";

import t from "@/i18";
import {
  Segments
} from "@/shared/components";

import settings from "../../Settings.module.css";
import type IOptions from "./IOptions";
import SaveDirectory from "./SaveDirectory";
import styles from "./Capture.module.css";

const titles = {
  capture: "common:afterCapture",
  copy: "common:autoSaveOnCopy",
  pin: "common:pin",
  extract: "common:extractText"
} as const;

const retentionDays = [
  1,
  7,
  30,
  90
];

const choices = [
  "capture",
  "copy",
  "pin",
  "extract"
] as const;

/**
 * 配置截图的自动保存规则，目录不可用时禁用选择。
 * @param options 当前配置及更新方法。
 * @returns 截图保存与历史保留设置。
 */
export default function SaveOptions(options: IOptions): React.JSX.Element {
  const {
    prefs, busy, run
  } = options;

  const {
    output
  } = window.deskHub;

  const hintId = useId();

  const retention = retentionDays.map(days => {
    return {
      value: days,
      label: days === 1 ? t("common:oneDay") : t("common:days", {
        value1: String(days)
      })
    };
  });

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
          <span>
            {t("common:autoSave")}
          </span>
        </span>

        <div
          className={styles.choices}
          role="group"
          aria-label={t("common:actionsThatAutoSaveScreenshots")}>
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

                {t(titles[action])}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`${settings.row} ${styles.history}`}>
        <span>
          <span>
            {t("common:keepScreenshotHistoryAfterExit")}
          </span>

          <small id={hintId}>
            {t("common:upTo24ImagesAnd128MBDisabling")}
          </small>
        </span>

        <div className={styles.retention}>
          {prefs.disk && (
            <Segments
              label={t("common:historyRetentionInDays")}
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
            aria-label={t("common:keepScreenshotHistoryAfterExit")}
            aria-describedby={hintId}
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
