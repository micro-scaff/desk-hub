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
  folderSetting: React.ReactNode;
  shortcut: string;
  refreshShortcut: string;
  closeToTray: boolean;
  screenshot: boolean;
  busy: boolean;
  onChange: (value: Partial<Pick<ISettings, "shortcut" | "refreshShortcut" | "closeToTray">>) => Promise<boolean>;
}

/**
 * 组合通用偏好和 Windows 版本更新入口。
 * @param props 通用偏好、更新状态和保存回调。
 * @param props.folderSetting 由应用层装配的录制保存位置。
 * @param props.shortcut 截图快捷键。
 * @param props.refreshShortcut 刷新快捷键。
 * @param props.closeToTray 关闭窗口时是否常驻托盘。
 * @param props.screenshot 是否启用截图。
 * @param props.busy 是否正在保存设置。
 * @param props.onChange 提交通用偏好变更。
 * @returns 通用设置分组。
 */
export default function General({
  folderSetting,
  shortcut,
  refreshShortcut,
  closeToTray,
  screenshot,
  busy,
  onChange
}: IGeneralProps): React.JSX.Element {
  const trayLabel = t("common:keepInAfterClosingTheWindow", {
    value1: t(window.deskHub.mac ? "common:menuBar" : "common:systemTray")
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

        <div className={settings.row}>
          {folderSetting}
        </div>
      </div>
    </section>
  );
}
