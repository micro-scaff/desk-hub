import type IPortraitSettings from "./IPortraitSettings";

interface IControls {
  settings: IPortraitSettings;
  update: (next: Partial<IPortraitSettings>) => void;
}

export type { IControls as default };
