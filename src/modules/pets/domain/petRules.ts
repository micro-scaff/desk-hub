import config from "../../../../conf/pets.json" with { type: "json" };
import catalog from "../species/catalog";
import kinds from "../species/kinds";
import type TPetKind from "../types/TPetKind";

const {
  actions, stages
} = config;

// 保留原配置中的按 ID 覆盖能力，未指定时采用宠物自身的默认值。
function byKind<T>(read: (kind: TPetKind) => T, overrides: Partial<Record<TPetKind, T>>): Record<TPetKind, T> {
  return Object.fromEntries(kinds.map(kind => {
    return [
      kind,
      overrides[kind] ?? read(kind)
    ];
  })) as Record<TPetKind, T>;
}

/**
 * 养成结算、日常使用、档案校验和进度界面共用的配置。
 */
const petRules = {
  ...config,

  /**
   * 桌面与外观预览共用的显示尺寸，未指定比例时跟随默认值。
   * @param stage 成长阶段序号。
   * @param scale 存档中的自定义百分比。
   * @returns 四舍五入后的像素宽度。
   */
  desktopSize(stage: number, scale = config.defaultDesktopScale): number {
    return Math.round(stages[stage].desktopSizePx * scale / 100);
  },
  names: byKind(kind => {
    return catalog[kind].name;
  }, config.names),
  initial: byKind(kind => {
    return catalog[kind].initial;
  }, config.initial),
  roamingSpeed: byKind(kind => {
    return catalog[kind].speed;
  }, config.roamingSpeed),
  growing: stages[1].minXp,
  adult: stages[2].minXp,
  activeDays: stages[2].minActiveDays,
  playFullness: -actions.play.changes.fullness,
  playEnergy: -actions.play.changes.energy
};

export default petRules;
