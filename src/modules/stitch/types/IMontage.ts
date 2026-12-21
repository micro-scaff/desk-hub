interface IMontage {
  direction: "vertical" | "horizontal" | "grid";
  gap: number;
  columns: number;
  background: string;
  scale: number;
}

export type { IMontage as default };
