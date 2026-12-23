import {
  Info
} from "lucide-react";

import t from "@/i18";

import settings from "../../Settings.module.css";
import UpdateRows from "./UpdateRows";

/**
 * 显示应用版本、代理信息和下载入口。
 * @param props 关于页面属性。
 * @param props.release 最近一次成功的更新检查结果。
 * @param props.autoCheck Windows 是否允许每天自动检查。
 * @param props.busy 是否正在保存设置。
 * @param props.save 持久化开关状态。
 * @returns 关于设置区域。
 */
export default function About({
  release, autoCheck, busy, save
}: {
  release?: Awaited<ReturnType<typeof window.deskHub.checkForUpdates>>;
  autoCheck: boolean;
  busy: boolean;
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
      </div>
    </section>
  );
}
