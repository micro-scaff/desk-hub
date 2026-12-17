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
import SendOptions from "./SendOptions";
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
    void window.deskHub.output.
        settings().
        then(setPrefs).
        catch(error => {
          return setMessage(describeError(error));
        });
  }, []);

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
        <ScanLine size={18} />
        截屏与贴图
      </h2>

      <div className={settings.group}>
        {prefs && (
          <>
            <SaveOptions
              prefs={prefs}
              busy={busy}
              run={run} />

            <SendOptions
              key={prefs.application}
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

        {message && (
          <p
            role="alert"
            className={styles.error}>
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
