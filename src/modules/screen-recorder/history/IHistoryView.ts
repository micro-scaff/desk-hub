/**
 * 历史页筛选与排序状态，编辑返回时恢复来源行及滚动位置。
 */
interface IHistoryView {
  filter: "all" | "video" | "audio";
  query: string;
  sort: "created" | "duration" | "size";
  descending: boolean;
  resume?: { id: string;
offset: number; };
}

export default IHistoryView;
