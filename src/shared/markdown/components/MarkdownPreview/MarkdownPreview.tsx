import {
  useEffect,
  useMemo,
  useRef
} from "react";

import t from "@/i18";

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
      aria-label={t("common:preview2", {
        value1: String(label)
      })}
      tabIndex={0}>
      {text.trim() ? content : (
        <p className={styles.empty}>
          {t("common:noContentYetSwitchToEditToStart")}
        </p>
      )}
    </article>
  );
}
