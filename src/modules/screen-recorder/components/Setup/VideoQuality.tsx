import {
  Select
} from "@/shared/components";

import type {
  IControls
} from "../../types";
import message from "../../utils/message";
import styles from "./settingsHome.module.css";

/**
 * 选择输出画幅、帧率及视频质量预设，保留在高级设置中手动填写的码率。
 * @param props 录制参数与更新回调。
 * @returns 画质设置。
 */
export default function VideoQuality(props: IControls): React.JSX.Element {
  const {
    value: v, change
  } = props;

  const quality = [
    {
      value: 2_500_000,
      label: message("standard")
    },
    {
      value: 8_000_000,
      label: message("high")
    },
    {
      value: 20_000_000,
      label: message("ultra")
    }
  ];

  if (quality.every(item => {
    return item.value !== v.bitrate;
  })) {
    quality.push({
      value: v.bitrate,
      label: ""
    });
  }

  return (
    <div className={styles.quality}>
      <label>
        {message("height")}

        <Select
          label={message("height")}
          value={v.height}
          options={[
            0,
            720,
            1080,
            1440,
            2160
          ].map(value => {
            return {
              value,
              label: value ? `${value}p` : message("native")
            };
          })}
          onChange={value => {
            change({
              height: Number(value)
            });
          }} />
      </label>

      <label>
        {message("fps")}

        <Select
          label={message("fps")}
          value={v.fps}
          options={[
            15,
            24,
            30,
            60
          ].map(value => {
            return {
              value,
              label: `${value} fps`
            };
          })}
          onChange={value => {
            change({
              fps: Number(value)
            });
          }} />
      </label>

      <label>
        {message("quality")}

        <Select
          label={message("quality")}
          value={v.bitrate}
          options={quality.map(item => {
            const rate = `${item.value / 1_000_000} Mbps`;

            return {
              ...item,
              label: item.label ? `${item.label} · ${rate}` : rate
            };
          })}
          onChange={value => {
            change({
              bitrate: Number(value)
            });
          }} />
      </label>
    </div>
  );
}
