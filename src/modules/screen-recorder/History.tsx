import {
  ArrowLeft,
  HardDrive,
  RefreshCw
} from "lucide-react";

import t from "@/i18";

import type {
  IRecording
} from "./types";
import message from "./message";
import type IHistoryView from "./history/IHistoryView";
import Toolbar from "./history/Toolbar";
import RecordingTable from "./history/RecordingTable";
import Status from "./history/Status";
import HistoryDialog from "./history/HistoryDialog";
import useHistory from "./history/useHistory";
import formatSize from "./history/formatSize";
import initialView from "./history/initialView";
import styles from "./history.module.css";

interface IProps {
  active: boolean;
  initial: IHistoryView;
  open: (item: IRecording, view: IHistoryView) => void;
  back: () => void;
}

/**
 * 组合录制历史列表、预览和操作确认，返回编辑器前记录当前浏览位置。
 * @param props 当前页面、返回的列表偏好与导航操作。
 * @returns 录制历史页面。
 */
export default function History(props: IProps): React.JSX.Element {
  const {
    active, initial, open, back
  } = props;

  const {
    visible, view, listRef, modal, state, empty, notice, reload, removed, change, show, close
  } = useHistory(initial);

  const total = visible.reduce((size, item) => {
    return size + item.size;
  }, 0);

  function edit(item: IRecording): void {
    open(item, {
      ...view,
      resume: {
        id: item.id,
        offset: listRef.current?.scrollTop ?? 0
      }
    });
  }

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <button
          className="btn"
          type="button"
          onClick={back}
          title={message("historyReturn")}
          aria-label={message("historyReturn")}>
          <ArrowLeft aria-hidden />
        </button>

        <h1>
          {message("history")}
        </h1>

        <span
          role="status"
          aria-atomic="true">
          {state === "ready" && (
            <>
              <HardDrive
                size={16}
                aria-hidden />

              {t(visible.length === 1 ? "recorder:historyOne" : "recorder:historyCount", {
                count: visible.length
              })}

              {" · "}
              {formatSize(total)}
            </>
          )}
        </span>

        <button
          type="button"
          className={styles.refresh}
          aria-label={message("historyRefresh")}
          title={message("historyRefresh")}
          disabled={state === "loading"}
          onClick={reload}>
          <RefreshCw
            size={16}
            aria-hidden />
        </button>
      </header>

      <div className={styles.panel}>
        {!empty && (
          <Toolbar
            view={view}
            change={change} />
        )}

        <div
          ref={listRef}
          className={styles.list}
          aria-busy={state === "loading"}>
          {visible.length > 0 && state === "ready" ? (
            <RecordingTable
              items={visible}
              view={view}
              change={change}
              show={show}
              edit={edit} />
          ) : (
            <Status
              state={state}
              empty={empty}
              back={back}
              reload={reload}
              reset={() => {
                change(initialView);
              }} />
          )}
        </div>
      </div>

      {modal && (
        <HistoryDialog
          {...modal}
          active={active}
          edit={edit}
          removed={removed}
          close={close} />
      )}

      {notice && (
        <p
          role="status"
          className={styles.notice}>
          {notice}
        </p>
      )}
    </section>
  );
}
