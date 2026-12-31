import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  ImagePlus
} from "lucide-react";

import message from "../../utils/message";
import styles from "./extras.module.css";

/**
 * 在选择图片之前说明水印用途，仅在图片解码成功后替换预览。
 * @param props 当前图片和更新函数。
 * @param props.image 选中的图片数据。
 * @param props.onChange 替换或清除水印。
 * @returns 水印预览、选择与移除操作。
 */
export default function WatermarkImage({
  image, onChange
}: {
  image: string;
  onChange: (image: string) => void;
}): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const revisionRef = useRef({
    sequence: 0
  });

  const [
    failed,
    setFailed
  ] = useState(false);

  useEffect(() => {
    const {
      current
    } = revisionRef;

    return () => {
      current.sequence++;
    };
  }, [
    image
  ]);

  function load(file: File): void {
    const id = ++revisionRef.current.sequence;

    setFailed(false);

    if (!(/^image\/(?:jpeg|png|webp)$/u).test(file.type)) {
      setFailed(true);

      return;
    }

    function failure(): void {
      if (id === revisionRef.current.sequence) {
        setFailed(true);
      }
    }

    const reader = new FileReader();

    reader.addEventListener("error", failure);
    reader.addEventListener("load", () => {
      const picture = new Image();

      picture.src = String(reader.result);
      void picture.decode().then(() => {
        if (id === revisionRef.current.sequence) {
          onChange(picture.src);
        }
      }).catch(failure);
    });
    reader.readAsDataURL(file);
  }

  return (
    <div className={styles.watermark}>
      <input
        hidden
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={event => {
          const file = event.currentTarget.files?.[0];

          event.currentTarget.value = "";

          if (file) {
            load(file);
          }
        }} />

      {image && (
        <img
          src={image}
          alt={message("watermarkImage")} />
      )}

      <button
        className="btn"
        type="button"
        onClick={() => {
          inputRef.current?.click();
        }}>
        {!image && <ImagePlus aria-hidden />}
        {message(image ? "replaceWatermark" : "addWatermark")}
      </button>

      {image && (
        <button
          className="btn"
          type="button"
          onClick={() => {
            setFailed(false);
            onChange("");
          }}>
          {message("removeImage")}
        </button>
      )}

      {failed ? (
        <small role="alert">
          {message("watermarkError")}
        </small>
      ) : (
        <small>
          {message(image ? "watermarkReady" : "watermarkHelp")}
        </small>
      )}
    </div>
  );
}
