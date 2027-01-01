/**
 * 管理搜索弹窗的分类和关键词筛选条件。
 */
import {
  useState
} from "react";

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
  categories: typeof toolGroups;
  results: typeof toolGroups;
  choose: (label: string) => void;
  search: (value: string) => void;
}

/**
 * 分类用于快速浏览，输入关键词时始终搜索所有已启用工具。
 * @param visible 当前已启用的工具列表。
 * @returns 分类、搜索条件、匹配结果及更新操作。
 */
export default function useLibrary(visible: TToolId[]): ILibrary {
  const [
    category,
    setCategory
  ] = useState("");

  const [
    query,
    setQuery
  ] = useState("");

  const categories = filterTools("", visible);

  let results = categories;

  if (query.trim()) {
    results = filterTools(query, visible);
  } else if (category) {
    results = categories.filter(group => {
      return group.label === category;
    });
  }

  return {
    category,
    query,
    categories,
    results,
    choose: label => {
      setCategory(label);
      setQuery("");
    },
    search: value => {
      setCategory("");
      setQuery(value);
    }
  };
}
