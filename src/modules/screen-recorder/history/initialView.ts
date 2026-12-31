import type IHistoryView from "./IHistoryView";

/**
 * 首次查看录制历史时显示所有条目，最近录制的排在前面。
 */
const initialView: IHistoryView = {
  filter: "all",
  query: "",
  sort: "created",
  descending: true
};

export default initialView;
