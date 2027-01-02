/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import face from "./face";
import limbs from "./limbs";

/**
 * 根据物种调整躯干重心和羽尾长度，食物与地面投影保持在固定高度。
 * @param p 本帧关节参数。
 * @param pet 物种定义。
 * @param toy 由当前物种负责的玩具投影方法。
 * @returns 羽片、五官、双足和道具的映射表。
 */
export default function parts(
    p: Record<string, number>,
    pet: TPetDefinition<"duck" | "chick" | "penguin">,
    toy: (out: Record<string, IPart>, p: Record<string, number>) => void
): Record<string, IPart> {
  const out: Record<string, IPart> = {};

  const duck = pet.anatomy === "duck";

  const penguin = pet.anatomy === "penguin";

  const slide = p.ParamSlide ?? 0;

  const grow = p.ParamGrow;

  const run = p.ParamRun;

  const rest = p.ParamRest;

  const jump = p.ParamJump;

  const breath = p.ParamBreath;

  out.Shadow = {
    point: joint(undefined, 128, 237, 0, .82 + .08 * grow + .21 * slide + .11 * rest + .01 * jump),
    alpha: .94 + .019 * jump
  };
  const center = 128 + (duck ? -4 : 0) - 2 * run - 14 * slide + (p.ParamShift ?? 0);

  const y = (penguin ? 168 : 173) + jump + p.ParamBob + (penguin ? 9 : 18) * rest - 5 * run + 32 * slide - 3 * grow;

  const hip = joint(undefined, center, y, p.ParamPitch);

  const body: IPart = {
    columns: 6,
    rows: 6,
    point(x, v) {
      const width = 1 + .015 * breath + .084 * grow + .085 * rest + .22 * slide;

      const height = 1 + .01 * breath + .071 * grow - (penguin ? .09 : .19) * rest - (.29 - .045 * run) * slide;

      return hip(x * width, v * height);
    }
  };

  out.Base_Body = body;

  // 企鹅俯身时露出深色背羽，白色腹部随重心下移，腹底仍保持接地。
  out.Belly_Tummy = {
    ...body,
    point(x, v) {
      return body.point(x * (1 - .13 * slide) + 4 * slide, v + (56 - v) * .52 * slide);
    }
  };
  out.Chest_Bib = {
    ...body,
    alpha: 1 - slide
  };
  out.Torso = body;
  const tail = joint(hip, duck ? -44 : -38, duck ? 6 : -1, 6 * p.ParamTail + 7 * run, duck ? 1 : (penguin ? .54 : .91));

  out.Base_Tail = {
    columns: 7,
    rows: 3,
    point(x, v) {
      return tail(x, v + 9 * p.ParamTailLag * (x / 61) ** 2);
    }
  };
  out.Tail = out.Base_Tail;
  limbs(pet.anatomy, out, p, "R", hip);
  limbs(pet.anatomy, out, p, "L", hip);
  face(pet, out, p);

  out.Treat = {
    point: joint(undefined, 130, 216),
    alpha: p.ParamFeed
  };
  toy(out, p);

  return out;
}
