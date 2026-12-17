import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";

interface IOptions {
  prefs: IOutputSettings;
  busy: boolean;
  run: (result: Promise<IOutputSettings>) => Promise<void>;
}

export type { IOptions as default };
