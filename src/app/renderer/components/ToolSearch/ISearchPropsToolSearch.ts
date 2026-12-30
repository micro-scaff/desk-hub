import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

/**
 * 工具搜索、导航及收藏设置参数。
 */
interface ISearchProps {
  visible: TToolId[];
  favorites: TToolId[];
  page: TPage;
  select: (id: TToolId) => void;
  close: () => void;
  settings: () => void;
  change: (next: TToolId[]) => void;
  shortcut: string;
  error?: string;
}

export type { ISearchProps as default };
