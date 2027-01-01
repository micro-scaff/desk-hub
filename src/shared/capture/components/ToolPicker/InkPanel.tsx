/**
 * 展示标注工具的属性和所选对象的编辑操作。
 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Layers,
  Palette,
  Scan,
  CopyPlus,
  Trash2
} from "lucide-react";

import t from "@/i18";
import {
  ColorField
} from "@/shared/components";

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

/**
 * 按当前工具和选中对象显示可编辑的标注属性。
 * @param props 工具状态、画笔设置及面板是否浮动。
 * @returns 标注属性面板，浮动模式无需展示属性时返回 null。
 */
export default function InkPanel(props: IToolPickerProps & { floating: boolean }): JSX.Element | null {
  const {
    tool, kind, ink, change, objects, duplicate, remove, marks, choose
  } = props;

  const [
    open,
    setOpen
  ] = useState(false);

  if (tool === "select" || typeof tool === "object") {
    return props.floating ? null : (
      <div className={styles.panel}>
        {t((tool === "select") ? "common:dragToCropThenDragEdgesToResize" : "common:dragWithinTheSelectionToCoverContentWith")}
      </div>
    );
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
      role="group"
      aria-label={t("common:annotationProperties")}>
      {editing && marks.length > 0 && (
        <button
          title={t("common:selectAllMarks")}
          aria-label={t("common:selectAllMarks")}
          disabled={objects.length === marks.length}
          onClick={() => {
            choose(marks.map(mark => {
              return mark.id ?? "";
            }));
          }}>
          <Scan />
        </button>
      )}

      {editing && marks.length > 1 && objects.length === 1 && (
        <button
          title={t("common:selectPreviousMark")}
          aria-label={t("common:selectPreviousMark")}
          onClick={() => {
            const previous = marks.at(marks.indexOf(objects[0]) - 1);

            if (previous?.id) {
              choose([
                previous.id
              ]);
            }
          }}>
          <Layers />
        </button>
      )}

      {editing &&
        (objects.length > 0 ? (
          <>
            <span>
              {t("common:selected")}
              {objects.length}
            </span>

            <button
              title={t("common:duplicateAnnotation")}
              aria-label={t("common:duplicateAnnotation")}
              onClick={duplicate}>
              <CopyPlus />
            </button>

            <button
              title={t("common:deleteAnnotation")}
              aria-label={t("common:deleteAnnotation")}
              onClick={remove}>
              <Trash2 />
            </button>
          </>
        ) : (
          <span>
            {t("common:clickToSelectDragTo")}
            {t((tool === "lasso") ? "common:lasso" : "common:marquee")}
            {t("common:shiftToMultiSelectAltToCycleOverlapping")}
          </span>
        ))}

      {paint && (
        <>
          <ColorField
            label={t("common:annotationColor")}
            value={ink.color}
            onChange={color => {
              return change({
                color
              });
            }} />

          <ColorRow {...props} />

          <NumberField
            label={t("common:opacity")}
            value={Math.round((ink.opacity ?? 1) * 100)}
            max={100}
            change={value => {
              return change({
                opacity: value / 100
              });
            }} />

          <button
            title={t("common:paletteAndNibs")}
            aria-label={t("common:paletteAndNibs")}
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

      {kind === "polyline" && !editing && (
        <span>
          {t("common:clickToAddAPointDoubleClickOr")}
        </span>
      )}
    </div>
  );
}
