import {
  useId,
  useState
} from "react";

import {
  Check,
  Palette
} from "lucide-react";

import t from "@/i18";
import {
  isHex,
  presets
} from "@/theme/defaults";

import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import ModePicker from "../ModePicker/ModePicker";
import styles from "./Appearance.module.css";

interface IAppearanceProps {
  appearance: ISettings["appearance"];
  busy: boolean;
  onChange: (value: Partial<ISettings["appearance"]>) => Promise<boolean>;
}

/**
 * 选择明暗模式、侧边栏样式和主题色。
 * @param props 外观偏好、保存状态和变更回调。
 * @returns 外观设置分区。
 */
export default function Appearance(props: IAppearanceProps): React.JSX.Element {
  const {
    appearance, busy, onChange
  } = props;

  const errorId = useId();

  const [
    color,
    setColor
  ] = useState<string>();

  const [
    invalid,
    setInvalid
  ] = useState(false);

  const hex = (color ?? appearance.primaryColor).trim().replace(/^#?/, "#").toUpperCase();

  function reset(): void {
    setColor(undefined);
    setInvalid(false);
  }

  function commitColor(value: string): void {
    if (busy) {
      return;
    }

    if (!isHex(value)) {
      setInvalid(true);

      return;
    }

    if (value === appearance.primaryColor) {
      reset();

      return;
    }

    void onChange({
      primaryColor: value
    }).then(saved => {
      if (saved) {
        reset();
      }
    });
  }

  return (
    <section>
      <h2>
        <Palette
          size={18}
          aria-hidden />

        {t("common:appearance")}
      </h2>

      <div className={settings.group}>
        <ModePicker
          appearance={appearance}
          busy={busy}
          onChange={onChange} />

        <div className={settings.row}>
          <span>
            {t("common:accentColor")}
          </span>

          <div
            className={styles.palette}
            role="group"
            aria-label={t("common:accentColor")}>
            {presets.map(({
              color, name
            }) => {
              return (
                <button
                  key={name}
                  title={t(name)}
                  aria-label={t(name)}
                  aria-pressed={color === appearance.primaryColor}
                  aria-disabled={busy}
                  onClick={() => {
                    commitColor(color);
                  }}
                  style={{
                    background: color
                  }}>
                  {color === appearance.primaryColor && (
                    <Check
                      size={16}
                      strokeWidth={3}
                      aria-hidden />
                  )}
                </button>
              );
            })}

            <label className={styles.custom}>
              <span>
                {t("common:custom")}
              </span>

              <span
                aria-hidden
                style={{
                  background: isHex(hex) ? hex : appearance.primaryColor
                }} />

              <input
                type="text"
                aria-label={t("common:customAccentColor")}
                aria-invalid={invalid}
                aria-describedby={invalid ? errorId : undefined}
                autoComplete="off"
                spellCheck={false}
                readOnly={busy}
                value={color ?? appearance.primaryColor}
                maxLength={9}
                onFocus={event => {
                  event.currentTarget.select();
                }}
                onChange={event => {
                  setInvalid(false);
                  setColor(event.target.value);
                }}
                onBlur={() => {
                  if (color !== undefined) {
                    commitColor(hex);
                  }
                }}
                onKeyDown={event => {
                  if (event.nativeEvent.isComposing) {
                    return;
                  }

                  if (event.key === "Enter") {
                    commitColor(hex);
                  } else if (event.key === "Escape") {
                    event.preventDefault();
                    reset();
                  }
                }} />
            </label>

            {invalid && (
              <small
                role="alert"
                id={errorId}>
                {t("common:enterASixDigitHexColorEG")}
              </small>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
