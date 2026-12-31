import type {
  IControls
} from "../../types";
import WatermarkImage from "./WatermarkImage";
import message from "../../utils/message";
import styles from "./setup.module.css";

/**
 * 配置光标、摄像头、水印和自定义码率。
 * @param props 录制参数、更新回调与开关构造方法。
 * @returns 配置光标、摄像头、水印和自定义码率。
 */
export default function Effects(props:IControls): React.JSX.Element {
  const {
    value: v, change, check
  } = props;

  return (
    <>
      <div className={styles.checks}>
        {check("highlight")}
        {check("clicks")}
        {check("keys")}
        {check("camera")}
      </div>

      {v.camera && (
        <>
          {check("circle")}

          <label>
            {message("size")}

            <input
              type="range"
              min="0.1"
              max="0.45"
              step="0.01"
              value={v.cameraBox.width}
              onChange={e => {
                const width = Number(e.target.value);

                const height = width * 4 / 3;

                change({
                  cameraBox: {
                    width,
                    height,
                    x: Math.min(1 - width, v.cameraBox.x),
                    y: Math.min(1 - height, v.cameraBox.y)
                  }
                });
              }} />
          </label>
        </>
      )}

      <div className={styles.sectionTitle}>
        {message("overlayBrand")}
      </div>

      <label>
        {message("watermark")}

        <input
          value={v.watermark}
          maxLength={120}
          onChange={e => {
            change({
              watermark: e.target.value
            });
          }} />
      </label>

      {check("watermarkTime")}

      <WatermarkImage
        image={v.watermarkImage}
        onChange={image => {
          change({
            watermarkImage: image
          });
        }} />

      <label>
        <span>
          {message("sliderBitrate")}
          {" "}
(Mbps)
        </span>

        <input
          type="number"
          min="1"
          max="100"
          step="0.5"
          value={v.bitrate / 1_000_000}
          onChange={e => {
            change({
              bitrate: Math.max(1, Math.min(100, e.target.valueAsNumber || 1)) * 1_000_000
            });
          }} />
      </label>
    </>

  );
}
