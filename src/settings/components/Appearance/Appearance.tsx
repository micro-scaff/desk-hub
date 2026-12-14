import {
  useState
} from "react";

import {
  Check,
  Monitor,
  Moon,
  Sun
} from "lucide-react";

import {
  isHex,
  presets
} from "@/theme/defaults";

import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import styles from "./Appearance.module.css";

const modes = [
  {
    id: "system",
    name: "跟随系统",
    icon: Monitor
  },
  {
    id: "light",
    name: "浅色",
    icon: Sun
  },
  {
    id: "dark",
    name: "深色",
    icon: Moon
  }
] as const;

interface IAppearanceProps {
  appearance: ISettings["appearance"];
  busy: boolean;
  onChange: (value: Partial<ISettings["appearance"]>) => Promise<void>;
  onError: (message: string) => void;
}

export default function Appearance({
  appearance, busy, onChange, onError
}: IAppearanceProps): React.JSX.Element {

  // 编辑期间保留尚未输入完整的颜色，失焦或回车时再校验并保存。
  const [
    color,
    setColor
  ] = useState<string>();

  function commitColor(): void {
    if (color === undefined) {
      return;
    }

    const hex = color.trim().replace(/^#?/, "#").toUpperCase();

    if (!isHex(hex)) {
      setColor(undefined);
      onError("请输入六位十六进制色值，例如 #8050C7。");
    } else if (hex === appearance.primaryColor) {
      setColor(undefined);
      onError("");
    } else {
      setColor(hex);
      void onChange({
        primaryColor: hex
      }).finally(() => {
        setColor(undefined);
      });
    }
  }

  return (
    <section>
      <h2>外观</h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>显示模式</span>

          <div className={styles.segment}>
            {modes.map(({
              id, name, icon
            }) => {
              const Icon = icon;

              return (
                <button
                  key={id}
                  aria-pressed={appearance.mode === id}
                  disabled={busy}
                  onClick={() => {
                    return onChange({
                      mode: id
                    });
                  }}>
                  <Icon size={15} />
                  {name}
                </button>
              );
            })}
          </div>
        </div>

        <div className={settings.row}>
          <span>主题色</span>

          <div className={styles.palette}>
            {presets.map(({
              color, name
            }) => {
              return (
                <button
                  key={name}
                  title={name}
                  aria-label={name}
                  aria-pressed={color === appearance.primaryColor}
                  disabled={busy}
                  onClick={() => {
                    return onChange({
                      primaryColor: color
                    });
                  }}
                  style={{
                    background: color
                  }}>
                  {color === appearance.primaryColor && (
                    <Check
                      size={15}
                      strokeWidth={3} />
                  )}
                </button>
              );
            })}

            <input
              type="text"
              aria-label="自定义主题色"
              value={color ?? appearance.primaryColor}
              maxLength={7}
              onChange={event => {
                return setColor(event.target.value);
              }}
              onBlur={commitColor}
              onKeyDown={event => {
                if (event.key === "Enter") {
                  event.currentTarget.blur();
                } else if (event.key === "Escape") {
                  setColor(undefined);
                }
              }} />
          </div>
        </div>
      </div>
    </section>
  );
}
