interface IOfficeTask {
  signal: AbortSignal;
  progress: (message: string) => void;
}

export type { IOfficeTask as default };
