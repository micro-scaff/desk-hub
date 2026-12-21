import type {
  JSX
} from "react";

import type {
  IShape
} from "../../utils/drawing";
import type {
  IRect
} from "../../utils/geometry";
import styles from "./Board.module.css";

interface IProps {
  label: IShape;
  image: IRect;
  overlay: boolean;
  finish: (value: string) => void;
}

export default function LabelInput({
  label, image, overlay, finish
}: IProps): JSX.Element {
  const [
    p
  ] = label.points;

  const x = (p.x / image.width) * 100;

  const y = (p.y / image.height) * 100;

  return (
    <textarea
      className={styles.label}
      aria-label="输入标注文字"
      autoFocus
      rows={2}
      title="Enter 确认，Shift + Enter 换行，Esc 取消"
      defaultValue={label.text}
      style={{
        left: overlay ? `${Math.max(0, Math.min(70, x))}%` : `clamp(0px, ${x}%, 100% - min(8em, 30%))`,
        top: overlay ? `${Math.max(0, Math.min(75, y))}%` : `clamp(0px, ${y}%, 100% - min(4em, 25%))`,
        maxWidth: overlay ? undefined : `min(30%, max(8em, ${100 - x}%))`,
        color: label.color,
        background: label.backgroundOpacity ? label.background : undefined
      }}
      onKeyDown={event => {
        event.stopPropagation();

        if (event.nativeEvent.isComposing) {
          return;
        }

        if (event.key === "Escape") {
          event.currentTarget.value = "";
        }

        if ((event.key === "Enter" && !event.shiftKey) || event.key === "Escape") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      onPointerDown={event => {
        return event.stopPropagation();
      }}
      onDoubleClick={event => {
        return event.stopPropagation();
      }}
      onBlur={event => {
        return finish(event.target.value);
      }} />
  );
}
