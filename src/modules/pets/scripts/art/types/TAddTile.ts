/** 定义五官与染色蒙版共用的分件登记回调。 */
import type ISurface from "../../../model/rig/types/ISurface";

/**
 * 将一张透明分件绑定到所属骨骼，并指定表情和染色方式。
 * @param id 纹理名称。
 * @param bone 所属关节。
 * @param data 与原画等大的透明像素。
 * @param options 对应的五官、换色区域或花纹。
 * @returns {void} 无返回值。
 */
type TAddTile = (id: string, bone: string, data: Buffer, options: Pick<ISurface, "eye" | "lid" | "jaw" | "dye" | "pattern">) => void;

export type { TAddTile as default };
