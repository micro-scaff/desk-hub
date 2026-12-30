import {
  Check
} from "lucide-react";

import t from "@/i18";

import settings from "../../Settings.module.css";
import type IOptions from "./IOptions";
import CacheOptions from "./CacheOptions";
import SaveDirectory from "./SaveDirectory";
import styles from "./Capture.module.css";

const titles = {
  capture: "common:afterCapture",
  copy: "common:autoSaveOnCopy",
  pin: "common:pin",
  extract: "common:extractText"
} as const;

const choices = [
  "capture",
  "copy",
  "pin",
  "extract"
] as const;

/**
 * 配置截图的自动保存规则，目录不可用时禁用选择。
 * @param options 当前配置及更新方法。
 * @returns 截图保存与缓存设置。
 */
export default function SaveOptions(options: IOptions): React.JSX.Element {
  const {
    prefs, busy, run
  } = options;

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
          <span>
            {t("common:autoSave")}
          </span>

          <small>
            {t("common:autoSaveCaptureHint")}
          </small>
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

      <CacheOptions />
    </>
  );
}
