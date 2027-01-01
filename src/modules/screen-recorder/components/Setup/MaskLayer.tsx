/**
 * 在缩略图上显示所有遮挡效果，选择框与缩放手柄仅在编辑模式出现。
 */
import type {
  RefObject
} from "react";

import type {
  IMaskEditor,
  IBox,
  IMask
} from "../../types";
import boxStyle from "../../utils/setup/boxStyle";
import message from "../../utils/message";
import MaskCanvas from "./MaskCanvas";
import styles from "./maskLayer.module.css";

const directions = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w"
];

interface IProps {
  editor: IMaskEditor;
  image: RefObject<HTMLImageElement | null>;
  region: IBox;
  masks: IMask[];
}

/**
 * 选中遮挡框后显示八个缩放手柄，并同步侧栏中的编辑对象。
 * @param props 预览图引用、选区、含临时位置的遮挡列表与编辑方法。
 * @returns 遮挡画布和独立的交互层。
 */
export default function MaskLayer(props: IProps): React.JSX.Element {
  const {
    editor, image, region, masks
  } = props;

  return (
    <>
      <MaskCanvas
        image={image}
        size={editor.size}
        region={region}
        masks={masks} />

      {editor.active && Array.from(editor.masks.keys(), index => {
        const selected = index === editor.selected;

        const title = `${message("maskArea")} ${index + 1}`;

        return (
          <button
            key={index}
            type="button"
            className={styles.box}
            data-mask-index={index}
            aria-label={title}
            aria-pressed={selected}
            onClick={() => {
              editor.select(index);
            }}
            onFocus={() => {
              editor.select(index);
            }}
            style={boxStyle(masks[index])}>
            {selected && directions.map(direction => {
              return (
                <span
                  key={direction}
                  aria-hidden
                  data-direction={direction}
                  className={styles.handle}
                  style={{
                    cursor: `${direction}-resize`,
                    left: direction.includes("w") ? 0 : (direction.includes("e") ? "100%" : "50%"),
                    top: direction.includes("n") ? 0 : (direction.includes("s") ? "100%" : "50%")
                  }} />
              );
            })}
          </button>
        );
      })}
    </>
  );
}
