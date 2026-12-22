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
