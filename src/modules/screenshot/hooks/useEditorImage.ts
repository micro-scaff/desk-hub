import {
  use,
  useEffect,
  useState
} from "react";

import CaptureContext from "../components/Overlay/CaptureContext";
import {
  imageBounds
} from "../utils/geometry";
import type {
  IRect
} from "../utils/geometry";

interface IImageOptions {
  source: string;
  overlay: boolean;
  setNotice: (message: string) => void;
}

interface IEditorImage {
  image?: HTMLImageElement;
  selection?: IRect;
  setSelection: (box?: IRect) => void;
}

/** 截图浮层等待用户框选，编辑器载入图片后默认选中整张图。 */
export default function useEditorImage({
  source, overlay, setNotice
}: IImageOptions): IEditorImage {
  const {
    initial
  } = use(CaptureContext);

  const [
    image,
    setImage
  ] = useState<HTMLImageElement>();

  const [
    selection,
    setSelection
  ] = useState(initial);

  useEffect(() => {
    const img = new Image();

    function handleLoad(): void {
      if (!overlay) {
        setSelection(imageBounds(img));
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
    overlay,
    setNotice
  ]);

  return {
    image,
    selection,
    setSelection
  };
}
