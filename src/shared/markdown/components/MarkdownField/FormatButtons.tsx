import {
  Bold,
  Heading2,
  List,
  Quote
} from "lucide-react";

import t from "@/i18";

import styles from "./MarkdownField.module.css";

const formats = [
  {
    icon: Heading2,
    name: "小标题",
    before: "## "
  },
  {
    icon: Bold,
    name: "加粗文字",
    before: "**",
    after: "**"
  },
  {
    icon: List,
    name: "列表项",
    before: "- "
  },
  {
    icon: Quote,
    name: "引用",
    before: "> "
  }
];

interface IProps {
  format: (before: string, after: string, placeholder: string) => void;
  disabled: boolean;
}

/**
 * 为选中文本提供标题、加粗、列表和引用格式。
 * @param props 格式化操作及工具栏状态。
 * @param props.format 按前缀、后缀和空选区占位文字修改正文。
 * @param props.disabled 是否禁止格式化。
 * @returns Markdown 格式工具栏。
 */
export default function FormatButtons({
  format, disabled
}: IProps): React.JSX.Element {
  return (
    <div
      className={styles.formats}
      role="group"
      aria-label={t("common:markdownFormat")}>
      {formats.map(({
        icon, name, before, after
      }) => {
        const Icon = icon;

        return (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={name}
            disabled={disabled}
            onClick={() => {
              format(before, after ?? "", name);
            }}>
            <Icon
              size={16}
              aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
