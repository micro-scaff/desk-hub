import {
  useEffect,
  useId,
  useState
} from "react";

import {
  ScanLine
} from "lucide-react";

import t from "@/i18";
import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";
import {
  describeError
} from "@/shared/utils/image";

import settings from "../../Settings.module.css";
import type IOptions from "./IOptions";
import SaveOptions from "./SaveOptions";
import styles from "./Capture.module.css";

interface ISwitchProps extends IOptions {
  field: "hideMainWindow" | "keepDesktopPets" | "detectWindows" | "listary";
  title: string;
  hint: string;
}

function CaptureSwitch({
  prefs, busy, run, field, title, hint
}: ISwitchProps): React.JSX.Element {
  const hintId = useId();

  return (
    <label className={`${settings.row} ${styles.switchRow}`}>
      <span>
        {title}

        <small id={hintId}>
          {hint}
        </small>
      </span>

      <input
        type="checkbox"
        role="switch"
        aria-label={title}
        aria-describedby={hintId}
        checked={prefs[field]}
        disabled={busy}
        onChange={event => {
          void run(window.deskHub.output.update({
            [field]: event.target.checked
          }));
        }} />
    </label>
  );
}

/**
 * 加载并保存本机的取屏、保存和贴图设置。
 * @returns 截屏与贴图设置分区。
 */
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

        {t("common:screenshotsPins")}
      </h2>

      <div className={settings.group}>
        {!prefs && !message && (
          <p
            role="status"
            className={styles.notice}>
            {t("common:loadingScreenshotAndPinSettings")}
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
                {t("common:reloadSettings")}
              </button>
            )}
          </div>
        )}

        {prefs && (
          <>
            <CaptureSwitch
              prefs={prefs}
              busy={busy}
              run={run}
              field="hideMainWindow"
              title={t("common:hideMainWindowDuringCapture")}
              hint={t("common:whenDisabledCaptureTheScreenAsShownScrolling")} />

            <CaptureSwitch
              prefs={prefs}
              busy={busy}
              run={run}
              field="keepDesktopPets"
              title={t("common:keepDesktopPetsDuringCapture")}
              hint={t("common:keepDesktopPetsDuringCaptureHint")} />

            <CaptureSwitch
              prefs={prefs}
              busy={busy}
              run={run}
              field="detectWindows"
              title={t("common:detectWindows")}
              hint={t("common:detectWindowsHint")} />

            <SaveOptions
              prefs={prefs}
              busy={busy}
              run={run} />

            {!window.deskHub.mac && (
              <CaptureSwitch
                prefs={prefs}
                busy={busy}
                run={run}
                field="listary"
                title={t("common:saveWithListary")}
                hint={t("common:temporarilyHideTheScreenshotOverlayOrPinWhen")} />
            )}
          </>
        )}
      </div>
    </section>
  );
}
