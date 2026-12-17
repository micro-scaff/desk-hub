import {
  useId,
  useRef,
  useState
} from "react";
import type {
  KeyboardEvent
} from "react";

import {
  ChevronDown,
  Keyboard,
  RotateCcw
} from "lucide-react";

import shortcutLabel from "@/shared/utils/shortcutLabel";

import {
  defaultSettings
} from "../../schema";
import settings from "../../Settings.module.css";
import keyCombination from "./keyCombination";
import needsConfirmation from "./needsConfirmation";
import ManualShortcut from "./ManualShortcut";
import styles from "./General.module.css";

const modifier = /^(?:Shift|Control|Alt|AltGraph|Meta|Fn)$/;

interface IProps {
  shortcut: string;
  screenshot: boolean;
  busy: boolean;
  save: (next: string) => Promise<boolean>;
}

export default function Shortcut({
  shortcut, screenshot, busy, save
}: IProps): React.JSX.Element {
  const hintId = useId();

  const manualRef = useRef<HTMLButtonElement>(null);

  const [
    phase,
    setPhase
  ] = useState<"idle" | "recording" | "invalid">("idle");

  const [
    draft,
    setDraft
  ] = useState<string>();

  const recording = phase !== "idle";

  const {
    mac
  } = window.deskHub;

  const standard = defaultSettings(mac).shortcut;

  const parts = shortcut.split("+").map(key => {
    return shortcutLabel(key, mac);
  });

  const tip = mac ? "支持 Fn + 2 等组合，可直接录制或手动设置" : "点击快捷键录制，也可手动设置";

  const hint = {
    idle: screenshot ? tip : "启用屏幕截图后生效",
    recording: "请按下新的快捷键，按 Esc 取消",
    invalid: "暂不支持该组合，请尝试其他按键或手动设置"
  };

  function record(event: KeyboardEvent<HTMLButtonElement>): void {
    if (!recording || busy || event.key === "Tab" || event.nativeEvent.isComposing) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (event.key === "Escape") {
      setPhase("idle");

      return;
    }

    if (event.repeat || modifier.test(event.key) || event.code === "Fn") {
      return;
    }

    const fn = mac && (event.getModifierState("Fn") || window.deskHub.fnPressed());

    const next = keyCombination(event, mac, fn);

    if (!next) {
      setPhase("invalid");

      return;
    }

    setPhase("idle");

    if (needsConfirmation(next)) {
      setDraft(next);
    } else if (next !== shortcut) {
      void save(next);
    }
  }

  function close(): void {
    setDraft(undefined);
    requestAnimationFrame(() => {
      manualRef.current?.focus();
    });
  }

  return (
    <div className={`${settings.row} ${styles.hotkey}`}>
      <div className={styles.summary}>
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
            aria-label={recording ? "按下新的快捷键" : `更改截图快捷键，当前为 ${parts.join("+")}`}
            aria-pressed={recording}
            aria-describedby={hintId}
            disabled={busy}
            onClick={() => {
              setDraft(undefined);
              setPhase(recording ? "idle" : "recording");
            }}
            onBlur={() => {
              return setPhase("idle");
            }}
            onKeyDown={record}>
            <Keyboard
              size={17}
              aria-hidden />

            {recording ? "按下新的快捷键…" : parts.map(key => {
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
            disabled={busy}
            aria-expanded={Boolean(draft)}
            onClick={() => {
              return setDraft(draft ? undefined : shortcut);
            }}>
            手动设置
            <ChevronDown
              size={15}
              aria-hidden />
          </button>

          <button
            className={styles.restore}
            title="恢复默认快捷键"
            aria-label="恢复默认快捷键"
            disabled={busy || shortcut === standard}
            onClick={() => {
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
