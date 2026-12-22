import {
  SlidersHorizontal
} from "lucide-react";

import t from "@/i18";

import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import LoginItem from "./LoginItem";
import Shortcut from "./Shortcut";

interface IGeneralProps {
  shortcut: string;
  refreshShortcut: string;
  closeToTray: boolean;
  screenshot: boolean;
  busy: boolean;
  onChange: (value: Partial<Pick<ISettings, "shortcut" | "refreshShortcut" | "closeToTray">>) => Promise<boolean>;
}

export default function General({
  shortcut,
  refreshShortcut,
  closeToTray,
  screenshot,
  busy,
  onChange
}: IGeneralProps): React.JSX.Element {
  const trayLabel = t("common:keepInAfterClosingTheWindow", {
    value1: (window.deskHub.mac ? "菜单栏" : "系统托盘")
  });

  return (
    <section>
      <h2>
        <SlidersHorizontal
          size={18}
          aria-hidden />

        {t("common:general")}
      </h2>

      <div className={settings.group}>
        <Shortcut
          shortcut={shortcut}
          other={refreshShortcut}
          screenshot={screenshot}
          busy={busy}
          save={next => {
            return onChange({
              shortcut: next
            });
          }} />

        <Shortcut
          refresh
          shortcut={refreshShortcut}
          other={shortcut}
          screenshot={screenshot}
          busy={busy}
          save={next => {
            return onChange({
              refreshShortcut: next
            });
          }} />

        <LoginItem busy={busy} />

        <label className={settings.row}>
          <span>
            {trayLabel}

            <small>
              {t((closeToTray) ? "common:deskhubRunsInTheBackgroundAfterTheMain" : "common:closingTheMainWindowExitsDeskHub")}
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
