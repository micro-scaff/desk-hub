import type TPinBackground from "./TPinBackground";

interface IPinPanel {
  groups: string[];
  solo: boolean;
  background: TPinBackground;
  archives: Array<{
    id: string;
    name: string;
    saved: number;
  }>;
  pins: Array<{
    id: number;
    label: string;
    group: string;
    selected: boolean;
    hidden: boolean;
    pinned: boolean;
    width: number;
    height: number;
    opacity: number;
  }>;
}

export type { IPinPanel as default };
