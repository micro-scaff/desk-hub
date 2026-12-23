/**
 * 图片按动作各自保存裁剪位置，未配置的动作复用待机图片。
 */
interface IPhoto {
  preset: "classic" | "soft" | "custom";
  slots: Partial<Record<"idle" | "run" | "feed" | "play" | "rest", {
    id: string;
    scale: number;
    x: number;
    y: number;
    circle: boolean;
  }>>;
}

export type { IPhoto as default };
