import {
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
  ],
  companions: [
    "pets"
  ]
};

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

  const disabled = (related[step] ?? []).filter(id => {
    return shortcuts.prefs.enabled[id] === false;
  }).map(id => {
    return t(`tools:${id}`);
  });

  return (
    <article
      className={styles.page}
      data-keyboard={keyboard}
      tabIndex={-1}>
      {!keyboard && <Illustration step={step} />}

      <div className={styles.heading}>
        <div>
          <h2 id="guide-title">
            {t(`onboarding:${step}Title`)}
          </h2>

          <p id="guide-description">
            {t(`onboarding:${step}Body`, {
              count: toolIds.length,
              version
            })}
          </p>
        </div>

        {keyboard && (
          <button
            className="btn"
            disabled={saving}
            type="button"
            title={t("onboarding:configureHint")}
            onClick={configure}>
            <Settings2 aria-hidden />
            {t("onboarding:configure")}
          </button>
        )}
      </div>

      {keyboard && <ShortcutList {...shortcuts} />}

      {(step === "capture" || step === "search") && (
        <ShortcutHint
          {...shortcuts}
          scope={step} />
      )}

      {disabled.length > 0 && (
        <span className={styles.disabled}>
          {t("guideKeys:toolDisabled", {
            tool: disabled.join(t("guideKeys:separator"))
          })}
        </span>
      )}
    </article>
  );
}
