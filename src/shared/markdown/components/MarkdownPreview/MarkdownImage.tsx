import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  ImageOff
} from "lucide-react";

import t from "@/i18";

import isMarkdownImage from "../../utils/isMarkdownImage";
import styles from "./MarkdownPreview.module.css";

interface IProps {
  path: string;
  alt: string;
}

/** 用户可编辑 Markdown 路径。只向主进程请求合法资源，禁止用原文作为 img 的 src。 */
export default function MarkdownImage({
  path, alt
}: IProps): React.JSX.Element {
  const ref = useRef<HTMLSpanElement>(null);

  const [
    url,
    setUrl
  ] = useState("");

  const [
    failed,
    setFailed
  ] = useState(false);

  const local = isMarkdownImage(path);

  useEffect(() => {
    const target = ref.current;

    if (!target || !isMarkdownImage(path)) {
      return;
    }

    let disposed = false;

    let source = "";

    async function load(): Promise<void> {
      try {
        const data = await window.deskHub.markdown.readImage(path);

        if (!disposed) {
          source = URL.createObjectURL(new Blob([
            new Uint8Array(data)
          ], {
            type: "image/png"
          }));
          setUrl(source);
        }
      } catch {
        if (!disposed) {
          setFailed(true);
        }
      }
    }

    const observer = new IntersectionObserver(entries => {
      if (entries.every(entry => {
        return !entry.isIntersecting;
      })) {
        return;
      }

      observer.disconnect();
      void load();
    }, {
      rootMargin: "240px"
    });

    observer.observe(target);

    return () => {
      disposed = true;
      observer.disconnect();

      if (source) {
        URL.revokeObjectURL(source);
      }
    };
  }, [
    path
  ]);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={alt || "文档图片"}
        onError={() => {
          setFailed(true);
        }} />
    );
  }

  const unavailable = !local || failed;

  return (
    <span
      className={styles.imageState}
      ref={ref}
      role="status">
      {unavailable && (
        <ImageOff
          size={16}
          aria-hidden />
      )}

      {local ? (t((failed) ? "common:imageMissingOrCorrupted" : "common:loadingImage")) : t("common:onlyUploadedLocalImagesAreDisplayed")}
      {alt && ` · ${alt}`}
    </span>
  );
}
