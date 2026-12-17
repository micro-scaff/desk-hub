import {
  SlidersHorizontal
} from "lucide-react";

import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import LoginItem from "./LoginItem";
import Shortcut from "./Shortcut";

interface IGeneralProps {
  shortcut: string;
  closeToTray: boolean;
  screenshot: boolean;
  busy: boolean;
  onChange: (value: Partial<Pick<ISettings, "shortcut" | "closeToTray">>) => Promise<boolean>;
}

export default function General({
  shortcut,
  closeToTray,
  screenshot,
  busy,
  onChange
}: IGeneralProps): React.JSX.Element {
  const trayLabel = `关闭窗口后常驻${window.deskHub.mac ? "菜单栏" : "系统托盘"}`;

  return (
    <section>
      <h2>
        <SlidersHorizontal
          size={18}
          aria-hidden />
        通用
      </h2>

      <div className={settings.group}>
        <Shortcut
          shortcut={shortcut}
          screenshot={screenshot}
          busy={busy}
          save={next => {
            return onChange({
              shortcut: next
            });
          }} />

        <LoginItem busy={busy} />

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
