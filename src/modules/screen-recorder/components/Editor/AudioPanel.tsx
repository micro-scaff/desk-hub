import t from "@/i18";

import type {
  IEdits
} from "../../types";
import RangeControl from "./RangeControl";
import styles from "./fields.module.css";

/**
 * 在原始混音和独立音轨之间切换，关闭某一路时不删除原始样本。
 * @param props 混音设置。
 * @param props.edits 当前录制与草稿。
 * @returns 音量控制与混音状态。
 */
export default function AudioPanel({
  edits
}: {edits: IEdits}): React.JSX.Element {
  const {
    draft, item, change
  } = edits;

  const {
    urls
  } = item;

  if (!urls.mic && !urls.system) {
    return (
      <p>
        {t("recorder:editNoTracks")}
      </p>
    );
  }

  function volume(key: "systemVolume" | "micVolume", value:number): void {
    change({
      [key]: value / 100,
      originalMix: false
    }, key);
  }

  return (
    <div className={styles.group}>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={draft.originalMix}
          onChange={event => {
            change({
              originalMix: event.target.checked
            });
          }} />

        {t("recorder:editOriginalMix")}
      </label>

      <p>
        {t("recorder:editVolumeHelp")}
      </p>

      {urls.system && (
        <RangeControl
          label={t("recorder:editSystem")}
          value={draft.systemVolume * 100}
          max={200}
          unit="%"
          update={value => {
            volume("systemVolume", value);
          }} />
      )}

      {urls.mic && (
        <RangeControl
          label={t("recorder:editMic")}
          value={draft.micVolume * 100}
          max={200}
          unit="%"
          update={value => {
            volume("micVolume", value);
          }} />
      )}

      <button
        className="btn"
        onClick={() => {
          change({
            originalMix: true,
            systemVolume: item.systemVolume,
            micVolume: item.micVolume
          });
        }}>
        {t("recorder:editRestoreMix")}
      </button>
    </div>
  );
}
