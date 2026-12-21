import type IScanOptions from "./IScanOptions";

interface IScanPage {
  options: IScanOptions;
  crop: boolean;
  checked: boolean;
}

export type { IScanPage as default };
