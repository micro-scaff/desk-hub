import {
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";

import type IPinState from "../../types/IPinState";
import styles from "./PinSelect.module.css";

interface IProps {
  state: IPinState;
  cancel: () => void;
  notice: (value: string) => void;
}

/**
 * 调整贴图窗口的显示尺寸，允许锁定原图或选区比例。
 * @param props 窗口状态与编辑反馈。
 * @param props.state 贴图尺寸、局部预览及缩放状态。
 * @param props.cancel 退出尺寸编辑。
 * @param props.notice 显示尺寸校验或调整结果。
 * @returns 尺寸输入及比例锁定面板。
 */
export default function PinSize({
  state, cancel, notice
}: IProps): JSX.Element {
  const {
    width, height
  } = state.region ?? state;

  const [
    lock,
    setLock
  ] = useState(!state.stretch);

  const [
    w,
    setW
  ] = useState(String(window.innerWidth));

  const [
    h,
    setH
  ] = useState(String(window.innerHeight));

  const [
    scale,
    setScale
  ] = useState(String(Math.round(state.scale * 10_000) / 100));

  function resize(ratio: number): void {
    setW(String(Math.round(width * ratio)));
    setH(String(Math.round(height * ratio)));
    setScale(String(Math.round(ratio * 10_000) / 100));
  }

  return (
    <form
      data-control="true"
      className={styles.size}
      onSubmit={event => {
        event.preventDefault();
        void window.deskHub.pin.
            change({
              kind: "resize",
              width: Number(w),
              height: Number(h),
              lock
            }).
            then(() => {
              cancel();
              window.requestAnimationFrame(() => {
                notice(`实际尺寸 ${window.innerWidth} × ${window.innerHeight}`);
              });
            }).
            catch(() => {
              notice("请输入有效的尺寸。");
            });
      }}>
      <label>
        <span>
          {t("screenshot:width")}
        </span>

        <input
          required
          type="number"
          min="1"
          value={w}
          onChange={event => {
            if (lock && event.target.valueAsNumber > 0) {
              resize(event.target.valueAsNumber / width);
            }

            setW(event.target.value);
          }} />
      </label>

      <label>
        <span>
          {t("screenshot:height")}
        </span>

        <input
          required
          type="number"
          min="1"
          value={h}
          onChange={event => {
            if (lock && event.target.valueAsNumber > 0) {
              resize(event.target.valueAsNumber / height);
            }

            setH(event.target.value);
          }} />
      </label>

      <label>
        <input
          type="checkbox"
          checked={lock}
          onChange={event => {
            setLock(event.target.checked);

            if (event.target.checked) {
              resize(Number(w) / width);
            }
          }} />

        <span>
          {t("screenshot:lockRatio")}
        </span>
      </label>

      <label>
        <span>
          {t("screenshot:scale")}
        </span>

        <input
          type="number"
          min="0.01"
          step="any"
          required
          disabled={!lock}
          value={scale}
          onChange={event => {
            if (event.target.valueAsNumber > 0) {
              resize(event.target.valueAsNumber / 100);
            }

            setScale(event.target.value);
          }} />
      </label>

      <button
        className="btn primary"
        type="submit">
        {t("screenshot:apply")}
      </button>

      <button
        className="btn"
        type="button"
        onClick={cancel}>
        {t("screenshot:cancel")}
      </button>
    </form>
  );
}
