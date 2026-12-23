import {
  useState
} from "react";

import {
  ExternalLink,
  Info,
  RefreshCw
} from "lucide-react";

import t from "@/i18";

import settings from "../../Settings.module.css";

/**
 * 显示应用版本、代理信息和下载入口。
 * @param props 关于页面属性
 * @param props.release 最近一次成功的更新检查结果
 * @returns 关于设置区域
 */
export default function About({
  release
}: {release?: Awaited<ReturnType<typeof window.deskHub.checkForUpdates>>}): React.JSX.Element {
  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    failure,
    setFailure
  ] = useState<{
    release: typeof release;
    message: string;
  }>();

  // 错误只属于当时的检查结果，自动检查成功后不再遮挡新状态。
  const error = failure && failure.release === release ? failure.message : "";

  const proxyHost = release?.proxyHost ?? release?.downloadProxyHost;

  async function run(open: boolean): Promise<void> {
    setBusy(true);
    setFailure(undefined);

    try {
      if (open) {
        await window.deskHub.openRelease();
      } else {
        await window.deskHub.checkForUpdates();
      }
    } catch {
      setFailure({
        release,
        message: t(open ? "common:couldNotOpenTheReleasePageTryAgain" : "common:checkFailedCheckYourNetworkAndTryAgain")
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>
        <Info
          size={18}
          aria-hidden />

        {t("common:about")}
      </h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>
            <span>
              {t("common:updates")}
            </span>

            <small role={error ? "alert" : "status"}>
              {error || (release ? (
                <>
                  {t("common:currentVersion", {
                    value1: release.current
                  })}

                  {!release.latest && ` · ${t("common:upToDate")}`}
                </>
              ) : t("common:checkGitHubReleasesForUpdates"))}

              {proxyHost && (!error || release?.latest) && ` · ${t(release?.proxyHost ? "common:updateProxy" : "common:downloadProxy", {
                host: proxyHost
              })}`}
            </small>
          </span>

          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => {
              void run(false);
            }}>
            <RefreshCw
              size={16}
              aria-hidden />

            {t((busy) ? "common:pleaseWait" : "common:checkForUpdates")}
          </button>
        </div>

        {release?.latest && (
          <div className={settings.row}>
            <span>
              <span>
                {t("common:deskhubIsAvailable", {
                  value1: String(release.latest)
                })}
              </span>

              <small>
                {t("common:viewReleaseNotesAndDownloadTheInstallerIn")}
              </small>
            </span>

            <button
              type="button"
              className="btn primary"
              disabled={busy}
              onClick={() => {
                void run(true);
              }}>
              <ExternalLink
                size={16}
                aria-hidden />

              {t("common:download")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
