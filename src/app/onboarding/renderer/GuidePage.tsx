/**
 * 根据当前引导步骤装配文案、配图和截图快捷键。
 */
import {
  Info,
  Settings2
} from "lucide-react";

import t from "@/i18";
import {
  toolIds
} from "@/shared/contracts/tools";
import type {
  TToolId
} from "@/shared/contracts/tools";

import type {
  TGuideStep
} from "../contracts";
import Illustration from "../illustrations/Illustration";
import {
  ShortcutHint,
  ShortcutList
} from "../shortcuts";
import type IShortcutProps from "../shortcuts/IShortcutProps";
import styles from "./GuidePage.module.css";

interface IProps {
  step: TGuideStep;
  version: string;
  shortcuts: IShortcutProps;
  saving: boolean;
  configure: () => void;
}

const related: Partial<Record<TGuideStep, TToolId[]>> = {
  recorder: [
    "screen-recorder"
  ],
  workspace: [
    "calendar",
    "notes",
    "tasks"
  ],
  search: [
    "ocr"
  ],
  pets: [
    "pets"
  ]
};

/**
 * 仅按当前平台提示录屏所需权限，展示引导时不查询或请求系统权限。
 * @returns 当前平台的录屏提示，其他平台不显示。
 */
function recorderHint(): string {
  if (window.deskHub.mac) {
    return t("onboarding:recorderMacHint");
  }

  return window.deskHub.windows ? t("onboarding:recorderWindowsHint") : "";
}

/**
 * 展示本地步骤文案和功能示意，快捷键页单独保留分组阅读空间。
 * @param props 当前步骤、版本、快捷键及设置入口。
 * @returns 可独立滚动的步骤内容。
 */
export default function GuidePage(props: IProps): React.JSX.Element {
  const {
    step, version, shortcuts, saving, configure
  } = props;

  const keyboard = step === "shortcuts";

  // 仅为有明确更新内容的版本替换插图和说明，后续版本继续使用通用提示。
  const showRecorderUpdate = step === "update" && version === "1.4.0";

  const scene = showRecorderUpdate ? "recorder" : step;

  const disabled = (related[scene] ?? []).filter(id => {
    return shortcuts.prefs.enabled[id] === false;
  }).map(id => {
    return t(`tools:${id}`);
  });

  const hint = scene === "recorder" && disabled.length === 0 ? recorderHint() : "";

  return (
    <article
      className={styles.page}
      data-keyboard={keyboard}
      tabIndex={-1}>
      {scene !== "shortcuts" && <Illustration step={scene} />}

      <div className={styles.heading}>
        <h2 id="guide-title">
          {t(`onboarding:${step}Title`)}
        </h2>

        <p id="guide-description">
          {t(showRecorderUpdate ? "onboarding:release140" : `onboarding:${step}Body`, {
            count: toolIds.length,
            version
          })}
        </p>
      </div>

      {keyboard && <ShortcutList {...shortcuts} />}
      {step === "capture" && <ShortcutHint {...shortcuts} />}

      {keyboard && (
        <div className={styles.configure}>
          <span>
            {t("onboarding:shortcutSettings")}
          </span>

          <button
            className="btn"
            disabled={saving}
            type="button"
            title={t("onboarding:configureHint")}
            onClick={configure}>
            <Settings2 aria-hidden />
            {t("onboarding:configure")}
          </button>
        </div>
      )}

      {hint && (
        <p className={styles.note}>
          <Info
            size={15}
            aria-hidden />

          {hint}
        </p>
      )}

      {disabled.length > 0 && (
        <span className={styles.note}>
          {t("guideKeys:toolDisabled", {
            tool: disabled.join(t("guideKeys:separator"))
          })}
        </span>
      )}
    </article>
  );
}
