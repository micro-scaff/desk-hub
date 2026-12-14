import {
  useState
} from "react";
import type {
  KeyboardEvent
} from "react";

import {
  Keyboard,
  RotateCcw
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
  busy: boolean;
  onChange: (value: Partial<Pick<ISettings, "shortcut" | "closeToTray">>) => Promise<void>;
  onError: (message: string) => void;
}

export default function General({
  shortcut, closeToTray, busy, onChange, onError
}: IGeneralProps): React.JSX.Element {
  const [
    recording,
    setRecording
  ] = useState(false);

  function record(event: KeyboardEvent<HTMLButtonElement>): void {
    if (!recording) {
      return;
    }

    if (event.key === "Tab") {
      return;
    }

    event.preventDefault();

    if (event.key === "Escape") {
      setRecording(false);

      return;
    }

    const next = keyCombination(event);

    if (next) {
      setRecording(false);
      void onChange({
        shortcut: next
      });
    } else if (![
      "Shift",
      "Control",
      "Alt",
      "Meta"
    ].includes(event.key)) {
      onError("请配合 Ctrl、Alt 或 ⌘ 按下字母、数字或 F1 至 F12。");
    }
  }

  const text = shortcut.replace("Command", "⌘").replace("Control", "Ctrl");

  const label = window.deskHub.mac ? text.replace("Alt", "⌥") : text;

  return (
    <section>
      <h2>通用</h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>截图快捷键</span>

          <div className={styles.shortcut}>
            <button
              className="btn"
              disabled={busy}
              onClick={() => {
                return setRecording(true);
              }}
              onBlur={() => {
                return setRecording(false);
              }}
              onKeyDown={record}>
              <Keyboard size={16} />
              {recording ? "按下新的快捷键…" : label.replaceAll("+", " + ")}
            </button>

            <button
              title="恢复默认快捷键"
              aria-label="恢复默认快捷键"
              disabled={busy}
              onClick={() => {
                return onChange({
                  shortcut: defaultSettings(window.deskHub.mac).shortcut
                });
              }}>
              <RotateCcw size={16} />
            </button>
          </div>
        </div>

        <label className={settings.row}>
          关闭窗口后常驻
          {window.deskHub.mac ? "菜单栏" : "系统托盘"}

          <input
            type="checkbox"
            role="switch"
            checked={closeToTray}
            disabled={busy}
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
