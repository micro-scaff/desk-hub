import {
  useState
} from "react";

import {
  ExternalLink,
  RefreshCw
} from "lucide-react";

import t from "@/i18";

import settings from "../../Settings.module.css";
import WindowsUpdate from "./WindowsUpdate";

const failures = {
  check: "common:checkFailedCheckYourNetworkAndTryAgain",
  open: "common:couldNotOpenTheReleasePageTryAgain",
  download: "common:updateDownloadFailed",
  install: "common:updateInstallFailed"
};

type TAction = keyof typeof failures;

/**
 * 在关于页显示版本检查和更新操作，下载进度以主进程推送为准。
 * @param props 版本信息。
 * @param props.release 最近的版本检查或更新进度。
 * @returns 版本检查和可选的更新操作行。
 */
export default function UpdateRows({
  release
}: { release?: Awaited<ReturnType<typeof window.deskHub.checkForUpdates>> }): React.JSX.Element {
  const [
    pending,
    setPending
  ] = useState<TAction>();

  const [
    failure,
    setFailure
  ] = useState<{
    release: typeof release;
    message: string;
  }>();

  const error = failure && failure.release === release ? failure.message : "";

  const proxyHost = release?.proxyHost ?? release?.downloadProxyHost;

  const phase = release?.windows?.phase;

  const busy = Boolean(pending) || phase === "downloading" || phase === "installing";

  async function run(action: TAction): Promise<void> {
    if (busy) {
      return;
    }

    setPending(action);
    setFailure(undefined);

    try {
      if (action === "open") {
        await window.deskHub.openRelease();
      } else if (action === "check") {
        await window.deskHub.checkForUpdates();
      } else if (release?.latest) {
        if (action === "install") {
          await window.deskHub.installUpdate(release.latest);
        } else {
          await window.deskHub.downloadUpdate(release.latest);
        }
      }
    } catch {

      // 收到主进程推送的失败状态后，优先显示具体的校验或安装原因。
      setFailure({
        release,
        message: t(failures[action])
      });
    } finally {
      setPending(undefined);
    }
  }

  return (
    <>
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
          disabled={busy || phase === "ready"}
          onClick={() => {
            void run("check");
          }}>
          <RefreshCw
            size={16}
            aria-hidden />

          {t(pending === "check" ? "common:pleaseWait" : "common:checkForUpdates")}
        </button>
      </div>

      {release?.latest && (release.windows ? (
        <WindowsUpdate
          version={release.latest}
          update={release.windows}
          disabled={busy}
          onAction={run} />
      ) : (
        <div className={settings.row}>
          <span>
            <span>
              {t("common:deskhubIsAvailable", {
                value1: release.latest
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
              void run("open");
            }}>
            <ExternalLink
              size={16}
              aria-hidden />

            {t("common:download")}
          </button>
        </div>
      ))}
    </>
  );
}
