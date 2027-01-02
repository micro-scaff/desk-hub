/** 描述常规分件、道具和动作补绘的离线图块。 */
import type ISurface from "../../../model/rig/types/ISurface";
import type ITexture from "./ITexture";
import type IView from "./IView";

/**
 * 图块携带运行时材质和关节映射，翻滚动作还需为各视角分配纹理空间。
 */
interface ITile extends Omit<ISurface, "box" | "views">, ITexture {
  views?: IView[];
  center?: IView["center"];
  hull?: IView["hull"];
}

export type { ITile as default };
