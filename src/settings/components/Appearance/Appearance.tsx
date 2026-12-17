import {
  useId,
  useState
} from "react";

import {
  Check,
  Palette
} from "lucide-react";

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

export default function Appearance({
  appearance, busy, onChange
}: IAppearanceProps): React.JSX.Element {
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
        外观
      </h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>显示模式</span>

          <ModePicker
            mode={appearance.mode}
            busy={busy}
            change={mode => {
              void onChange({
                mode
              });
            }} />
        </div>

        <div className={settings.row}>
          <span>
            主题色
            {invalid && (
              <small
                role="alert"
                id={errorId}>
                请输入六位色值，如 #8050C7
              </small>
            )}
          </span>

          <div
            className={styles.palette}
            role="group"
            aria-label="主题色">
            {presets.map(({
              color, name
            }) => {
              return (
                <button
                  key={name}
                  title={name}
                  aria-label={name}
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
              <span
                style={{
                  background: isHex(hex) ? hex : appearance.primaryColor
                }} />

              <input
                type="text"
                aria-label="自定义主题色"
                aria-invalid={invalid}
                aria-describedby={invalid ? errorId : undefined}
                readOnly={busy}
                value={color ?? appearance.primaryColor}
                maxLength={7}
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
                  if (event.key === "Enter") {
                    commitColor(hex);
                  } else if (event.key === "Escape") {
                    reset();
                  }
                }} />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
