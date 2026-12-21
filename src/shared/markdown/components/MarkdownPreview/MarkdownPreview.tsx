import {
  useEffect,
  useMemo,
  useRef
} from "react";

import renderMarkdown from "./renderMarkdown";
import styles from "./MarkdownPreview.module.css";

interface IPreviewProps {
  text: string;
  label: string;
}

export default function MarkdownPreview({
  text, label
}: IPreviewProps): React.JSX.Element {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    ref.current?.focus({
      preventScroll: true
    });
  }, []);

  const content = useMemo(() => {
    return renderMarkdown(text);
  }, [
    text
  ]);

  return (
    <article
      ref={ref}
      className={styles.preview}
      aria-label={`${label}预览`}
      tabIndex={0}>
      {text.trim() ? content : <p className={styles.empty}>还没有内容，切换到「编辑」开始记录。</p>}
    </article>
  );
}
