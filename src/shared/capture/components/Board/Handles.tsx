import type {
  CSSProperties,
  JSX
} from "react";

import t from "@/i18";

import type {
  IPoint
} from "../../utils/geometry";
import type {
  IShape,
  TAnnotation
} from "../../utils/drawing";
import markBounds from "../../utils/drawing/markBounds";
import rotatePoint from "../../utils/drawing/rotatePoint";
import isLine from "../../utils/drawing/isLine";
import styles from "./Handles.module.css";

interface IProps {
  objects: TAnnotation[];
  width: number;
  height: number;
  outline?: IPoint[];
  line?: IShape;
  cursor?: IPoint;
}

function points(path: IPoint[]): string {
  return path.
      map(p => {
        return `${p.x},${p.y}`;
      }).
      join(" ");
}

/**
 * 按原图坐标显示标注控制点、框选轮廓和折线预览。
 * @param props 画板上的辅助图形。
 * @param props.objects 当前选中的标注。
 * @param props.width 原图宽度。
 * @param props.height 原图高度。
 * @param props.outline 拖选过程中的边界点。
 * @param props.line 尚未完成的折线。
 * @param props.cursor 折线预览终点。
 * @returns 覆盖在画板上的交互辅助层。
 */
export default function Handles({
  objects, width, height, outline, line, cursor
}: IProps): JSX.Element {
  function at(p: IPoint): CSSProperties {
    return {
      left: `${(p.x / width) * 100}%`,
      top: `${(p.y / height) * 100}%`
    };
  }

  return (
    <div className={styles.layer}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        aria-hidden>
        {outline && (
          <polygon
            className={styles.path}
            points={points(outline)} />
        )}

        {line && (
          <polyline
            stroke={line.color}
            strokeWidth={line.lineWidth}
            opacity={line.opacity}
            fill="none"
            points={points(cursor ? [
              ...line.points,
              cursor
            ] : line.points)} />
        )}

        {objects.map(mark => {
          const {
            x, y, width: w, height: h
          } = markBounds(mark);

          return (
            <rect
              key={mark.id}
              className={styles.path}
              transform={`rotate(${mark.angle ?? 0} ${x + w / 2} ${y + h / 2})`}
              x={x}
              y={y}
              width={w}
              height={h} />
          );
        })}
      </svg>

      {objects.length === 1 &&
        objects.map(mark => {
          if (mark.tool !== "watermark" && isLine(mark.tool)) {
            return mark.points.map((p, index) => {
              const node = `${mark.id}-${index}`;

              return (
                <span
                  key={node}
                  title={t("common:dragPoint")}
                  style={at(p)}
                  data-node={index} />
              );
            });
          }

          const box = markBounds(mark);

          const {
            x, y, width: w, height: h
          } = box;

          const center = {
            x: x + w / 2,
            y: y + h / 2
          };

          const turn = rotatePoint(
              {
                x: x + w / 2,
                y
              },
              box,
              mark.angle
          );

          return (
            <div key={mark.id}>
              <span
                data-node="scale"
                title={t("common:resizeAnnotation")}
                style={at(rotatePoint(
                    {
                      x: x + w,
                      y: y + h
                    },
                    box,
                    mark.angle
                ))} />

              <span
                data-node="rotate"
                title={t("common:rotateAnnotation")}
                style={at(turn)} />

              {mark.tool === "lens" && (
                <span
                  data-node="sample"
                  title={t("common:moveMagnifierSamplePoint")}
                  style={at(mark.sample ?? center)} />
              )}
            </div>
          );
        })}
    </div>
  );
}
