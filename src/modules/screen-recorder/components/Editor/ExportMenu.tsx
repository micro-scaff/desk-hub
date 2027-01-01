/**
 * 选择录制媒体和字幕的导出格式，统一沿用录制时确定的文件名。
 */
import {
  useState
} from "react";

import {
  Download
} from "lucide-react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import type {
  IExport,
  IEdits
} from "../../types";
import styles from "./fields.module.css";
import writeCues from "../../utils/subtitles/writeCues";

type TFormat = IExport["format"] | "srt" | "vtt" | "txt" | "pair";

/**
 * 提供原片复制、混音视频、音频、GIF、独立字幕及视频配套字幕导出。
 * @param props 导出操作。
 * @param props.edits 当前草稿、素材与执行状态。
 * @returns 格式选择、压制字幕选项和导出按钮。
 */
export default function ExportMenu({
  edits
}: {edits: IEdits}): React.JSX.Element {
  const {
    item, draft, run, notify
  } = edits;

  const [
    format,
    setFormat
  ] = useState<TFormat>(item.audioOnly ? "mp3" : "mp4");

  const [
    burn,
    setBurn
  ] = useState(true);

  const canBurn = !item.audioOnly && [
    "mp4",
    "webm",
    "gif"
  ].includes(format);

  const options = [
    ...(item.audioOnly ? [] : [
      "mp4",
      "webm",
      "gif"
    ]),
    "mp3",
    "wav",
    "srt",
    "vtt",
    "txt"
  ].map(value => {
    return {
      value,
      label: value.toUpperCase()
    };
  });

  if (!item.audioOnly) {
    options.push({
      value: "pair",
      label: "MP4 + SRT"
    });
  }

  options.push({
    value: "original",
    label: t("recorder:editOriginal")
  });

  /**
   * 先导出选中的媒体，再用同一个时间名称和同秒序号保存配套字幕。
   * @returns {Promise<void>} 导出完成或用户取消后结束。
   */
  async function save(): Promise<void> {
    const subtitles = [
      "srt",
      "txt",
      "vtt",
      "pair"
    ].includes(format);

    const type = format === "txt" || format === "vtt" ? format : "srt";

    const text = subtitles ? writeCues(draft, type) : "";

    if (subtitles && !text) {
      throw new Error(t("recorder:editNoCaptions"));
    }

    if (format !== "srt" && format !== "txt" && format !== "vtt") {
      const exported = await window.deskHub.recorder.exportMedia(item.id, {
        draft,
        format: format === "pair" ? "mp4" : format,
        burn: canBurn && burn
      });

      if (!exported) {
        return;
      }
    }

    if (subtitles) {
      const saved = await window.deskHub.saveFile(new TextEncoder().encode(text), `${item.fileStem}.${type}`);

      if (!saved) {
        if (format === "pair") {
          notify(t("recorder:editOnlyVideo"));
        }

        return;
      }
    }

    notify(t("recorder:editExported"));
  }

  return (
    <div className={styles.export}>
      {canBurn && draft.cues.length > 0 && (
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={burn}
            onChange={event => {
              setBurn(event.target.checked);
            }} />

          {t("recorder:editBurn")}
        </label>
      )}

      <Select
        label={t("recorder:editFormat")}
        value={format}
        options={options}
        onChange={value => {
          setFormat(value as TFormat);
        }} />

      <button
        className="btn primary"
        disabled={Boolean(edits.busy)}
        onClick={() => {
          void run(t("recorder:editExporting"), save);
        }}>
        <Download />
        {t("recorder:editExport")}
      </button>
    </div>
  );
}
