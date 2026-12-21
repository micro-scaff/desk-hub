import type IFilters from "./IFilters";

interface IFilterProps {
  options: IFilters;
  update: (options: IFilters) => void;
}

export type { IFilterProps as default };
