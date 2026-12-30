import type TPinBackground from "./TPinBackground";

/**
 * 管理面板可提交的单窗、批量、分组和存档操作及各自的目标参数。
 */
type TPinManage =
  | {
    kind: "create" | "dissolve" | "archive";
    group: string;
  }
  | {
    kind: "rename";
    group: string;
    name: string;
  }
  | {
    kind: "sort";
    group: string;
    step: number;
  }
  | {
    kind: "restore";
    id: string;
  }
  | {
    kind: "forget";
    id: string;
    confirmed: true;
  }
  | {
    kind: "close";
    ids: number[];
    confirmed: true;
  }
  | { kind: "showAll" | "solo" | "all" | "none" }
  | {
    kind: "toggle" | "focus";
    id: number;
  }
  | {
    kind: "opacity";
    value: number;
  }
  | {
    kind: "background";
    value: TPinBackground;
  }
  | {
    kind: "move";
    x: number;
    y: number;
    group?: string;
  }
  | {
    kind: "visible";
    visible: boolean;
    group?: string;
  };

export type { TPinManage as default };
