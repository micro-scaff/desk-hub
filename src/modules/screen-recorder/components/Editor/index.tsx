import {
  useState
} from "react";

import {
  ArrowLeft,
  Undo2,
  X
} from "lucide-react";

import t from "@/i18";
import {
  Segments
} from "@/shared/components";

import type {
  IRecording
} from "../../types";
import AudioPanel from "./AudioPanel";
import ExportMenu from "./ExportMenu";
import Controls from "./player/Controls";
import Preview from "./player/Preview";
import usePlayback from "../../hooks/usePlayback";
import Captions from "./subtitles/Captions";
import StylePanel from "./subtitles/StylePanel";
import Timeline from "./timeline/Timeline";
import TrimPanel from "./timeline/TrimPanel";
import useEdits from "../../hooks/useEdits";
import styles from "./editor.module.css";

interface IProps {
  active: boolean;
  item: IRecording;
  onBack: () => void;
}

/**
 * 组合原片预览、时间轴、轨道混音、字幕校对与本地导出。
 * @param props 编辑工作区参数。
 * @param props.active 当前工具是否可见。
 * @param props.item 本地录制条目。
 * @param props.onBack 等待保存草稿后返回录制页。
 * @returns 录屏与录音共用的非破坏性编辑器。
 */
export default function Editor({
  active, item, onBack
}:IProps): React.JSX.Element {
  const edits = useEdits(item);

  const {
    busy, error, run, saved, message
  } = edits;

  const player = usePlayback(edits, active);

  const [
    tab,
    setTab
  ] = useState("captions");

  const tabs = [
    {
      value: "captions",
      label: t("recorder:editCaptions")
    },
    {
      value: "style",
      label: t("recorder:editStyle")
    },
    {
      value: "audio",
      label: t("recorder:editAudio")
    },
    {
      value: "trim",
      label: t("recorder:editTrim")
    }
  ];

  async function back():Promise<void> {
    player.pause();
    await edits.flush();
    onBack();
  }

  return (
    <section
      className={styles.page}
      aria-busy={Boolean(busy)}>
      <header
        className={styles.header}
        inert={Boolean(busy)}>
        <button
          className="btn"
          onClick={() => {
            void run(t("recorder:editSaving"), back);
          }}>
          <ArrowLeft />
          {t("recorder:editBack")}
        </button>

        <strong title={item.name}>
          {item.name}
        </strong>

        <button
          className="btn"
          disabled={!edits.canUndo}
          title={t("recorder:undo")}
          aria-label={t("recorder:undo")}
          onClick={edits.undo}>
          <Undo2 />
        </button>

        <ExportMenu edits={edits} />
      </header>

      <div className={styles.content}>
        <div className={styles.main}>
          <Preview
            edits={edits}
            player={player}
            sample={tab === "style"} />

          <Controls
            player={player}
            duration={item.duration} />

          <Timeline
            edits={edits}
            player={player} />
        </div>

        <aside
          className={styles.panel}
          inert={Boolean(busy)}>
          <Segments
            label={t("recorder:editTools")}
            hideLabel
            options={tabs}
            value={tab}
            onChange={setTab} />

          <div
            key={tab}
            className={styles.scroll}>
            {tab === "captions" && (
              <Captions
                edits={edits}
                player={player} />
            )}

            {tab === "style" && <StylePanel edits={edits} />}
            {tab === "audio" && <AudioPanel edits={edits} />}

            {tab === "trim" && (
              <TrimPanel
                edits={edits}
                player={player} />
            )}
          </div>
        </aside>
      </div>

      {error ? (
        <div
          className={styles.warning}
          role="alert">
          {error}

          <button
            aria-label={t("recorder:editDismiss")}
            onClick={() => {
              edits.report("");
            }}>
            <X size={16} />
          </button>
        </div>
      ) : (
        <div
          role="status"
          className={styles.status}>
          {busy || message || t(saved ? "recorder:editAutosave" : "recorder:editSaving")}
        </div>
      )}
    </section>
  );
}
