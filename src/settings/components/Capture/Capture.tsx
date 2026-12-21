import {
  useEffect,
  useState
} from "react";

import {
  ScanLine
} from "lucide-react";

import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";
import {
  describeError
} from "@/shared/utils/image";

import settings from "../../Settings.module.css";
import SaveOptions from "./SaveOptions";
import styles from "./Capture.module.css";

export default function Capture(): React.JSX.Element {
  const [
    prefs,
    setPrefs
  ] = useState<IOutputSettings>();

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
    let current = true;

    void output.settings().then(result => {
      if (current) {
        setPrefs(result);
      }
    }).catch(error => {
      if (current) {
        setMessage(describeError(error));
      }
    });

    return () => {
      current = false;
    };
  }, [
    output
  ]);

  async function run(result: Promise<IOutputSettings>): Promise<void> {
    setBusy(true);
    setMessage("");

    try {
      setPrefs(await result);
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>
        <ScanLine
          size={18}
          aria-hidden />
        截屏与贴图
      </h2>

      <div className={settings.group}>
        {!prefs && !message && (
          <p
            role="status"
            className={styles.notice}>
            正在读取截屏与贴图设置…
          </p>
        )}

        {message && (
          <div className={styles.notice}>
            <p role="alert">
              {message}
            </p>

            {!prefs && (
              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  void run(output.settings());
                }}>
                重新读取
              </button>
            )}
          </div>
        )}

        {prefs && (
          <>
            <label className={settings.row}>
              <span>
                <span>截图时隐藏主窗口</span>
                <small>关闭时按屏幕原样截图。滚动截图始终隐藏主窗口。</small>
              </span>

              <input
                type="checkbox"
                role="switch"
                aria-label="截图时隐藏主窗口"
                checked={prefs.hideMainWindow}
                disabled={busy}
                onChange={event => {
                  return void run(output.update({
                    hideMainWindow: event.target.checked
                  }));
                }} />
            </label>

            <SaveOptions
              prefs={prefs}
              busy={busy}
              run={run} />

            {!window.deskHub.mac && (
              <label className={settings.row}>
                <span>
                  <span>配合 Listary 保存</span>
                  <small>另存为时暂时隐藏截屏浮层或当前贴图</small>
                </span>

                <input
                  type="checkbox"
                  role="switch"
                  checked={prefs.listary}
                  disabled={busy}
                  onChange={event => {
                    return void run(output.update({
                      listary: event.target.checked
                    }));
                  }} />
              </label>
            )}
          </>
        )}
      </div>
    </section>
  );
}
