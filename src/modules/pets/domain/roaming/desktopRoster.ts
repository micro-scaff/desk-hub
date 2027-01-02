/**
 * 统一计算桌面宠物名额和载入档案后的漫游状态。
 */
import type {
  IPetHome
} from "../../types";
import adoptedPets from "../home/adoptedPets";
import petRules from "../../config/petRules";

interface IRoster {
  pets: ReturnType<typeof adoptedPets>;
  full: boolean;
  home: IPetHome;
}

/**
 * 按图鉴顺序保留已开启漫游的前两只。固定位置也占名额，超出的宠物只关闭漫游。
 * @param home 已校验的家庭档案，可能由多份当前版本的档案合并。
 * @returns 桌面宠物、是否满员及修正后的档案。没有超限时复用原档案。
 */
export default function desktopRoster(home: IPetHome): IRoster {
  const roaming = adoptedPets(home).filter(([
    , pet
  ]) => {
    return pet.roaming;
  });

  const limit = petRules.maxDesktopPets;

  const next = roaming.length > limit ? {
    ...home
  } : home;

  for (const [
    kind,
    pet
  ] of roaming.slice(limit)) {
    next[kind] = {
      ...pet,
      roaming: false
    };
  }

  return {
    pets: roaming.slice(0, limit),
    full: roaming.length >= limit,
    home: next
  };
}
