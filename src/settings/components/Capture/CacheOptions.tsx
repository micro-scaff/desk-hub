import {
  useEffect,
  useState
} from "react";

import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";

import settings from "../../Settings.module.css";
import styles from "./Capture.module.css";

/**
 * 统计尚未保存为独立文件的截图，允许单独清理缓存。
 * @returns 缓存用量和清理操作。
 */
export default function CacheOptions(): React.JSX.Element {
  const [
    stats,
    setStats
  ] = useState<Awaited<ReturnType<typeof window.deskHub.output.cacheStats>>>();

  const [
    confirm,
    setConfirm
  ] = useState(false);

  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    message,
    setMessage
  ] = useState("");

  const {
    output
  } = window.deskHub;

  useEffect(() => {
    let active = true;

    function update(): void {
      void output.cacheStats().then(next => {
        if (!active) {
          return;
        }

        setStats(next);
        setConfirm(false);
        setMessage("");
      }).catch(error => {
        if (active) {
          setMessage(describeError(error));
        }
      });
    }

    const off = output.onChanged(update);

    update();

    return () => {
      active = false;
      off();
    };
  }, [
    output
  ]);

  async function clear(): Promise<void> {
    setBusy(true);

    try {
      await output.remove("cache");
      setConfirm(false);
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={settings.row}>
      <span className={styles.details}>
        {t("common:captureCache")}

        {stats && (
          <small role="status">
            {t("common:captureCacheSize", {
              value1: String(stats.count),
              value2: stats.bytes > 0 && stats.bytes < 0.1 * 1024 * 1024 ? "< 0.1" : (stats.bytes / 1024 / 1024).toFixed(1)
            })}
          </small>
        )}

        <small>
          {t("common:captureCacheHint")}
        </small>

        {(confirm || message) && (
          <small role="alert">
            {message || t("common:confirmClearCache")}
          </small>
        )}
      </span>

      <div className={styles.actions}>
        {confirm && (
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              setConfirm(false);
              setMessage("");
            }}>
            {t("common:cancel")}
          </button>
        )}

        <button
          className={confirm ? "btn danger" : "btn"}
          disabled={busy || !stats?.count}
          onClick={() => {
            if (confirm) {
              void clear();
            } else {
              setConfirm(true);
            }
          }}>
          {t(confirm ? "common:confirmRemoveCache" : "common:clearCaptureCache")}
        </button>
      </div>
    </div>
  );
}
