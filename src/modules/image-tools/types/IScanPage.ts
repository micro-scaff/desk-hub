import type {
  IScanOptions
} from "../scan";

interface IScanPage {
  options: IScanOptions;
  crop: boolean;
  checked: boolean;
}

export type { IScanPage as default };
