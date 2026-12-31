import {
  History as HistoryIcon,
  RotateCcw
} from "lucide-react";

import t from "@/i18";

import Alert from "./components/Alert";
import Editor from "./components/Editor";
import AudioCheckLink from "./components/Setup/AudioCheckLink";
import Setup from "./components/Setup";
import Actions from "./components/Actions";
import initialView from "./constants/initialView";
import History from "./components/History";
import useWorkspace from "./hooks/useWorkspace";
import message from "./utils/message";
import styles from "./page.module.css";

/**
 * 装配录制工作区。试录复用预览区域，底部操作占用独立行，切换工具时保持会话。
 * @param props 工具激活状态和设置入口。
 * @param props.active 当前页面是否可见。
 * @param props.onSettings 打开音频设备检测。
 * @returns 屏幕录制工具页面。
 */
export default function ScreenRecorder({
  active, onSettings
}: {
  active: boolean;
  onSettings: () => void;
}): React.JSX.Element {
  const {
    state, record, locked, item, setItem, history, setHistory, trial, setTrial,
    reviewing, setReviewing, busy, notice, setNotice
  } = useWorkspace(active);

  const {
    value
  } = state;

  const {
    error, warn
  } = record;

  if (item) {
    return (
      <>
        {notice && (
          <Alert
            text={notice}
            dismiss={() => {
              setNotice("");
            }} />
        )}

        <Editor
          active={active}
          item={item}
          onBack={() => {
            setItem(undefined);
            setNotice("");
          }} />
      </>
    );
  }

  if (history) {
    return (
      <History
        active={active}
        initial={history}
        open={(entry, view) => {
          setHistory(view);
          setItem(entry);
        }}
        back={() => {
          setHistory();
        }} />
    );
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1>
          {t("tools:screen-recorder")}
        </h1>

        {trial && !reviewing && !locked && (
          <button
            type="button"
            className={styles.history}
            onClick={() => {
              setReviewing(true);
            }}>
            <RotateCcw
              size={16}
              aria-hidden />

            {message("replay")}
          </button>
        )}

        <AudioCheckLink
          onSettings={onSettings}
          disabled={locked}
          compact />

        <button
          type="button"
          className={styles.history}
          disabled={locked}
          onClick={() => {
            setTrial(undefined);
            setHistory(initialView);
          }}>
          <HistoryIcon
            size={17}
            aria-hidden />

          {message("history")}
        </button>
      </header>

      {error && (
        <Alert
          text={error}
          dismiss={() => {
            warn("");
          }} />
      )}

      <div className={styles.studio}>
        <Setup
          active={active}
          onSettings={onSettings}
          state={state}
          record={record}
          trial={reviewing && !locked ? trial : undefined}
          onClose={() => {
            setReviewing(false);
          }}
          onEdit={() => {
            setItem(trial);
            setTrial(undefined);
          }}
          locked={locked} />

        <footer className={styles.footer}>
          {busy ? (
            <strong role="status">
              {message("captionProgress")}
            </strong>
          ) : (
            <Actions
              record={record}
              value={value}
              onRun={() => {
                setReviewing(false);
              }} />
          )}
        </footer>
      </div>
    </section>
  );
}
