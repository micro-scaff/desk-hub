/**
 * 约定工具搜索面板与侧栏之间的导航和收藏操作。
 */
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

  /**
   * 从搜索结果切换到用户选中的工具。
   * @param id 目标工具编号。
   * @returns {void} 无返回值。
   */
  select: (id: TToolId) => void;

  /**
   * 退出工具搜索，保留当前页面。
   * @returns {void} 无返回值。
   */
  close: () => void;

  /**
   * 打开设置中的工具管理区域，便于调整工具的启用状态。
   * @returns {void} 无返回值。
   */
  settings: () => void;

  /**
   * 提交收藏或取消收藏后的列表，也用于撤销上一次调整。
   * @param next 按显示顺序排列的完整收藏工具编号列表。
   * @returns {void} 无返回值。
   */
  change: (next: TToolId[]) => void;
  error?: string;
}

export type { ISearchProps as default };
