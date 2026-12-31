import {
  Play
} from "lucide-react";

import type {
  IRecording
} from "../../types";
import useThumbnail from "../../hooks/useThumbnail";
import styles from "./thumbnail.module.css";

/**
 * 显示录屏首帧或录音封面，由外层预览按钮提供操作和无障碍名称。
 * @param props 历史条目。
 * @param props.item 当前录制信息。
 * @returns 仅作装饰的媒体缩略图。
 */
export default function Thumbnail({
  item
}: {
  item: IRecording;
}): React.JSX.Element {
  const frame = useThumbnail(item.audioOnly ? "" : item.urls.video);

  return (
    <span
      className={styles.cover}
      aria-hidden>
      {item.audioOnly ? (
        <svg
          className={styles.wave}
          viewBox="0 0 88 50">
          <path d="M6 23v4 M10 20v10 M14 16v18 M18 21v8 M22 13v24 M26 17v16 M30 21v8 M34 15v20 M38 19v12 M42 10v30 M46 18v14 M50 13v24 M54 20v10 M58 17v16 M62 12v26 M66 18v14 M70 21v8 M74 17v16 M78 20v10 M82 23v4" />
        </svg>
      ) : (
        <canvas
          key={item.urls.video}
          ref={frame}
          width={176}
          height={100} />
      )}

      <span className={styles.play}>
        <Play
          size={12}
          fill="currentColor" />
      </span>
    </span>
  );
}
