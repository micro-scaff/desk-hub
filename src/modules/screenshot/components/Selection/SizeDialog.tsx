import {
  use,
  useLayoutEffect,
  useRef
} from "react";

import type {
  IRect,
  IPoint
} from "../../utils/geometry";
import CaptureContext from "../Overlay/CaptureContext";
import useDimensions from "./useDimensions";
import NumberField from "./NumberField";
import styles from "./SizeDialog.module.css";

interface IProps {
  box: IRect;
  width: number;
  height: number;
  dip: boolean;
  scales: IPoint;
  select: (box: IRect) => void;
  close: () => void;
}

const anchors = [
  "左上",
  "上方",
  "右上",
  "左侧",
  "中心",
  "右侧",
  "左下",
  "下方",
  "右下"
];

const modes = [
  "自由",
  "原比例",
  "1∶1",
  "4∶3",
  "16∶9",
  "自定义"
];

export default function SizeDialog(props: IProps): React.JSX.Element {
  const {
    ratio, setRatio
  } = use(CaptureContext);

  const ref = useRef<HTMLDialogElement>(null);

  const {
    dip, select, close
  } = props;

  const {
    edits, edit, target, lock
  } = useDimensions({
    ...props,
    ratio
  });

  useLayoutEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label="调整选区"
      onClose={close}>
      <form onSubmit={event => {
        event.preventDefault();

        if (target) {
          setRatio?.(lock);
          select(target);
          ref.current?.close();
        }
      }}>
        <h2>调整选区</h2>

        <div>
          <label>
            <span>宽</span>

            <NumberField
              label="选区宽度"
              value={edits.w}
              dip={dip}
              field="w"
              set={edit} />
          </label>

          <label>
            <span>高</span>

            <NumberField
              label="选区高度"
              value={edits.h}
              dip={dip}
              field="h"
              set={edit} />
          </label>

          {dip ? "DIP" : "px"}
        </div>

        <label>
          <span>固定锚点</span>

          <select
            value={edits.anchor}
            onChange={event => {
              return edit({
                anchor: Number(event.target.value)
              });
            }}>
            {anchors.map((item, index) => {
              return (
                <option
                  key={item}
                  value={index}>
                  {item}
                </option>
              );
            })}
          </select>
        </label>

        <label>
          <span>长宽比</span>

          <select
            value={edits.mode}
            onChange={event => {
              return edit({
                mode: event.target.value
              });
            }}>
            {ratio && <option value="保留比例">保留已锁定比例</option>}

            {modes.map(item => {
              return (
                <option key={item}>
                  {item}
                </option>
              );
            })}
          </select>
        </label>

        {edits.mode === "自定义" && (
          <div>
            <NumberField
              label="比例宽"
              value={edits.a}
              field="a"
              set={edit} />

            <span>∶</span>

            <NumberField
              label="比例高"
              value={edits.b}
              field="b"
              set={edit} />
          </div>
        )}

        {target ? (
          <p>
            {`应用后为 ${target.width} × ${target.height} px`}
          </p>
        ) : <p role="alert">尺寸无效或超出屏幕，请调整尺寸或锚点。</p>}

        <footer>
          <button
            type="button"
            className="btn"
            onClick={() => {
              return ref.current?.close();
            }}>
            取消
          </button>

          <button
            type="submit"
            className="btn primary"
            disabled={!target}>
            应用
          </button>
        </footer>
      </form>
    </dialog>
  );
}
