interface IPreferences {
  name: string;
  colors: string[];
  nibs: number[];
  brushes: Record<string, { color: string;
width: number; }>;
}

export type { IPreferences as default };
