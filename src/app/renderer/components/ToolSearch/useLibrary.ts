import {
  useState
} from "react";

import t from "@/i18";
import {
  filterTools
} from "@/shared/contracts/tools";
import type {
  TToolId,
  toolGroups
} from "@/shared/contracts/tools";

interface ILibrary {
  category: string;
  query: string;
  manage: boolean;
  enabled: TToolId[];
  categories: typeof toolGroups;
  results: typeof toolGroups;
  choose: (label: string) => void;
  search: (value: string) => void;
}

/**
 * 按当前分类和关键词筛选已启用的工具。
 * @param visible 可见工具列表。
 * @param favorites 用户保存的收藏顺序。
 * @returns 分类、搜索条件、匹配结果及更新操作。
 */
export default function useLibrary(visible: TToolId[], favorites: TToolId[]): ILibrary {
  const [
    category,
    setCategory
  ] = useState("全部工具");

  const [
    query,
    setQuery
  ] = useState("");

  const manage = category === "已收藏";

  const categories = filterTools("", visible);

  const enabled = favorites.filter(id => {
    return visible.includes(id);
  });

  const groups = query ? filterTools(query, visible) : categories;

  let results = groups;

  if (manage) {
    const hits = new Set(groups.flatMap(group => {
      return group.ids;
    }));

    const ids = enabled.filter(id => {
      return hits.has(id);
    });

    results = ids.length > 0 ? [
      {
        label: t((query.trim()) ? "common:searchResults" : "common:sidebarOrder"),
        ids
      }
    ] : [];
  } else if (category !== "全部工具") {
    results = groups.filter(group => {
      return group.label === category;
    });
  }

  return {
    category,
    query,
    manage,
    enabled,
    categories,
    results,
    choose: label => {
      setCategory(label);
      setQuery("");
    },
    search: value => {

      // 分类是浏览入口。普通搜索覆盖所有已启用工具，收藏内的搜索单独限定范围。
      if (!manage) {
        setCategory("全部工具");
      }

      setQuery(value);
    }
  };
}
