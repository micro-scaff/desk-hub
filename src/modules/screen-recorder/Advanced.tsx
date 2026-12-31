import {
  useLayoutEffect,
  useRef,
  useState
} from "react";

import {
  ArrowLeft
} from "lucide-react";

import type ISetup from "./ISetup";
import message from "./message";
import SettingsHome from "./setup/SettingsHome";
import DeviceOptions from "./setup/DeviceOptions";
import Effects from "./setup/Effects";
import Timer from "./setup/Timer";
import Captions from "./setup/Captions";
import switches from "./setup/switch.module.css";
import styles from "./setup.module.css";

type TPage = "effects" | "audioOptions" | "caption" | "timer";

interface IProps extends ISetup {
  preset: (name: string) => void;
  showSource: () => void;
}

/**
 * 配置页只在侧栏内部切换，返回时将键盘焦点还给触发入口。
 * @param props 录制设置、预设与取景切换回调。
 * @returns 当前分组或录制设置总览。
 */
export default function Advanced(props: IProps): React.JSX.Element {
  const {
    value, change, preset, showSource
  } = props;

  const [
    current,
    setCurrent
  ] = useState<TPage>();

  const panelRef = useRef<HTMLElement>(null);

  const focusRef = useRef("");

  useLayoutEffect(() => {
    const root = panelRef.current;

    if (!root) {
      return;
    }

    if (current) {
      root.scrollTop = 0;
      root.querySelector<HTMLButtonElement>("[data-back]")?.focus();
    } else if (focusRef.current) {
      root.querySelector<HTMLButtonElement>(`[data-section="${CSS.escape(focusRef.current)}"]`)?.focus();
      focusRef.current = "";
    }
  }, [
    current
  ]);

  function toggle(key: keyof typeof value, enabled: boolean): void {
    if (key === "burnLive" && enabled) {
      change({
        burnLive: true,
        auto: false
      });
    } else if (key === "auto" && enabled) {
      change({
        auto: true,
        burnLive: false
      });
    } else if (key === "live" && !enabled) {
      change({
        live: false,
        burnLive: false
      });
    } else {
      change({
        [key]: enabled
      });
    }
  }

  const check = (key: keyof typeof value): React.JSX.Element => {
    return (
      <label
        key={key}
        className={styles.toggle}>
        {message(key)}

        <input
          type="checkbox"
          role="switch"
          checked={value[key] === true}
          onChange={e => {
            toggle(key, e.target.checked);
          }} />
      </label>
    );
  };

  return (
    <aside
      ref={panelRef}
      className={styles.options}
      aria-label={message("setup")}
      onKeyDown={event => {
        if (!(current && event.key === "Escape" && !event.defaultPrevented)) {
          return;
        }

        event.stopPropagation();
        setCurrent(undefined);
      }}>
      {current ? (
        <>
          <div className={styles.head}>
            <button
              type="button"
              data-back
              title={message("backSettings")}
              aria-label={message("backSettings")}
              onClick={() => {
                setCurrent(undefined);
              }}>
              <ArrowLeft
                size={18}
                aria-hidden />
            </button>

            <h2>
              {message(current)}
            </h2>
          </div>

          <div className={`${styles.body} ${switches.group}`}>
            {current === "effects" && (
              <Effects
                {...props}
                check={check} />
            )}

            {current === "audioOptions" && (
              <DeviceOptions
                {...props}
                check={check} />
            )}

            {current === "caption" && (
              <Captions
                {...props}
                check={check} />
            )}

            {current === "timer" && (
              <Timer
                {...props}
                check={check} />
            )}
          </div>
        </>
      ) : (
        <SettingsHome
          {...props}
          check={check}
          preset={preset}
          open={key => {
            if (key === "effects") {
              showSource();
            }

            focusRef.current = key;
            setCurrent(key);
          }} />
      )}
    </aside>
  );
}
