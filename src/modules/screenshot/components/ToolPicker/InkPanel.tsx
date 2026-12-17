import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Palette,
  CopyPlus,
  Trash2
} from "lucide-react";

import type {
  IToolPickerProps
} from "../../types";
import isLine from "../../utils/drawing/isLine";
import ArrowFields from "./ArrowFields";
import ColorRow from "./ColorRow";
import Nibs from "./Nibs";
import NumberField from "./NumberField";
import PaletteDialog from "./PaletteDialog";
import StyleFields from "./StyleFields";
import TextFields from "./TextFields";
import styles from "./InkPanel.module.css";

export default function InkPanel(props: IToolPickerProps & { popup?: boolean }): JSX.Element | null {
  const {
    tool, kind, ink, change, objects, duplicate, remove
  } = props;

  const [
    open,
    setOpen
  ] = useState(false);

  if (tool === "select") {
    return null;
  }

  const editing = tool === "object" || tool === "lasso";

  const name = typeof kind === "string" ? kind : "cover";

  const paint = ![
    "object",
    "lasso",
    "cover",
    "watermark",
    "eraser",
    "mosaic",
    "blur"
  ].includes(name);

  const type = kind === "text" || kind === "badge";

  const nib = (!type && paint) || kind === "eraser";

  return (
    <div
      className={styles.panel}
      data-popup={props.popup}
      data-editing={editing}
      aria-label="标注属性">
      {editing &&
        (objects.length > 0 ? (
          <div className={styles.selection}>
            <span>
              已选
              {objects.length}
            </span>

            <button
              title="复制标注 (⌘ / Ctrl + D)"
              aria-label="复制标注"
              onClick={duplicate}>
              <CopyPlus />
            </button>

            <button
              title="删除标注"
              aria-label="删除标注"
              onClick={remove}>
              <Trash2 />
            </button>
          </div>
        ) : (
          <span>
            点击选中，拖动
            {tool === "lasso" ? "套索" : "框选"}
            ，Shift 多选，Alt 切换重叠标注，双击改字
          </span>
        ))}

      {paint && (
        <>
          <input
            type="color"
            aria-label="标注颜色"
            value={ink.color}
            onChange={e => {
              return change({
                color: e.target.value
              });
            }} />

          <ColorRow {...props} />

          <NumberField
            label="不透明度 %"
            value={Math.round((ink.opacity ?? 1) * 100)}
            max={100}
            change={value => {
              return change({
                opacity: value / 100
              });
            }} />

          <button
            className={styles.palette}
            title="调色板与笔尖"
            aria-label="调色板与笔尖"
            aria-haspopup="dialog"
            onClick={() => {
              return setOpen(true);
            }}>
            <Palette />
          </button>

          {open && (
            <PaletteDialog
              {...props}
              close={() => {
                return setOpen(false);
              }} />
          )}
        </>
      )}

      {nib && <Nibs {...props} />}
      <StyleFields {...props} />
      {isLine(kind) && <ArrowFields {...props} />}
      {type && <TextFields {...props} />}
      {kind === "polyline" && !editing && <span>单击加点，双击或 Enter 完成</span>}
    </div>
  );
}
