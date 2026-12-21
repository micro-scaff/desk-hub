interface IRunContext {
  signal: AbortSignal;
  progress: (label: string) => void;
}

export type { IRunContext as default };
