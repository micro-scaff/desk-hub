import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import t from "@/i18";
import {
  ColorField,
  Slider
} from "@/shared/components";

import type {
  IRect
} from "../../utils/geometry";
import compose from "../../utils/output/compose";
import frameStyle from "../../utils/output/frameStyle";
import styles from "./OutputMenu.module.css";

interface IProps {
  canvas: RefObject<HTMLCanvasElement | null>;
  selection: IRect;
  style: typeof frameStyle;
  change: (value: typeof frameStyle) => void;
}
const controls = [
  [
    "radius",
    "圆角",
    240
  ],
  [
    "border",
    "边框",
    64
  ],
  [
    "shadow",
    "阴影",
    80
  ],
  [
    "margin",
    "留白",
    200
  ]
] as const;

/**
 * 预览截图选区添加外框后的效果与输出尺寸。
 * @param props 外框预览配置。
 * @param props.canvas 含标注的原画布。
 * @param props.selection 待输出的选区。
 * @param props.style 当前外框样式。
 * @param props.change 更新外框样式的回调。
 * @returns 外框预览与样式设置面板。
 */
export default function FramePanel({
  canvas, selection, style, change
}: IProps): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);

  const sizeRef = useRef<HTMLOutputElement>(null);

  useLayoutEffect(() => {
    if (!canvas.current || !ref.current || !sizeRef.current) {
      return;
    }

    const result = compose(canvas.current, selection, style, 520);

    ref.current.replaceChildren(result.canvas);
    sizeRef.current.value = `${result.bounds.width} × ${result.bounds.height} px`;
  }, [
    canvas,
    selection,
    style
  ]);

  return (
    <>
      <div
        className={styles.preview}
        ref={ref} />

      <div className={styles.line}>
        <output ref={sizeRef} />

        <button
          className="btn"
          onClick={() => {
            return change(frameStyle);
          }}>
          {t("common:resetStyle")}
        </button>
      </div>

      {controls.map(([
        key,
        name,
        max
      ]) => {
        const color = key === "border" ? "color" : (key === "shadow" ? "shadowColor" : undefined);

        const limit = key === "radius" ? Math.min(max, Math.floor(Math.min(selection.width, selection.height) / 2)) : max;

        return (
          <div
            key={key}
            className={styles.line}>
            <label>
              {name}

              <Slider
                value={Math.min(style[key], limit)}
                min={0}
                max={limit}
                onChange={event => {
                  return change({
                    ...style,
                    [key]: event.target.valueAsNumber
                  });
                }} />
            </label>

            <output>
              {`${Math.min(style[key], limit)} px`}
            </output>

            {color && (
              <ColorField
                label={t("common:color", {
                  value1: String(name)
                })}
                value={style[color]}
                onChange={value => {
                  return change({
                    ...style,
                    [color]: value
                  });
                }} />
            )}
          </div>
        );
      })}
    </>
  );
}
