import t from "@/i18";

import styles from "./CaptureOptions.module.css";

const presets = [
  [
    640,
    480
  ],
  [
    800,
    600
  ],
  [
    1280,
    720
  ]
];

interface IProps {
  width: string;
  height: string;
  setWidth: (value:string) => void;
  setHeight: (value:string) => void;
}

/**
 * 允许手动输入固定选区的像素尺寸或套用常用预设。
 * @param props 尺寸草稿及其更新方法。
 * @param props.width 宽度输入框中的原始文字。
 * @param props.height 高度输入框中的原始文字。
 * @param props.setWidth 更新宽度草稿。
 * @param props.setHeight 更新高度草稿。
 * @returns 尺寸预设按钮和宽高输入框。
 */
export default function FixedSize({
  width, height, setWidth, setHeight
}: IProps): React.JSX.Element {
  return (
    <>
      <div className={styles.choices}>
        {presets.map(([
          w,
          h
        ]) => {
          return (
            <button
              type="button"
              key={w}
              aria-pressed={Number(width) === w && Number(height) === h}
              onClick={() => {
                setWidth(String(w));
                setHeight(String(h));
              }}>
              {`${w} × ${h}`}
            </button>
          );
        })}
      </div>

      <div>
        <label>
          <span>
            {t("screenshot:width")}
          </span>

          <input
            type="number"
            min={1}
            required
            value={width}
            onChange={event => {
              return setWidth(event.target.value);
            }} />
        </label>

        <label>
          <span>
            {t("screenshot:height")}
          </span>

          <input
            type="number"
            min={1}
            required
            value={height}
            onChange={event => {
              return setHeight(event.target.value);
            }} />
        </label>

        <span>px</span>
      </div>
    </>
  );
}
