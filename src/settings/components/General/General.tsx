import {
  useId,
  useState
} from "react";
import type {
  KeyboardEvent
} from "react";

import {
  Keyboard,
  RotateCcw,
  SlidersHorizontal
} from "lucide-react";

import {
  defaultSettings,
  normalizeShortcut
} from "../../schema";
import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import styles from "./General.module.css";

// 使用物理按键编码，避免输入法或 Shift 生成的字符影响快捷键识别。
function keyCombination(event: KeyboardEvent): string | undefined {
  const key = event.code.replace(/^(Key|Digit)/, "");

  const accelerator = [
    event.metaKey && "Command",
    event.ctrlKey && "Control",
    event.altKey && "Alt",
    event.shiftKey && "Shift",
    key
  ].filter(Boolean).join("+");

  return normalizeShortcut(accelerator, window.deskHub.mac);
}

interface IGeneralProps {
  shortcut: string;
  closeToTray: boolean;
  screenshot: boolean;
  busy: boolean;
  onChange: (value: Partial<Pick<ISettings, "shortcut" | "closeToTray">>) => Promise<boolean>;
}

export default function General({
  shortcut, closeToTray, screenshot, busy, onChange
}: IGeneralProps): React.JSX.Element {
  const hintId = useId();

  const [
    phase,
    setPhase
  ] = useState<"idle" | "recording" | "invalid">("idle");

  const recording = phase !== "idle";

  const {
    mac
  } = window.deskHub;

  const trayLabel = `关闭窗口后常驻${mac ? "菜单栏" : "系统托盘"}`;

  const standard = defaultSettings(mac).shortcut;

  const hint = {
    idle: screenshot ? "点击组合键可重新录制" : "启用屏幕截图后生效",
    recording: "按 Esc 取消录制",
    invalid: `请配合 ${mac ? "⌘、Ctrl 或 ⌥" : "Ctrl 或 Alt"} 按下字母、数字或 F1 至 F12`
  };

  function record(event: KeyboardEvent<HTMLButtonElement>): void {
    if (!recording || event.key === "Tab" || busy) {
      return;
    }

    event.preventDefault();

    if (event.key === "Escape") {
      setPhase("idle");

      return;
    }

    const next = keyCombination(event);

    if (next) {
      setPhase("idle");
      void onChange({
        shortcut: next
      });
    } else if (![
      "Shift",
      "Control",
      "Alt",
      "Meta"
    ].includes(event.key)) {
      setPhase("invalid");
    }
  }

  const text = shortcut.replace("Command", "⌘").replace("Control", "Ctrl");

  const label = mac ? text.replace("Alt", "⌥") : text;

  return (
    <section>
      <h2>
        <SlidersHorizontal
          size={18}
          aria-hidden />
        通用
      </h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>
            <span>截图快捷键</span>

            <small
              id={hintId}
              role={phase === "invalid" ? "alert" : undefined}>
              {hint[phase]}
            </small>
          </span>

          <div className={styles.shortcut}>
            <button
              className={styles.record}
              aria-label={recording ? "按下新的快捷键" : `更改截图快捷键，当前为 ${label}`}
              aria-pressed={recording}
              aria-describedby={hintId}
              aria-disabled={busy}
              onClick={() => {
                if (!busy) {
                  setPhase(recording ? "idle" : "recording");
                }
              }}
              onBlur={() => {
                setPhase("idle");
              }}
              onKeyDown={record}>
              <Keyboard
                size={17}
                aria-hidden />

              {recording ? "按下新的快捷键…" : label.split("+").map(key => {
                return (
                  <kbd key={key}>
                    {key}
                  </kbd>
                );
              })}
            </button>

            <button
              className={styles.restore}
              title="恢复默认快捷键"
              aria-label="恢复默认快捷键"
              disabled={busy || shortcut === standard}
              onClick={() => {
                return onChange({
                  shortcut: standard
                });
              }}>
              <RotateCcw
                size={16}
                aria-hidden />
            </button>
          </div>
        </div>

        <label className={settings.row}>
          <span>
            {trayLabel}

            <small>
              {closeToTray ? "关闭主窗口后，DeskHub 将在后台运行" : "关闭主窗口将退出 DeskHub"}
            </small>
          </span>

          <input
            type="checkbox"
            role="switch"
            aria-label={trayLabel}
            checked={closeToTray}
            aria-disabled={busy}
            onChange={() => {
              return onChange({
                closeToTray: !closeToTray
              });
            }} />
        </label>
      </div>
    </section>
  );
}
