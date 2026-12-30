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

/**
 * 展开或折叠待办描述，展开至编辑模式时聚焦输入框。
 * @param props 描述内容和折叠状态。
 * @param props.markdown 描述编辑器的内容与输入框引用。
 * @param props.id 关联描述区域的元素编号。
 * @param props.expanded 描述区域是否展开。
 * @param props.setExpanded 更新展开状态。
 * @returns 描述编辑区的切换按钮。
 */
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
