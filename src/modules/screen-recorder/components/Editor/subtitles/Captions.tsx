import {
  useState
} from "react";

import t from "@/i18";

import CueJump from "./CueJump";
import type {
  IPanel
} from "../../../types";
import styles from "../fields.module.css";
import formatTime from "../../../utils/editor/formatTime";
import CaptionActions from "./CaptionActions";
import CueEditor from "./CueEditor";

const page = 24;

const keys = new WeakMap<object, string>();

function cueId(cue: object): string {
  const seen = keys.get(cue);

  if (seen !== undefined) {
    return seen;
  }

  const key = crypto.randomUUID();

  keys.set(cue, key);

  return key;
}

/**
 * 分页展示字幕，选中后定位原片并提供校对操作，长录制不一次渲染所有行。
 * @param props 字幕与播放控制。
 * @param props.edits 当前素材与草稿。
 * @param props.player 播放头位置与跳转命令。
 * @returns 字幕面板。
 */
export default function Captions({
  edits, player
}:IPanel): React.JSX.Element {
  const {
    cues
  } = edits.draft;

  const [
    index,
    setIndex
  ] = useState(() => {
    const after = cues.findIndex(cue => {
      return cue.start > player.time;
    });

    return Math.max(0, (after === -1 ? cues.length : after) - 1);
  });

  const selected = Math.min(index, cues.length - 1);

  const start = Math.floor(selected / page) * page;

  function choose(next: number): void {
    setIndex(next);
    player.pause();
    player.seek(cues[next].start);
  }

  return (
    <div className={styles.group}>
      <CaptionActions
        edits={edits}
        player={player}
        select={setIndex} />

      {selected < 0 ? (
        <p>
          {t("recorder:editEmpty")}
        </p>
      ) : (
        <>
          <CueEditor
            edits={edits}
            player={player}
            selected={selected}
            select={setIndex} />

          <CueJump
            selected={selected}
            count={cues.length}
            choose={choose} />

          <div className={styles.list}>
            {cues.slice(start, start + page).map((cue, i) => {
              return (
                <button
                  key={cueId(cue)}
                  aria-pressed={selected === start + i}
                  onClick={() => {
                    choose(start + i);
                  }}>
                  <span>
                    {`${formatTime(cue.start, 1)} – ${formatTime(cue.end, 1)}`}
                  </span>

                  <span>
                    {cue.text || t("recorder:editContent")}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
