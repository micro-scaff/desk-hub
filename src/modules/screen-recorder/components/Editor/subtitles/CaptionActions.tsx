import {
  useRef,
  useState
} from "react";

import t from "@/i18";

import type {
  IPanel,
  ICue
} from "../../../types";
import styles from "../fields.module.css";
import shiftCues from "../../../utils/subtitles/shiftCues";
import Recognize from "./Recognize";
import parseCues from "../../../utils/subtitles/parseCues";

interface IProps extends IPanel {
  select: (index: number) => void;
}

/**
 * 从当前时刻创建新字幕，或导入并整体平移原片上的字幕时间。
 * @param props 字幕列表操作参数。
 * @param props.edits 当前录制与草稿。
 * @param props.player 播放位置与跳转方法。
 * @param props.select 选择新增的字幕。
 * @returns 新增、导入、识别与偏移操作。
 */
export default function CaptionActions({
  edits, player, select
}: IProps): React.JSX.Element {
  const fileRef = useRef<HTMLInputElement>(null);

  const [
    offset,
    setOffset
  ] = useState("0");

  const {
    item, draft, change, run
  } = edits;

  const {
    cues
  } = draft;

  const {
    duration
  } = item;

  function replace(list: ICue[]): void {
    if (list.length === 0 || list.length > 10_000 || list.some(cue => {
      return cue.text.length > 2000;
    })) {
      throw new Error(t("recorder:editBadCaptions"));
    }

    player.pause();
    player.seek(list[0].start);
    change({
      cues: list
    });
    select(0);

    if (cues.length > 0) {
      edits.notify(t("recorder:editReplace"));
    }
  }

  function add(): void {
    const start = Math.max(0, Math.min(player.time, duration - 0.1));

    const cue = {
      start,
      end: Math.min(duration, start + 3),
      text: ""
    };

    const list = [
      ...cues,
      cue
    ].toSorted((a, b) => {
      return a.start - b.start;
    });

    player.pause();
    player.seek(start);
    change({
      cues: list
    });
    select(list.indexOf(cue));
  }

  function shift(): void {
    const list = shiftCues(cues, Number(offset), duration);

    if (!list) {
      edits.report(t("recorder:editOffsetError"));

      return;
    }

    edits.report("");
    change({
      cues: list
    });
    setOffset("0");
    player.pause();
    player.seek(list[0].start);
    select(0);
  }

  return (
    <>
      <div className={styles.row}>
        <button
          className="btn"
          disabled={cues.length >= 10_000}
          onClick={add}>
          {t("recorder:editAdd")}
        </button>

        <button
          className="btn"
          title={t("recorder:editImportHint")}
          onClick={() => {
            fileRef.current?.click();
          }}>
          {t("recorder:editImport")}
        </button>
      </div>

      <input
        ref={fileRef}
        hidden
        type="file"
        accept=".srt,.vtt"
        onChange={event => {
          const file = event.currentTarget.files?.[0];

          event.currentTarget.value = "";

          if (file) {
            void run(t("recorder:editReading"), async () => {
              if (file.size > 8 * 1024 * 1024) {
                throw new Error(t("recorder:editFileSize"));
              }

              replace(parseCues(await file.text(), duration));
            });
          }
        }} />

      <Recognize
        edits={edits}
        replace={replace} />

      {cues.length > 0 && (
        <details className={styles.details}>
          <summary>
            {t("recorder:editOffset")}
          </summary>

          <div className={styles.row}>
            <input
              type="number"
              aria-label={t("recorder:editOffset")}
              step={0.1}
              value={offset}
              onChange={event => {
                setOffset(event.target.value);
              }} />

            <button
              className="btn"
              disabled={!Number(offset)}
              onClick={shift}>
              {t("recorder:editShift")}
            </button>
          </div>
        </details>
      )}
    </>
  );
}
