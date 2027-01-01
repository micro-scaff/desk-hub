/**
 * 将共享的文字标注输入框定位到录制画面的点击位置。
 */
import {
  useRef
} from "react";

import LabelInput from "@/shared/capture/components/Board/LabelInput";

import type {
  IMark
} from "../../types";
import inkShape from "../../utils/inkShape";
import styles from "./controls.module.css";

/**
 * 输入期间仅在本地编辑，确认后按输入框实际位置提交多行文字。
 * @param props 当前文字与编辑结束时的回调。
 * @param props.mark 记录点击位置和颜色的文字标注。
 * @param props.finish 提交文字，空值表示取消。
 * @returns 自动聚焦、支持输入法和键盘确认的原地编辑器。
 */
export default function InkText({
  mark, finish
}: {
  mark: IMark;
  finish: (mark?: IMark) => void;
}): React.JSX.Element {
  const editorRef = useRef<HTMLDivElement>(null);

  const image = {
    x: 0,
    y: 0,
    width: innerWidth,
    height: innerHeight
  };

  const shape = inkShape(mark, image);

  return (
    <div
      ref={editorRef}
      className={styles.editor}
      style={{
        fontSize: shape.fontSize
      }}>
      <LabelInput
        label={shape}
        image={image}
        overlay={false}
        finish={text => {
          if (!text.trim()) {
            finish();

            return;
          }

          // 右侧和底部的输入框会被限制在窗口内，提交时保持相同锚点。
          const rect = editorRef.current?.querySelector("textarea")?.getBoundingClientRect();

          finish({
            ...mark,
            text,
            points: rect ? [
              {
                x: rect.left / image.width,
                y: rect.top / image.height
              }
            ] : mark.points
          });
        }} />
    </div>
  );
}
