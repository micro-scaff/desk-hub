import type {
  RefObject
} from "react";

import {
  ArrowRight
} from "lucide-react";

import t from "@/i18";

import type {
  TGuideStep,
  THomeOutcome
} from "../contracts";
import styles from "./GuideDialog.module.css";

interface IProps {
  steps: TGuideStep[];
  index: number;
  saving: boolean;
  primary: RefObject<HTMLButtonElement | null>;
  onStep: (index: number) => void;
  onFinish: (outcome: THomeOutcome) => void;
}

/**
 * 提供引导步骤导航和结束操作，最后一步保留明确的开始使用入口。
 * @param props 步骤、保存状态与导航操作。
 * @returns 引导底部操作区。
 */
export default function GuideFooter(props: IProps): React.JSX.Element {
  const {
    steps, index, saving, primary, onStep, onFinish
  } = props;

  const last = index === steps.length - 1;

  return (
    <footer className={styles.footer}>
      {!last && (
        <button
          className={styles.skip}
          type="button"
          disabled={saving}
          onClick={() => {
            onFinish("skipped");
          }}>
          {t("onboarding:skip")}
        </button>
      )}

      <div
        className={styles.progress}
        aria-hidden>
        {steps.map((step, i) => {
          return (
            <span
              key={step}
              data-current={index === i} />
          );
        })}
      </div>

      {index > 0 && (
        <button
          type="button"
          className="btn"
          disabled={saving}
          onClick={() => {
            onStep(index - 1);
          }}>
          {t("onboarding:back")}
        </button>
      )}

      <button
        ref={primary}
        type="button"
        className="btn primary"
        disabled={saving}
        onClick={() => {
          return last ? onFinish("completed") : onStep(index + 1);
        }}>
        {t(saving ? "onboarding:saving" : (last ? "onboarding:start" : "onboarding:next"))}
        {!last && <ArrowRight aria-hidden />}
      </button>
    </footer>
  );
}
