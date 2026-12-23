import {
  useEffect,
  useRef
} from "react";

interface IProps {
  blob: Blob;
  turns?: number;
}

/**
 * 按队列中的手动旋转角度展示缩略图，排序和旋转时复用文件地址。
 * @param props 原始图片和方向
 * @returns 列表缩略图
 */
export default function ImageThumbnail(props: IProps): React.JSX.Element {
  const {
    blob, turns = 0
  } = props;

  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!ref.current) {
      return;
    }

    const url = URL.createObjectURL(blob);

    ref.current.src = url;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [
    blob
  ]);

  return (
    <img
      ref={ref}
      loading="lazy"
      decoding="async"
      alt=""
      style={{
        transform: `rotate(${turns * 90}deg)`
      }} />
  );
}
