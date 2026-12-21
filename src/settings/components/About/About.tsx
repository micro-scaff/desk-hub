import {
  useState
} from "react";

import {
  ExternalLink,
  Info,
  RefreshCw
} from "lucide-react";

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
      setError(open ? "未能打开发布页，请重试" : "检查失败，请检查网络后重试");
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
        关于
      </h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>
            <span>版本更新</span>

            <small role={error ? "alert" : "status"}>
              {error || (release ? `当前版本 ${release.current}${release.latest ? "" : " · 已是最新版本"}` : "检查 GitHub Releases 中的新版本")}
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

            {busy ? "请稍候…" : "检查更新"}
          </button>
        </div>

        {release?.latest && (
          <div className={settings.row}>
            <span>
              <span>
                {`DeskHub ${release.latest} 已发布`}
              </span>

              <small>在浏览器中查看更新内容并下载安装包。</small>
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
              前往下载
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
