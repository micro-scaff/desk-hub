import type {
  TCareAction,
  TPetKind
} from "../../types";
import type IDueItem from "./IDueItem";

/**
 * 气泡唯一标识阻止旧界面的延迟点击作用在新事项上。
 */
interface ICard {
  token: number;
  kind: TPetKind;
  mode: "agenda" | "rest" | "accepted" | "care";
  care?: TCareAction;
  name?: string;
  later: boolean;
  items: IDueItem[];
}

export type { ICard as default };
