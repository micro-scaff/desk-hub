/** 庭院展示和漫游设置共用的宠物档案与操作。 */
import type {
  IPet,
  TPetKind
} from "../../../types";

/** 由宠物页提供的成长信息、保存状态和桌面漫游入口。 */
interface IGarden {
  kind: TPetKind;
  pet: IPet;
  busy: boolean;
  desktopFull: boolean;
  stage: 0 | 1 | 2;
  active: boolean;
  changeMode: (mode: NonNullable<IPet["roamingMode"]>) => void;
  toggle: () => void;
  stageLabel: string;
}

export type { IGarden as default };
