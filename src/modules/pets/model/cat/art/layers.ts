/** 由远及近的绘制次序。重复的四肢共用纹理，但具有独立的关节与遮挡。 */
import limb from "./limb";
import type IFrame from "../../../scripts/art/types/IFrame";
import type TBox from "../../../scripts/art/types/TBox";

/**
 * 建立切割后的局部 UV 与关节范围表，手腕、尾尖和足掌分别绑定。
 * @param textures 已排版的贴图。
 * @returns 供运行时使用的网格清单。
 */
export default function layers(textures: ReadonlyMap<string, IFrame>): IFrame[] {
  const list: IFrame[] = [];

  /**
   * 复用原始纹理的完整区域或关节区间。
   * @param id 运行时网格键。
   * @param key 来源纹理。
   * @param region 归一化裁切范围。
   * @param local 是否独立计算该段的局部坐标。
   * @returns {void} 无返回值。
   */
  function add(id: string, key?: string, region?: TBox, local = false): void {
    const texture = textures.get(key ?? id);

    if (!texture) {
      throw new Error(`奶糖图集缺少纹理 ${key ?? id}`);
    }

    const {
      frame, box
    } = texture;

    const [
      x,
      y,
      w,
      h
    ] = frame;

    if (region) {
      const [
        a,
        b,
        c,
        d
      ] = region;

      list.push({
        id,
        box: local ? box : region,
        frame: [
          x + w * a,
          y + h * b,
          w * c,
          h * d
        ]
      });
    } else {
      list.push({
        id,
        box,
        frame
      });
    }

    const dye = `${key ?? id}Dye`;

    if (textures.has(dye) && !(/Sock$|Paw$/u).test(id)) {
      add(`${id}Dye`, dye, region, local);
    }
  }

  add("shade");

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    add(`${id}Shade`, "shade");
  }

  add("rearTail", "tail", [
    0,
    0,
    .8,
    1
  ]);
  add("rearRing", "tailInk", [
    0,
    0,
    .8,
    1
  ]);
  add("rearTip", "tail", [
    .8,
    0,
    .2,
    1
  ]);

  limb(add, "HL");
  limb(add, "FL");

  for (const key of [
    "body",
    "soft",
    "bodyInk",
    "spots",
    "patch",
    "back",
    "belly"
  ]) {
    add(key);
  }

  limb(add, "HR");
  limb(add, "FR");

  for (const key of [
    "ruff",
    "ear0",
    "ear1",
    "face",
    "chin",
    "brow0",
    "brow1"
  ]) {
    add(key);
  }

  for (const i of [
    0,
    1
  ]) {
    add(`blush${i}`, "cheek");

    for (const key of [
      "eye",
      "pupil",
      "glint",
      "lowerLid",
      "upperLid",
      "rim",
      "lid"
    ]) {
      add(`${key}${i}`);
    }

    add(`resting${i}`, "resting");
  }

  for (const key of [
    "mouth",
    "food",
    "tongue",
    "canines",
    "lip",
    "muzzle",
    "nose"
  ]) {
    add(key);
  }

  add("whisker0", "whisker");
  add("whisker1", "whisker");
  add("ball");

  return list;
}
