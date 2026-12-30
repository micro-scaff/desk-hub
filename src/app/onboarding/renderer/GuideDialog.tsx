import {
  useState
} from "react";

import {
  CircleAlert,
  X
} from "lucide-react";

import t from "@/i18";
import BrandMark from "@/app/renderer/components/Brand/BrandMark";

import type {
  IHomePresentation,
  THomeOutcome
} from "../contracts";
import type IShortcutProps from "../shortcuts/IShortcutProps";
import useGuideModal from "./useGuideModal";
import GuideFooter from "./GuideFooter";
import GuidePage from "./GuidePage";
import styles from "./GuideDialog.module.css";

interface IProps extends IShortcutProps {
  content: IHomePresentation;
  onDismiss: () => void;
  onSettings: () => void;
}

interface IConfirmation {
  outcome: THomeOutcome;
  settings?: boolean;
}

/**
 * 在主窗口内逐步展示本地引导，只有确认写入成功后才退出并执行后续导航。
 * @param props 本轮内容、快捷键状态及关闭和设置入口。
 * @returns 带焦点隔离、进度指示和重试操作的模态对话框。
 */
export default function GuideDialog(props: IProps): React.JSX.Element {
  const {
    content, onDismiss, onSettings, ...shortcuts
  } = props;

  const [
    index,
    setIndex
  ] = useState(0);

  const [
    failed,
    setFailed
  ] = useState<IConfirmation>();

  const [
    saving,
    setSaving
  ] = useState(false);

  const {
    steps, version
  } = content;

  const {
    dialogRef, primaryRef, retryRef
  } = useGuideModal(index, Boolean(failed && !saving));

  async function confirm(action: IConfirmation): Promise<void> {
    if (saving) {
      return;
    }

    setSaving(true);

    try {
      await window.deskHub.homePresentation.complete(content.id, action.outcome);
    } catch {
      setSaving(false);
      setFailed(action);

      return;
    }

    onDismiss();

    if (action.settings) {
      onSettings();
    }
  }

  function close(): void {
    void confirm({
      outcome: "closed"
    });
  }

  return (
    <dialog
      ref={dialogRef}
      data-error={Boolean(failed)}
      className={styles.dialog}
      aria-labelledby="guide-title"
      aria-describedby="guide-description"
      onCancel={event => {
        event.preventDefault();
        close();
      }}>
      <header className={styles.header}>
        <BrandMark size={20} />

        {content.type === "welcome" ? t("onboarding:guide") : t("onboarding:version", {
          version
        })}

        <span role="status">
          <span aria-hidden>
            {`${index + 1} / ${steps.length}`}
          </span>

          <span className={styles.reader}>
            {t("onboarding:step", {
              current: index + 1,
              total: steps.length
            })}

            {t(`onboarding:${steps[index]}Title`)}
          </span>
        </span>

        <button
          type="button"
          disabled={saving}
          aria-label={t("common:closeEsc")}
          onClick={close}>
          <X
            size={19}
            aria-hidden />
        </button>
      </header>

      <GuidePage
        key={index}
        step={steps[index]}
        version={version}
        shortcuts={shortcuts}
        saving={saving}
        configure={() => {
          void confirm({
            outcome: "closed",
            settings: true
          });
        }} />

      {failed && (
        <div
          className={styles.error}
          role="alert">
          <CircleAlert
            size={16}
            aria-hidden />

          {t("onboarding:saveFailed")}

          <button
            ref={retryRef}
            type="button"
            disabled={saving}
            onClick={() => {
              void confirm(failed);
            }}>
            {t("onboarding:retry")}
          </button>
        </div>
      )}

      <GuideFooter
        steps={steps}
        index={index}
        primary={primaryRef}
        saving={saving}
        onStep={next => {
          setFailed(undefined);
          setIndex(next);
        }}
        onFinish={outcome => {
          void confirm({
            outcome
          });
        }} />
    </dialog>
  );
}
