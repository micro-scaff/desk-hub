import {
  Info,
  RotateCcw
} from "lucide-react";

import t from "@/i18";

import settings from "../../Settings.module.css";
import UpdateRows from "./UpdateRows";

/**
 * 显示版本更新信息和开发环境的引导重播入口。
 * @param props 关于页面属性。
 * @param props.release 最近一次成功的更新检查结果。
 * @param props.autoCheck Windows 是否允许每天自动检查。
 * @param props.busy 是否正在保存设置。
 * @param props.onReplayGuide 在当前窗口重播完整使用引导。
 * @param props.save 持久化开关状态。
 * @returns 关于设置区域。
 */
export default function About({
  release, autoCheck, busy, save, onReplayGuide
}: {
  release?: Awaited<ReturnType<typeof window.deskHub.checkForUpdates>>;
  autoCheck: boolean;
  busy: boolean;
  onReplayGuide: () => void;
  save: (patch: { autoCheckUpdates: boolean }) => Promise<boolean>;
}): React.JSX.Element {
  return (
    <section>
      <h2>
        <Info
          size={18}
          aria-hidden />

        {t("common:about")}
      </h2>

      <div className={settings.group}>
        <UpdateRows release={release} />

        {window.deskHub.windows && (
          <label className={settings.row}>
            <span>
              {t("common:autoCheckUpdates")}

              <small>
                {t("common:autoCheckUpdatesHint")}
              </small>
            </span>

            <input
              type="checkbox"
              role="switch"
              aria-label={t("common:autoCheckUpdates")}
              checked={autoCheck}
              disabled={busy}
              onChange={event => {
                void save({
                  autoCheckUpdates: event.target.checked
                });
              }} />
          </label>
        )}

        {import.meta.env.DEV && (
          <div className={settings.row}>
            <span>
              {t("onboarding:guide")}

              <small>
                {t("onboarding:replayHint")}
              </small>
            </span>

            <button
              type="button"
              className="btn"
              aria-haspopup="dialog"
              onClick={onReplayGuide}>
              <RotateCcw
                size={16}
                aria-hidden />

              {t("onboarding:replay")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
