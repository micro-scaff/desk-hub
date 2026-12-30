import {
  useState
} from "react";

import {
  Timer,
  X
} from "lucide-react";

import t from "@/i18";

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

/**
 * 配置自由框选、固定尺寸或重复上次区域，并校验延时时间。
 * @param props 表单操作。
 * @param props.cancel 关闭表单并放弃本次选择。
 * @param props.start 接收已校验的选项并启动截图。
 * @returns 截图方式与延时设置表单。
 */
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
        <strong>
          {t("screenshot:captureOptions")}
        </strong>

        <button
          type="button"
          aria-label={t("screenshot:closeCaptureOptions")}
          onClick={cancel}>
          <X size={16} />
        </button>
      </div>

      <div
        className={styles.choices}
        role="group"
        aria-label={t("screenshot:captureMode")}>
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

      {repeat && (
        <p>
          {t("screenshot:captureTheLastConfirmedScreenAreaAgainThe")}
        </p>
      )}

      <div>
        <Timer size={16} />
        {t("screenshot:delayedScreenshot")}

        <label>
          <input
            type="number"
            aria-label={t("screenshot:delayInSeconds")}
            min={0}
            max={60}
            required
            value={delay}
            onChange={event => {
              return setDelay(event.target.value);
            }} />

          <span>
            {t("screenshot:seconds")}
          </span>
        </label>
      </div>

      <div
        className={styles.choices}
        role="group"
        aria-label={t("screenshot:delayPresets")}>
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
              {value ? t("screenshot:seconds2", {
                value1: String(value)
              }) : t("screenshot:now")}
            </button>
          );
        })}
      </div>

      <button
        type="submit"
        className="btn primary">
        {Number(delay) > 0 ? t("screenshot:startCountdown") : (t((repeat) ? "screenshot:repeatLastRegion" : "screenshot:startScreenshot"))}
      </button>
    </form>
  );
}
