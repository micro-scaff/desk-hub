/**
 * 为搜索弹窗提供已启用工具的分类导航。
 */
import {
  LayoutGrid
} from "lucide-react";

import groupLabel from "@/i18/groupLabel";
import t from "@/i18";
import {
  toolGroups
} from "@/shared/contracts/tools";

import icons from "../../../registry/icons";
import styles from "./Categories.module.css";

interface IProps {
  groups: typeof toolGroups;
  visible: number;
  category: string;
  choose: (label: string) => void;
}

/**
 * 列出可浏览的分类，显示各分类中已启用工具的数量。
 * @param props 分类导航配置。
 * @param props.groups 按工具类别分组的列表。
 * @param props.visible 可见工具总数。
 * @param props.category 当前选中的分类。
 * @param props.choose 切换分类的回调。
 * @returns 搜索弹窗的分类导航。
 */
export default function Categories({
  groups, visible, category, choose
}: IProps): React.JSX.Element {
  const sections = [
    {
      label: "",
      icon: LayoutGrid,
      count: visible
    },
    ...groups.map(({
      label, ids
    }) => {
      return {
        label,
        icon: icons[toolGroups.find(group => {
          return group.label === label;
        })?.ids[0] ?? ids[0]],
        count: ids.length
      };
    })
  ];

  return (
    <nav
      aria-label={t("common:toolCategories")}
      className={styles.categories}>
      {sections.map(({
        label, count, icon
      }) => {
        const Icon = icon;

        const name = label ? groupLabel(label) : t("common:all");

        return (
          <button
            type="button"
            key={label}
            aria-label={name}
            aria-pressed={category === label}
            aria-controls="tool-matches"
            onClick={() => {
              return choose(label);
            }}>
            <Icon
              size={17}
              aria-hidden />

            {name}

            <span>
              {count}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
