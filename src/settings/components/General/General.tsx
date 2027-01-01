/**
 * 组合通用设置，并按实际生效范围展示截图快捷键。
 */
import {
  SlidersHorizontal
} from "lucide-react";

import t from "@/i18";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import defaultSettings from "../../schema/defaultSettings";
import selectionDefaults from "../../schema/selectionDefaults";
import type {
  TSettingsPatch,
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import LoginItem from "./LoginItem";
import Shortcut from "./Shortcut";

interface IGeneralProps {
  folderSetting: React.ReactNode;
  prefs: ISettings;
  busy: boolean;
  onChange: (value: TSettingsPatch) => Promise<boolean>;
}

/**
 * 显示通用偏好和截图的七项快捷键。
 * @param props 当前设置、操作状态及保存回调。
 * @returns 支持录制、手动选择与逐项恢复的设置分组。
 */
export default function General(props: IGeneralProps): React.JSX.Element {
  const {
    folderSetting, prefs, busy, onChange
  } = props;

  const {
    closeToTray, shortcut, refreshShortcut, selectionKeys, enabled
  } = prefs;

  const {
    mac
  } = window.deskHub;

  const defaults = defaultSettings(mac);

  const trayLabel = t("common:keepInAfterClosingTheWindow", {
    value1: t(mac ? "common:menuBar" : "common:systemTray")
  });

  const actions = Object.keys(selectionDefaults) as (keyof typeof selectionDefaults)[];

  const taken = new Map([
    [
      shortcut,
      t("common:captureKey")
    ],
    [
      refreshShortcut,
      t("common:refreshCaptureKey")
    ]
  ]);

  for (const action of actions) {
    taken.set(selectionKeys[action], t(`guideKeys:${action}`));
  }

  const captureTip = shortcut === defaults.shortcut ? t("common:defaultCaptureHint", {
    modifier: shortcutLabel(shortcut.split("+", 1)[0], mac)
  }) : t("common:keyHint");

  const disabled = t("common:appliesWhenScreenshotIsEnabled");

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
          standard={defaults.shortcut}
          label={t("common:captureKey")}
          tip={enabled.screenshot ? captureTip : disabled}
          taken={taken}
          local={false}
          busy={busy}
          save={next => {
            return onChange({
              shortcut: next
            });
          }} />

        <Shortcut
          local
          shortcut={refreshShortcut}
          standard={defaults.refreshShortcut}
          label={t("common:refreshCaptureKey")}
          tip={enabled.screenshot ? t("common:refreshHint") : disabled}
          taken={taken}
          busy={busy}
          save={next => {
            return onChange({
              refreshShortcut: next
            });
          }} />

        {actions.map(action => {
          return (
            <Shortcut
              key={action}
              local
              shortcut={selectionKeys[action]}
              standard={selectionDefaults[action]}
              label={t(`guideKeys:${action}`)}
              tip={t(action === "cancel" ? "common:cancelKeyHint" : "common:moveKeyHint")}
              taken={taken}
              busy={busy}
              save={next => {
                return onChange({
                  selectionKeys: {
                    ...selectionKeys,
                    [action]: next
                  }
                });
              }} />
          );
        })}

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
