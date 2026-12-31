import {
  Slider
} from "@/shared/components";
import t from "@/i18";

import type {
  ICue
} from "../../types";
import type IPanel from "../IPanel";
import styles from "../fields.module.css";
import TimeField from "../timeline/TimeField";
import splitCue from "./splitCue";

interface IProps extends IPanel {
  selected: number;
  select: (index: number) => void;
}

/**
 * 编辑当前字幕的多行文字与时间范围，可使用滑块调整边界。
 * @param props 字幕编辑参数。
 * @param props.edits 当前录制与草稿。
 * @param props.player 预览位置与跳转命令。
 * @param props.selected 选中的字幕索引。
 * @param props.select 字幕排序后更新焦点。
 * @returns 逐句编辑器。
 */
export default function CueEditor({
  edits, player, selected, select
}: IProps): React.JSX.Element {
  const {
    item, draft, change
  } = edits;

  const {
    cues
  } = draft;

  const cue = cues[selected];

  const next = cues[selected + 1];

  function replace(count: number, ...values: ICue[]): void {
    const list = [
      ...cues
    ];

    list.splice(selected, count, ...values);
    const sorted = list.toSorted((a, b) => {
      return a.start - b.start;
    });

    change({
      cues: sorted
    }, values.length === 1 && count === 1 ? `cue${selected}` : "");
    select(values.length > 0 ? sorted.indexOf(values[0]) : Math.max(0, selected - 1));
  }

  function time(part: "start" | "end", seconds: number): void {
    replace(1, {
      ...cue,
      [part]: seconds
    });
    player.pause();
    player.seek(part === "start" ? seconds : Math.max(cue.start, seconds - 0.04));
  }

  const fields = ([
    "start",
    "end"
  ] as const).map(part => {
    const label = t(part === "start" ? "recorder:editStart" : "recorder:editEnd");

    const min = part === "end" ? Math.min(cue.end, cue.start + 0.01) : 0;

    const max = part === "start" ? Math.max(cue.start, cue.end - 0.01) : item.duration;

    return (
      <div
        className={styles.group}
        key={part}>
        <TimeField
          value={cue[part]}
          label={label}
          min={min}
          max={max}
          onChange={value => {
            time(part, value);
          }} />

        <Slider
          min={min}
          max={max}
          step={0.01}
          aria-label={label}
          value={cue[part]}
          onChange={event => {
            time(part, event.target.valueAsNumber);
          }} />
      </div>
    );
  });

  return (
    <div className={styles.group}>
      <textarea
        value={cue.text}
        maxLength={2000}
        rows={3}
        aria-label={t("recorder:editContent")}
        placeholder={t("recorder:editContent")}
        onChange={event => {
          replace(1, {
            ...cue,
            text: event.target.value
          });
        }} />

      <div className={styles.row}>
        {fields}
      </div>

      <div className={styles.row}>
        <button
          className="btn"
          disabled={cue.end - cue.start < 0.04 || cues.length >= 10_000}
          onClick={() => {
            replace(1, ...splitCue(cue, player.time));
          }}>
          {t("recorder:editSplit")}
        </button>

        <button
          className="btn"
          disabled={!next || next.text.length + cue.text.length >= 2000}
          onClick={() => {
            replace(2, {
              start: cue.start,
              end: Math.max(next.end, cue.end),
              text: `${cue.text }\n${ next.text}`
            });
          }}>
          {t("recorder:editMerge")}
        </button>

        <button
          className="btn"
          onClick={() => {
            replace(1);
          }}>
          {t("recorder:editDelete")}
        </button>
      </div>
    </div>
  );
}
