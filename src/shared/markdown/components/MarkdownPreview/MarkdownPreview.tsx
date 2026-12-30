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

/**
 * 将正文渲染为可聚焦的只读预览区域。
 * @param props 正文和字段名称。
 * @param props.text 待展示的 Markdown 原文。
 * @param props.label 用于生成预览区无障碍标签的字段名称。
 * @returns 正文预览或空内容提示。
 */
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
