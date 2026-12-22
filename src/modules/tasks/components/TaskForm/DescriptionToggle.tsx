import type {
  JSX
} from "react";

import {
  ChevronDown,
  FileText
} from "lucide-react";

import t from "@/i18";
import type useMarkdown from "@/shared/markdown/hooks/useMarkdown";

import styles from "./TaskForm.module.css";

interface IProps {
  markdown: ReturnType<typeof useMarkdown>;
  id: string;
  expanded: boolean;
  setExpanded: (open: boolean) => void;
}

export default function DescriptionToggle({
  markdown, id, expanded, setExpanded
}: IProps): JSX.Element {
  const populated = Boolean(markdown.text.trim());

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-controls={expanded ? id : undefined}
      aria-expanded={expanded}
      data-populated={populated}
      disabled={markdown.disabled}
      title={t("tasks:expandOrCollapseMarkdownDescription")}
      onClick={() => {
        setExpanded(!expanded);

        if (!expanded && !markdown.preview) {
          requestAnimationFrame(() => {
            markdown.textareaRef.current?.focus();
          });
        }
      }}>
      <FileText
        size={16}
        aria-hidden />

      {t((populated && !expanded) ? "tasks:hasDescription" : "tasks:description")}

      <ChevronDown
        size={14}
        aria-hidden />
    </button>
  );
}
