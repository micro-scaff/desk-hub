import {
  useEffect,
  useState
} from "react";

import type {
  IEngine
} from "../../types";
import message from "../../utils/message";
import styles from "./setup.module.css";

const api = window.deskHub.recorder;

/**
 * 自动检测已安装的本地字幕资源，只有缺少模型时才提供一次性下载入口。
 * @returns 离线识别状态和必要的恢复操作。
 */
export default function Engine(): React.JSX.Element {
  const [
    engine,
    setEngine
  ] = useState<IEngine>();

  const [
    failure,
    setFailure
  ] = useState(false);

  const [
    busy,
    setBusy
  ] = useState(false);

  useEffect(() => {
    let active = true;

    void api.engine().then(result => {
      if (active) {
        setEngine(result);
      }
    }).catch(() => {
      if (active) {
        setFailure(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  function repair(): void {
    setFailure(false);
    setBusy(true);
    void api.configure("download").then(setEngine).catch(() => {
      setFailure(true);
    }).finally(() => {
      setBusy(false);
    });
  }

  if (!engine) {
    return (
      <small role="status">
        {message(failure ? "missing" : "engineChecking")}
      </small>
    );
  }

  const available = Boolean(engine.cli && engine.model);

  return (
    <div className={styles.engine}>
      <small role="status">
        {message(available ? "ready" : (engine.cli ? "install" : "missing"))}
      </small>

      {engine.cli && !engine.model && (
        <button
          type="button"
          disabled={busy}
          className="btn"
          onClick={repair}>
          {message(busy ? "engineDownload" : "download")}
        </button>
      )}

      {failure && (
        <div role="alert">
          {message("engineFailed")}
        </div>
      )}
    </div>
  );
}
