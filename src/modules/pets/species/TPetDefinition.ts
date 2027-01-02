/** 物种静态定义及独立分阶段模型的图集约束。 */
import type ICoat from "@/shared/avatar/types/ICoat";

import type TKind from "../model/TKind";
import type TSkeleton from "../model/TSkeleton";
import type TTemplateSkeleton from "../model/TTemplateSkeleton";
import type IPetStats from "../types/IPetStats";

interface IForestShape {
  bodyLength: number;
  legLength: number;
  legWidth: number;
  headScale: number;
  tailLength: number;
  tailVolume: number;
}

interface IHead {
  x: number;
  y: number;
  eye: number;
  gap: number;
  ear: number;
  top: number;
}

/**
 * 一只宠物的静态定义。主进程、图鉴与制图工具均可直接读取，无需启动绘制引擎。
 * @typeParam S 骨架约束可选择的造型、动作及额外关节数据。
 */
type TPetDefinition<S extends TSkeleton = TSkeleton> = {
  skeleton: S;
  anatomy: TKind<S>;
  name: string;
  initial: IPetStats;
  speed: number;
  theme: "apricot" | "mint" | "rose" | "lilac" | "lemon";
  portrait: {
    x: number;
    y: number;
    width: number;
  };
  regions: Readonly<Partial<Record<keyof ICoat, string | false>>>;
  paletteLabels?: readonly [string, string, string, string];
  palette: [ICoat, ICoat, ICoat, ICoat];
  defaultPalette: 0 | 1 | 2 | 3;
  motion: {
    run: TKind<S>;
    feed: TKind<S>;
    play: TKind<S>;
    stride: number;
    period: number;
    tempo: number;
    preparation?: number;
    minimumPeriod?: {
      target: number;
      quiet: number;
      active: number;
    };
    rates?: Partial<Record<"feed" | "pet" | "play" | "rest" | "stretch", number>>;
    transitionRate?: number;
  };
} & (S extends TTemplateSkeleton ? object : {
  atlasStages: readonly [string, string, string];
}) & (S extends "small" ? { head: IHead } : S extends "forest" ? { shape: IForestShape } : object);

export type { TPetDefinition as default };
