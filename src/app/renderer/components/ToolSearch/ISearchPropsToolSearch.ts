import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

/** ToolSearch 的组件参数。 */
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
