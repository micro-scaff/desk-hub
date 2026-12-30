import {
  ArrowUpRight,
  LayoutGrid,
  Settings2,
  Star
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
  saved: number;
  category: string;
  choose: (label: string) => void;
  settings: () => void;
}

/**
 * 在工具库中列出分类、工具数量和设置入口。
 * @param props 分类导航配置。
 * @param props.groups 按工具类别分组的列表。
 * @param props.visible 可见工具总数。
 * @param props.saved 可见收藏数量。
 * @param props.category 当前选中的分类。
 * @param props.choose 切换分类的回调。
 * @param props.settings 打开工具设置的回调。
 * @returns 工具库分类导航。
 */
export default function Categories({
  groups, visible, saved, category, choose, settings
}: IProps): React.JSX.Element {
  const sections = [
    {
      label: "全部工具",
      icon: LayoutGrid,
      count: visible
    },
    {
      label: "已收藏",
      icon: Star,
      count: saved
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

        return (
          <button
            type="button"
            key={label}
            aria-label={groupLabel(label)}
            aria-pressed={category === label}
            aria-controls="tool-matches"
            onClick={() => {
              return choose(label);
            }}>
            <Icon
              size={17}
              aria-hidden />

            {groupLabel(label)}

            <span>
              {count}
            </span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={settings}>
        <Settings2
          size={17}
          aria-hidden />

        {t("common:toolManagement")}

        <ArrowUpRight
          size={15}
          aria-hidden />
      </button>
    </nav>
  );
}
