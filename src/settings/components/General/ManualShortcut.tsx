import {
  useLayoutEffect,
  useRef
} from "react";

import {
  TriangleAlert
} from "lucide-react";

import shortcutLabel from "@/shared/utils/shortcutLabel";

import {
  normalizeShortcut
} from "../../schema";
import ShortcutOptions from "./ShortcutOptions";
import shortcutModifiers from "../../schema/shortcutModifiers";
import needsConfirmation from "./needsConfirmation";
import styles from "./ManualShortcut.module.css";

interface IProps {
  value: string;
  change: (next: string) => void;
  saved: string;
  busy: boolean;
  save: (next: string) => Promise<boolean>;
  close: () => void;
}

export default function ManualShortcut({
  value, change, saved, busy, save, close
}: IProps): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);

  const {
    mac
  } = window.deskHub;

  const modifiers = shortcutModifiers(mac);

  const parts = value.split("+");

  const key = parts.at(-1) ?? "";

  const hasFn = parts.includes("Fn");

  const preview = parts.map(item => {
    return shortcutLabel(item, mac);
  }).join(" + ");

  const next = normalizeShortcut(value, mac);

  const warning = needsConfirmation(value);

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
    if (next && !busy && (await save(next))) {
      close();
    }
  }

  return (
    <div
      className={styles.panel}
      role="group"
      aria-label="手动设置截图快捷键"
      ref={ref}
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing || busy) {
          return;
        }

        event.preventDefault();
        close();
      }}>
      <div className={styles.fields}>
        <div
          className={styles.modifiers}
          role="group"
          aria-label="修饰键">
          修饰键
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
            aria-label="清空修饰键"
            disabled={busy || parts.length === 1}
            onClick={() => {
              return change(key);
            }}>
            清空
          </button>
        </div>

        <label>
          <span>主键</span>

          <select
            aria-label="主键"
            disabled={busy}
            value={key}
            onChange={event => {
              return change([
                ...parts.slice(0, -1),
                event.target.value
              ].join("+"));
            }}>
            <ShortcutOptions
              current={key}
              hasFn={hasFn} />
          </select>
        </label>

        {mac && (
          <button
            className={styles.preset}
            title="填入 Fn + 数字行 2"
            disabled={busy}
            onClick={() => {
              return change("Fn+2");
            }}>
            Fn + 2
          </button>
        )}
      </div>

      <div className={styles.actions}>
        <div className={styles.preview}>
          <strong>
            {preview}
          </strong>

          {(!next || warning) && (
            <span role="alert">
              <TriangleAlert
                size={15}
                aria-hidden />

              {next ? "此快捷键会在所有应用中触发截图，可能影响正常输入。" : "Fn 仅支持字母、数字行和常用标点键。"}
            </span>
          )}
        </div>

        <button
          className="btn"
          disabled={busy}
          onClick={close}>
          取消
        </button>

        <button
          className="btn primary"
          disabled={busy || !next || next === saved}
          onClick={apply}>
          应用
        </button>
      </div>
    </div>
  );
}
