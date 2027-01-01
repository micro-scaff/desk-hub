/**
 * 手动编辑截图快捷键，提供当前平台的默认截图组合。
 */
import {
  useLayoutEffect,
  useRef
} from "react";

import {
  TriangleAlert
} from "lucide-react";

import t from "@/i18";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import type IProps from "./IProps";
import ShortcutOptions from "./ShortcutOptions";
import defaultSettings from "../../schema/defaultSettings";
import shortcutModifiers from "../../schema/shortcutModifiers";
import needsConfirmation from "./needsConfirmation";
import styles from "./ManualShortcut.module.css";

/**
 * 手动组合快捷键并提示按键冲突。
 * @param props 快捷键草稿、校验方法、保存状态及编辑操作。
 * @returns 快捷键编辑面板。
 */
export default function ManualShortcut(props: IProps): React.JSX.Element {
  const {
    label, local, validate, value, change, saved, busy, save, close
  } = props;

  const ref = useRef<HTMLDivElement>(null);

  const {
    mac
  } = window.deskHub;

  const preset = local ? undefined : defaultSettings(mac).shortcut;

  const labelParams = {
    value1: label
  };

  const modifiers = shortcutModifiers(mac).filter(item => {
    return !local || item !== "Fn";
  });

  const parts = value.split("+");

  const key = parts.at(-1) ?? "";

  const preview = parts.map(item => {
    return shortcutLabel(item, mac);
  }).join(" + ");

  const error = validate(value);

  const warning = !local && needsConfirmation(value);

  useLayoutEffect(() => {
    ref.current?.focus({
      preventScroll: true
    });
    ref.current?.scrollIntoView({
      block: "nearest"
    });
  }, []);

  function toggle(name: string): void {
    const selected = modifiers.filter(item => {
      return (item === name ? !parts.includes(item) : parts.includes(item));
    });

    change([
      ...selected,
      key
    ].join("+"));
  }

  async function apply(): Promise<void> {
    if (!error && !busy && (await save(value))) {
      close();
    }
  }

  return (
    <div
      className={styles.panel}
      role="group"
      aria-label={t("common:manuallySet", labelParams)}
      ref={ref}
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing || busy) {
          return;
        }

        event.preventDefault();
        close();
      }}>
      <div className={styles.fields}>
        <div
          className={styles.modifiers}
          role="group"
          aria-label={t("common:modifierKeys", labelParams)}>
          {t("common:modifierKeys2")}

          {modifiers.map(name => {
            return (
              <button
                key={name}
                title={name}
                disabled={busy}
                aria-pressed={parts.includes(name)}
                onClick={() => {
                  return toggle(name);
                }}>
                {shortcutLabel(name, mac)}
              </button>
            );
          })}

          <button
            className={styles.clear}
            aria-label={t("common:clearModifierKeys", labelParams)}
            disabled={busy || parts.length === 1}
            onClick={() => {
              return change(key);
            }}>
            {t("common:clear")}
          </button>
        </div>

        <label>
          <span>
            {t("common:primaryKey")}
          </span>

          <ShortcutOptions
            local={local}
            label={t("common:primaryKey2", labelParams)}
            current={key}
            modifiers={parts.slice(0, -1)}
            disabled={busy}
            onChange={next => {
              change([
                ...parts.slice(0, -1),
                next
              ].join("+"));
            }} />
        </label>

        {preset && (
          <button
            className={styles.preset}
            title={t("common:enterDefaultCaptureShortcut")}
            disabled={busy}
            onClick={() => {
              return change(preset);
            }}>
            {preset.replaceAll("+", " + ")}
          </button>
        )}
      </div>

      <div className={styles.actions}>
        <div className={styles.preview}>
          <strong>
            {preview}
          </strong>

          {(error || warning) && (
            <span role="alert">
              <TriangleAlert
                size={15}
                aria-hidden />

              {error || t("common:globalShortcutWarning")}
            </span>
          )}
        </div>

        <button
          className="btn"
          disabled={busy}
          onClick={close}>
          {t("common:cancel")}
        </button>

        <button
          className="btn primary"
          disabled={busy || Boolean(error) || value === saved}
          onClick={apply}>
          {t("common:apply")}
        </button>
      </div>
    </div>
  );
}
