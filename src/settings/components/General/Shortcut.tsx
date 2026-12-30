import {
  useId,
  useRef,
  useState
} from "react";

import {
  ChevronDown,
  Keyboard,
  RotateCcw
} from "lucide-react";

import t from "@/i18";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import type IProps from "./IPropsShortcut";
import {
  defaultSettings,
  normalizeShortcut
} from "../../schema";
import normalizeRefreshShortcut from "../../schema/normalizeRefreshShortcut";
import settings from "../../Settings.module.css";
import useShortcutRecorder from "./useShortcutRecorder";
import needsConfirmation from "./needsConfirmation";
import ManualShortcut from "./ManualShortcut";
import styles from "./General.module.css";

/**
 * 录制或手动设置截图和刷新快捷键。
 * @param props 当前快捷键、冲突检测所需的另一快捷键和保存操作。
 * @returns 带校验提示的快捷键设置行。
 */
export default function Shortcut(props: IProps): React.JSX.Element {
  const {
    shortcut, other, refresh = false, screenshot, busy, save
  } = props;

  const hintId = useId();

  const manualRef = useRef<HTMLButtonElement>(null);

  const [
    draft,
    setDraft
  ] = useState<string>();

  const {
    mac
  } = window.deskHub;

  const label = t(refresh ? "common:refreshCaptureKey" : "common:captureKey");

  const restore = t(refresh ? "common:resetRefreshKey" : "common:resetCaptureKey");

  const standard = defaultSettings(mac)[refresh ? "refreshShortcut" : "shortcut"];

  const parts = shortcut.split("+").map(key => {
    return shortcutLabel(key, mac);
  });

  const tip = t(refresh ? "common:refreshHint" : (mac ? "common:macKeyHint" : "common:keyHint"));

  function validate(value: string): string {
    if (value === other) {
      return t(refresh ? "common:takenByCapture" : "common:takenByRefresh");
    }

    if (refresh) {
      return normalizeRefreshShortcut(value, mac) ? "" : t("common:unsupportedRefresh");
    }

    return normalizeShortcut(value, mac) ? "" : t("common:fnKeys");
  }

  const recorder = useShortcutRecorder({
    refresh,
    busy,
    validate,
    accept: next => {
      if (!refresh && needsConfirmation(next)) {
        setDraft(next);
      } else if (next !== shortcut) {
        void save(next);
      }
    }
  });

  const hint = recorder.recording ? t("common:pressANewShortcutOrEscToCancel") : (screenshot ? tip : t("common:appliesWhenScreenshotIsEnabled"));

  function close(): void {
    setDraft(undefined);
    requestAnimationFrame(() => {
      manualRef.current?.focus();
    });
  }

  return (
    <div
      className={`${settings.row} ${styles.hotkey}`}
      role="group"
      aria-label={label}>
      <div className={styles.summary}>
        <span>
          <span>
            {label}
          </span>

          <small
            id={hintId}
            role={recorder.error ? "alert" : undefined}>
            {recorder.error || hint}
          </small>
        </span>

        <div className={styles.shortcut}>
          <button
            className={styles.record}
            aria-label={recorder.recording ? t("common:pressNew", {
              value1: label
            }) : t("common:changeCurrently", {
              value1: label,
              value2: String(parts.join("+"))
            })}
            aria-pressed={recorder.recording}
            aria-describedby={hintId}
            disabled={busy}
            onClick={() => {
              setDraft(undefined);
              recorder.toggle();
            }}
            onBlur={recorder.stop}
            onKeyDown={recorder.record}>
            <Keyboard
              size={17}
              aria-hidden />

            {recorder.recording ? t("common:pressANewShortcut") : parts.map(key => {
              return (
                <kbd key={key}>
                  {key}
                </kbd>
              );
            })}
          </button>

          <button
            ref={manualRef}
            className={styles.manual}
            aria-label={t("common:manuallySet", {
              value1: label
            })}
            disabled={busy}
            aria-expanded={Boolean(draft)}
            onClick={() => {
              return setDraft(draft ? undefined : shortcut);
            }}>
            {t("common:setManually")}

            <ChevronDown
              size={15}
              aria-hidden />
          </button>

          <button
            className={styles.restore}
            title={restore}
            aria-label={restore}
            disabled={busy || shortcut === standard}
            onClick={() => {
              if (validate(standard)) {
                setDraft(standard);

                return;
              }

              setDraft(undefined);
              void save(standard);
            }}>
            <RotateCcw
              size={16}
              aria-hidden />
          </button>
        </div>
      </div>

      {draft && (
        <ManualShortcut
          label={label}
          refresh={refresh}
          validate={validate}
          value={draft}
          change={setDraft}
          saved={shortcut}
          busy={busy}
          save={save}
          close={close} />
      )}
    </div>
  );
}
