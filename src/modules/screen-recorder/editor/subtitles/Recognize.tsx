import {
  useState
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import Engine from "../../Engine";
import checkEngine from "../../checkEngine";
import type {
  TTrack,
  ICue
} from "../../types";
import type IEdits from "../IEdits";
import styles from "../fields.module.css";

/**
 * 选择录制时的原始混音或独立音轨，触发离线语音识别。
 * @param props 字幕识别参数。
 * @param props.edits 当前素材与任务反馈。
 * @param props.replace 将识别结果替换为当前字幕。
 * @returns 识别来源、离线识别状态和启动按钮。
 */
export default function Recognize({
  edits, replace
}: {edits: IEdits;
replace: (cues:ICue[])=>void;}):React.JSX.Element {
  const {
    item, run
  } = edits;

  const [
    track,
    setTrack
  ] = useState<TTrack>("video");

  const options = [
    {
      value: "video",
      label: t("recorder:editOriginalMix")
    },
    {
      value: "system",
      label: t("recorder:editSystem"),
      disabled: !item.urls.system
    },
    {
      value: "mic",
      label: t("recorder:editMic"),
      disabled: !item.urls.mic
    }
  ];

  async function transcribe(): Promise<void> {
    await checkEngine();
    const cues = await window.deskHub.recorder.transcribe(item.id, track);

    if (cues.length === 0) {
      throw new Error(t("recorder:editNoVoice"));
    }

    replace(cues);
  }

  return (
    <details className={styles.details}>
      <summary>
        {t("recorder:editTranscribe")}
      </summary>

      <div className={styles.group}>
        <Engine />

        <Select
          label={t("recorder:editSource")}
          value={track}
          options={options}
          onChange={value => {
            setTrack(value as TTrack);
          }} />

        <button
          className="btn"
          onClick={() => {
            void run(t("recorder:editRecognizing"), transcribe);
          }}>
          {t("recorder:editGenerate")}
        </button>
      </div>
    </details>
  );
}
