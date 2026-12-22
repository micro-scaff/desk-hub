import type {
  IRect,
  IPoint
} from "../../utils/geometry";

/** SizeDialog 的组件参数。 */
interface IProps {
  box: IRect;
  width: number;
  height: number;
  dip: boolean;
  scales: IPoint;
  select: (box: IRect) => void;
  close: () => void;
}

export type { IProps as default };
