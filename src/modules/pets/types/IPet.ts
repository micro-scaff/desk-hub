/** 单只宠物的养成存档。三项状态为 0 至 100 的整数，时间以毫秒为单位。 */
interface IPet {
  name: string;
  xp: number;
  fullness: number;
  mood: number;
  energy: number;
  createdAt: number;
  updatedAt: number;
  roaming: boolean;
}

export type { IPet as default };
