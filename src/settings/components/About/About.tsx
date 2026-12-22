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

export default function About({
  release
}: {release?: Awaited<ReturnType<typeof window.deskHub.checkForUpdates>>}): React.JSX.Element {
  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    error,
    setError
  ] = useState("");

  async function run(open: boolean): Promise<void> {
    setBusy(true);
    setError("");

    try {
      if (open) {
        await window.deskHub.openRelease();
      } else {
        await window.deskHub.checkForUpdates();
      }
    } catch {
      setError(t((open) ? "common:couldNotOpenTheReleasePageTryAgain" : "common:checkFailedCheckYourNetworkAndTryAgain"));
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
              {error || (release ? t("common:currentVersion", {
                value1: String(release.current),
                value2: (release.latest ? "" : " · 已是最新版本")
              }) : t("common:checkGitHubReleasesForUpdates"))}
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
