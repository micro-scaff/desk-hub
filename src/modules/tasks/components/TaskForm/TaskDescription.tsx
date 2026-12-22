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
        placeholder={"记录执行步骤、参考资料或检查清单…\n可粘贴或拖入图片"} />
    </div>
  );
}
