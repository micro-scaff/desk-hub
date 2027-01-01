/**
 * 配置全局截图与窗口内的快捷键。
 */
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
import shortcutError from "./shortcutError";
import settings from "../../Settings.module.css";
import useShortcutRecorder from "./useShortcutRecorder";
import needsConfirmation from "./needsConfirmation";
import ManualShortcut from "./ManualShortcut";
import styles from "./General.module.css";

/**
 * 录制或手动设置单个截图操作的快捷键。
 * @param props 当前快捷键、已用按键、提示及保存操作。
 * @returns 带校验提示的快捷键设置行。
 */
export default function Shortcut(props: IProps): React.JSX.Element {
  const {
    shortcut, label, standard, tip, local, busy, save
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

  const restore = t("common:resetBinding", {
    label
  });

  const parts = shortcut.split("+").map(key => {
    return shortcutLabel(key, mac);
  });

  const labelParams = {
    value1: label,
    value2: parts.join("+")
  };

  const validate = shortcutError.bind(null, props, mac);

  const recorder = useShortcutRecorder({
    busy,
    local,
    validate,
    accept: next => {
      if (!local && needsConfirmation(next)) {
        setDraft(next);
      } else if (next !== shortcut) {
        void save(next);
      }
    }
  });

  const hint = recorder.recording ? t("common:pressANewShortcutOrEscToCancel") : tip;

  /**
   * 关闭手动设置并让焦点返回触发按钮。
   * @returns {void} 无返回值。
   */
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
            aria-label={t(recorder.recording ? "common:pressNew" : "common:changeCurrently", labelParams)}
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
            aria-label={t("common:manuallySet", labelParams)}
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
          local={local}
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
