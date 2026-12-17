interface IHistoryItem {
  id: string;
  created: number;
  width: number;
  height: number;
  editable: boolean;
  saved: boolean;
}

export type { IHistoryItem as default };
