import {
  useState
} from "react";

import t from "@/i18";

import type {
  IPanel,
  IDraft
} from "../../../types";
import styles from "../fields.module.css";
import TimeField from "./TimeField";
import trimRanges from "../../../utils/editor/trimRanges";
import formatTime from "../../../utils/editor/formatTime";

/**
 * 用播放头或精确秒数反复选择剪切区间，自动消除长静音使用相同逻辑。
 * @param props 片段与控制器。
 * @param props.edits 当前素材与草稿。
 * @param props.player 播放头位置与预览方法。
 * @returns 非破坏性裁剪面板。
 */
export default function TrimPanel({
  edits, player
}:IPanel): React.JSX.Element {
  const {
    draft, item, change, report, run
  } = edits;

  const {
    duration
  } = item;

  const [
    start,
    setStart
  ] = useState(0);

  const [
    end,
    setEnd
  ] = useState(duration);

  const [
    threshold,
    setThreshold
  ] = useState(2);

  const invalid = end <= start;

  const total = draft.ranges.reduce((sum, part) => {
    return sum + part.end - part.start;
  }, 0);

  function cut(parts: IDraft["ranges"]): void {
    const ranges = trimRanges(draft.ranges, parts);

    if (ranges.length === 0 || ranges.length > 500) {
      report(t("recorder:editInvalidCut"));

      return;
    }

    report("");
    change({
      ranges
    });
    player.pause();
    player.seek(ranges[0].start);
  }

  async function silence(): Promise<void> {
    const remove = await window.deskHub.recorder.detectSilence(item.id, threshold);

    if (remove.length > 0) {
      cut(remove);
    } else {
      edits.notify(t("recorder:editNoSilence"));
    }
  }

  return (
    <div className={styles.group}>
      <strong>
        {`${t("recorder:editKept")} · ${formatTime(total, 2)}`}
      </strong>

      <p>
        {t("recorder:editCutIntro")}
      </p>

      <div className={styles.row}>
        <TimeField
          label={t("recorder:editStart")}
          value={start}
          max={duration}
          onChange={setStart} />

        <TimeField
          label={t("recorder:editEnd")}
          value={end}
          max={duration}
          onChange={setEnd} />
      </div>

      <div className={styles.row}>
        <button
          className="btn"
          onClick={() => {
            setStart(player.time);
          }}>
          {t("recorder:editSetIn")}
        </button>

        <button
          className="btn"
          onClick={() => {
            setEnd(player.time);
          }}>
          {t("recorder:editSetOut")}
        </button>
      </div>

      <div className={styles.row}>
        <button
          className="btn"
          disabled={invalid}
          onClick={() => {
            cut([
              {
                start: 0,
                end: start
              },
              {
                start: end,
                end: duration
              }
            ]);
          }}>
          {t("recorder:editKeep")}
        </button>

        <button
          className="btn"
          disabled={invalid}
          onClick={() => {
            cut([
              {
                start,
                end
              }
            ]);
          }}>
          {t("recorder:editRemove")}
        </button>
      </div>

      {invalid && (
        <p role="alert">
          {t("recorder:editWrongRange")}
        </p>
      )}

      <button
        className="btn"
        onClick={() => {
          change({
            ranges: [
              {
                start: 0,
                end: duration
              }
            ]
          });
          setStart(0);
          setEnd(duration);
        }}>
        {t("recorder:editRestore")}
      </button>

      <TimeField
        label={t("recorder:editSilenceLimit")}
        value={threshold}
        min={0.3}
        max={60}
        onChange={setThreshold} />

      <button
        className="btn"
        onClick={() => {
          void run(t("recorder:editDetecting"), silence);
        }}>
        {t("recorder:editDetect")}
      </button>
    </div>
  );
}
