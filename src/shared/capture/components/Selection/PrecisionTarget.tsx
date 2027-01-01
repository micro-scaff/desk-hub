/**
 * 在精确取点期间显示原图坐标、选区和鼠标操作提示。
 */
import {
  use
} from "react";

import t from "@/i18";
import formatShortcut from "@/shared/utils/formatShortcut";

import SelectionKeysContext from "../../SelectionKeysContext";
import type {
  IPoint,
  IRect
} from "../../utils/geometry";
import styles from "./Selection.module.css";

interface IProps {
  width: number;
  height: number;
  cursor: IPoint;
  preview?: IRect;
  confirm: () => void;
  cancel: () => void;
}

/**
 * 单击提交精确光标所在位置，避免画板用未经微调的鼠标位置开始拖拽。
 * @param props 原图尺寸、光标、选框和端点操作。
 * @returns 精确选区预览与鼠标交互层。
 */
export default function PrecisionTarget(props: IProps): React.JSX.Element {
  const {
    width, height, cursor, preview, confirm, cancel
  } = props;

  const key = formatShortcut(use(SelectionKeysContext).cancel, window.deskHub.mac);

  return (
    <div
      className={styles.cursor}
      onPointerDown={event => {
        event.stopPropagation();
      }}
      onClick={confirm}
      onDoubleClick={event => {
        event.stopPropagation();
      }}
      onContextMenu={event => {
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }}>
      {preview && (
        <div
          className={styles.selection}
          data-overlay
          style={{
            left: `${preview.x * 100 / width}%`,
            top: `${preview.y * 100 / height}%`,
            width: `${preview.width * 100 / width}%`,
            height: `${preview.height * 100 / height}%`
          }} />
      )}

      <div
        className={styles.point}
        style={{
          left: `${cursor.x * 100 / width}%`,
          top: `${cursor.y * 100 / height}%`
        }} />

      <span>
        {preview ? t("common:precisionEnd", {
          size: `${preview.width} × ${preview.height} px`,
          cancel: key
        }) : t("common:precisionStart", {
          x: String(cursor.x),
          y: String(cursor.y),
          cancel: key
        })}
      </span>
    </div>
  );
}
