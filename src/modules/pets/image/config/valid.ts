import type IPhoto from "../types/IPhoto";

/**
 * 校验受管资源标识和有限范围的画布调整参数。
 * @param value 存档或编辑器提供的图片配置。
 * @returns 是否可以交给图片渲染器。
 */
export default function valid(value: unknown): value is IPhoto {
  const photo = value as IPhoto;

  return Boolean(photo && [
    "soft",
    "classic",
    "custom"
  ].includes(photo.preset) && photo.slots
    && typeof photo.slots === "object" && !Array.isArray(photo.slots)
    && (photo.preset !== "custom" || photo.slots.idle)
    && Object.entries(photo.slots).every(([
      key,
      slot
    ]) => {
      return [
        "idle",
        "run",
        "feed",
        "play",
        "rest"
      ].includes(key) && slot
        && typeof slot.id === "string" && (/^[a-f0-9]{32}$/u).test(slot.id)
        && typeof slot.circle === "boolean" && Number.isFinite(slot.scale)
        && slot.scale >= 0.5 && slot.scale <= 3
        && Number.isFinite(slot.x) && Math.abs(slot.x) <= 45
        && Number.isFinite(slot.y) && Math.abs(slot.y) <= 45;
    }));
}
