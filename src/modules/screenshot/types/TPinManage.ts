import type TPinBackground from "./TPinBackground";

type TPinManage =
  | {
    kind: "create" | "assign" | "dissolve" | "archive";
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
    kind: "restore" | "forget";
    id: string;
  }
  | { kind: "showAll" | "solo" | "close" | "all" | "none" }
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
