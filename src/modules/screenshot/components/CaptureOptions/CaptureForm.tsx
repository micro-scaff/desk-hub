import {
  useState
} from "react";

import {
  Timer,
  X
} from "lucide-react";

import type ICaptureOptions from "../../types/ICaptureOptions";
import FixedSize from "./FixedSize";
import styles from "./CaptureOptions.module.css";

interface IProps {
  cancel: () => void;
  start: (options: ICaptureOptions) => void;
}

const modes = [
  "自由框选",
  "固定尺寸",
  "上次区域"
];

export default function CaptureForm({
  cancel, start
}: IProps): React.JSX.Element {
  const [
    mode,
    setMode
  ] = useState(modes[0]);

  const [
    delay,
    setDelay
  ] = useState("0");

  const [
    width,
    setWidth
  ] = useState("800");

  const [
    height,
    setHeight
  ] = useState("600");

  const fixed = mode === "固定尺寸";

  const repeat = mode === "上次区域";

  return (
    <form onSubmit={event => {
      event.preventDefault();
      start({
        delay: Number(delay),
        repeat,
        size: fixed ? {
          width: Number(width),
          height: Number(height)
        } : undefined
      });
    }}>
      <div>
        <strong>截图选项</strong>

        <button
          type="button"
          aria-label="关闭截图选项"
          onClick={cancel}>
          <X size={16} />
        </button>
      </div>

      <div
        className={styles.choices}
        role="group"
        aria-label="截图模式">
        {modes.map(item => {
          return (
            <button
              key={item}
              type="button"
              aria-pressed={item === mode}
              onClick={() => {
                return setMode(item);
              }}>
              {item}
            </button>
          );
        })}
      </div>

      {fixed && (
        <FixedSize
          width={width}
          height={height}
          setWidth={setWidth}
          setHeight={setHeight} />
      )}

      {repeat && <p>按上次确认的屏幕位置重新取景。只记住本次运行中的选区。</p>}

      <div>
        <Timer size={16} />
        延时截图

        <label>
          <input
            type="number"
            aria-label="延时秒数"
            min={0}
            max={60}
            required
            value={delay}
            onChange={event => {
              return setDelay(event.target.value);
            }} />

          <span>秒</span>
        </label>
      </div>

      <div
        className={styles.choices}
        role="group"
        aria-label="延时预设">
        {[
          0,
          3,
          5,
          10
        ].map(value => {
          return (
            <button
              key={value}
              type="button"
              aria-pressed={String(value) === delay}
              onClick={() => {
                return setDelay(String(value));
              }}>
              {value ? `${value} 秒` : "立即"}
            </button>
          );
        })}
      </div>

      <button
        type="submit"
        className="btn primary">
        {Number(delay) > 0 ? "开始倒计时" : (repeat ? "重复上次区域" : "开始截图")}
      </button>
    </form>
  );
}
