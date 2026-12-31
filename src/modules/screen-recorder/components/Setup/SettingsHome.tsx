import {
  Captions,
  ChevronRight,
  Clock3,
  MousePointer2,
  SlidersVertical
} from "lucide-react";

import {
  Select
} from "@/shared/components";

import message from "../../utils/message";
import type {
  IControls
} from "../../types";
import VideoQuality from "./VideoQuality";
import summarize from "../../utils/setup/summarize";
import styles from "./settingsHome.module.css";

const icons = {
  effects: MousePointer2,
  audioOptions: SlidersVertical,
  caption: Captions,
  timer: Clock3
};

type TPage = keyof typeof icons;

interface IProps extends IControls {
  preset: (name: string) => void;
  open: (key: TPage) => void;
}

/**
 * 常用参数直接可调，分组摘要反映当前启用的功能和定时信息。
 * @param props 当前参数和分组导航。
 * @returns 录制选项总览。
 */
export default function SettingsHome(props: IProps): React.JSX.Element {
  const {
    value, preset, open
  } = props;

  const audio = value.mode === "audio";

  const descriptions = summarize(value);

  return (
    <>
      <div className={styles.heading}>
        <h2>
          {message("setupTitle")}
        </h2>

        {!audio && (
          <Select
            label={message("preset")}
            value={value.preset}
            onChange={preset}
            options={[
              "custom",
              "tutorial",
              "meeting",
              "feedback",
              "hd"
            ].map(key => {
              return {
                value: key,
                label: message(key)
              };
            })} />
        )}
      </div>

      {!audio && <VideoQuality {...props} />}

      <div className={styles.list}>
        {(Object.keys(icons) as TPage[]).map(key => {
          if (audio && key === "effects") {
            return null;
          }

          const Icon = icons[key];

          return (
            <button
              type="button"
              key={key}
              data-section={key}
              aria-label={message(key)}
              aria-describedby={`recorder-summary-${key}`}
              onClick={() => {
                open(key);
              }}>
              <span className={styles.icon}>
                <Icon
                  size={17}
                  aria-hidden />
              </span>

              <span className={styles.entry}>
                {message(key)}

                <small
                  id={`recorder-summary-${key}`}
                  title={descriptions[key]}>
                  {descriptions[key]}
                </small>
              </span>

              <ChevronRight
                size={16}
                aria-hidden />
            </button>
          );
        })}
      </div>
    </>
  );
}
