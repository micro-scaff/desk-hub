import {
  useEffect,
  useState
} from "react";

import {
  imageBounds
} from "../utils/geometry";
import type {
  IRect
} from "../utils/geometry";

interface IImageOptions {
  source: string;
  demo?: boolean;
  overlay: boolean;
  setNotice: (message: string) => void;
}

interface IEditorImage {
  image?: HTMLImageElement;
  selection?: IRect;
  setSelection: (box?: IRect) => void;
}

/** 浮层等待用户框选，普通图片默认全选，示例图留出能拖动边框的区域。 */
export default function useEditorImage({
  source, demo, overlay, setNotice
}: IImageOptions): IEditorImage {
  const [
    image,
    setImage
  ] = useState<HTMLImageElement>();

  const [
    selection,
    setSelection
  ] = useState<IRect>();

  useEffect(() => {
    const img = new Image();

    function handleLoad(): void {
      if (!overlay) {
        const rect = imageBounds(img);

        if (demo) {
          rect.x = Math.round(rect.width * 0.08);
          rect.y = Math.round(rect.height * 0.09);
          rect.width -= 2 * rect.x;
          rect.height -= 2 * rect.y;
        }

        setSelection(rect);
      }

      setImage(img);
    }

    function handleError(): void {
      if (overlay) {
        window.deskHub.capture.cancel();
      } else {
        setNotice("无法打开图片，请重新截图。");
      }
    }

    img.addEventListener("load", handleLoad);
    img.addEventListener("error", handleError);
    img.src = source;

    return () => {
      img.removeEventListener("load", handleLoad);
      img.removeEventListener("error", handleError);
    };
  }, [
    source,
    demo,
    overlay,
    setNotice
  ]);

  return {
    image,
    selection,
    setSelection
  };
}
