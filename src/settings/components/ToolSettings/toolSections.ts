/**
 * 按工具管理的筛选条件生成列表，保留工具分类或用户设置的收藏顺序。
 */
import t from "@/i18";
import groupLabel from "@/i18/groupLabel";
import {
  filterTools,
  toolIds
} from "@/shared/contracts/tools";
import type {
  TToolId
} from "@/shared/contracts/tools";

import type {
  ISettings
} from "../../schema";

interface ISection {
  title: string;
  ids: TToolId[];
  sortable: boolean;
}

/**
 * 已收藏视图单列显示侧栏顺序，停用的收藏另列，搜索期间不允许按局部结果排序。
 * @param view 显示全部工具、已收藏或已停用工具。
 * @param query 工具名称、别名或分类关键词。
 * @param enabled 工具启用状态。
 * @param favorites 包括已停用工具的完整收藏顺序。
 * @returns 不含空分组的工具列表。
 */
export default function toolSections(
    view: "all" | "favorites" | "disabled",
    query: string,
    enabled: ISettings["enabled"],
    favorites: TToolId[]
): ISection[] {
  const scope = view === "disabled" ? toolIds.filter(id => {
    return enabled[id] === false;
  }) : undefined;

  const groups = filterTools(query, scope);

  if (view !== "favorites") {
    return groups.map(group => {
      return {
        title: groupLabel(group.label),
        ids: group.ids,
        sortable: false
      };
    });
  }

  const hits = new Set(groups.flatMap(group => {
    return group.ids;
  }));

  const pinned = favorites.filter(id => {
    return hits.has(id);
  });

  const active = pinned.filter(id => {
    return enabled[id];
  });

  const hidden = pinned.filter(id => {
    return enabled[id] === false;
  });

  return [
    {
      title: t("common:sidebarOrder"),
      ids: active,
      sortable: !query.trim() && active.length > 1
    },
    {
      title: t("common:disabledFavorites"),
      ids: hidden,
      sortable: false
    }
  ].filter(group => {
    return group.ids.length;
  });
}
