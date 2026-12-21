import type IOfficeItem from "./IOfficeItem";
import type IOfficeOptions from "./IOfficeOptions";

interface IOfficeJob {
  items: IOfficeItem[];
  current?: IOfficeItem;
  busy: boolean;
  error: string;
  progress: string;
  options: IOfficeOptions;
  select: (index: number) => void;
  remove: (all?: boolean) => void;
  range: (value: string) => void;
  edit: (values: Partial<IOfficeOptions>) => void;
  add: (files: File[]) => Promise<void>;
  save: () => Promise<void>;
  cancel: () => void;
}

export type { IOfficeJob as default };
