/**
 * 组合待办描述编辑器与布局切换操作。
 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Maximize2,
  Minimize2
} from "lucide-react";

import t from "@/i18";
import MarkdownField from "@/shared/markdown/components/MarkdownField/MarkdownField";
import type useMarkdown from "@/shared/markdown/hooks/useMarkdown";

import styles from "./TaskForm.module.css";

interface IProps {
  markdown: ReturnType<typeof useMarkdown>;
  id: string;
}

/**
 * 在列表旁或展开的编辑区域中显示待办描述。
 * @param props 描述编辑状态和区域标识。
 * @param props.markdown Markdown 编辑器的内容与操作。
 * @param props.id 用于关联展开按钮的区域编号。
 * @returns 含布局切换按钮的描述编辑区。
 */
export default function TaskDescription({
  markdown, id
}: IProps): JSX.Element {
  const [
    full,
    setFull
  ] = useState(false);

  const Icon = full ? Minimize2 : Maximize2;

  const label = full ? "显示待办列表" : "展开编辑区";

  const toggle = (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        setFull(!full);
      }}>
      <Icon
        size={16}
        aria-hidden />

      {label}
    </button>
  );

  return (
    <div
      id={id}
      data-full={full}
      className={styles.description}>
      <MarkdownField
        {...markdown}
        label={t("tasks:description")}
        action={toggle}
        placeholder={t("tasks:descriptionPlaceholder")} />
    </div>
  );
}
