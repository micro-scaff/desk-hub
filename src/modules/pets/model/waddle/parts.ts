import type TPetDefinition from "../../species/TPetDefinition";
import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import type TKind from "../TKind";
import face from "./face";
import limbs from "./limbs";

/**
 * 玩具跟随独立的局部轨迹，水面与冰面停留在地面高度。
 * @param kind 鸟类物种。
 * @param out 此帧的图层。
 * @param p 当前姿态。
 * @returns {void} 无返回值。
 */
function toys(kind: TKind<"waddle">, out: Record<string, IPart>, p: Record<string, number>): void {
  const play = p.ParamPlay;

  if (kind === "duck") {
    const rising = (p.ParamFloat ?? 0) * (1 - (p.ParamReform ?? 0));

    const pop = p.ParamBurst ?? 0;

    out.Pond = {
      point: joint(undefined, 128, 237),
      alpha: play
    };
    out.Bubble = {
      point: joint(undefined, 230 - 6 * rising, 225 - 73 * rising, 0, .53 + .45 * rising),
      alpha: p.ParamBubble ?? 0
    };
    out.Spray = {
      point: joint(undefined, 224, 162, -3 * pop, .41 + .49 * pop),
      alpha: p.ParamSpray ?? 0
    };
  } else if (kind === "chick") {
    const visit = p.ParamVisit ?? 0;

    const low = p.ParamFlight ?? 0;

    const tilt = p.ParamBank ?? 0;

    const arc = joint(undefined, 226 - 48 * visit, 56 + 112 * low - 35 * visit, -23 + 14 * tilt + 22 * visit, .93 - .27 * visit);

    out.Butterfly = {
      columns: 8,
      rows: 4,
      alpha: play,
      point(x, y) {
        const fan = (1 + (p.ParamFlutter ?? 0)) * .5;

        return arc(x * (.48 + .52 * fan), y + Math.abs(x) * (1 - fan) * .48);
      }
    };
  } else {
    const snow = p.ParamSnow ?? 0;

    out.Ice = {
      point: joint(undefined, 128, 237),
      alpha: play
    };
    out.Snowball = {
      point: joint(undefined, 228 - 19 * p.ParamRoll, 216 - 2 * snow, -57 * p.ParamRoll),
      alpha: play
    };
    out.Powder = {
      point: joint(undefined, 228, 223 - 9 * snow, -5 * snow, .76),
      alpha: snow
    };
  }
}

/**
 * 根据物种调整躯干重心和羽尾长度，食物与地面投影保持在固定高度。
 * @param p 本帧关节参数。
 * @param pet 造型及动作模板。
 * @returns 羽片、五官、双足和道具的映射表。
 */
export default function parts(p: Record<string, number>, pet: TPetDefinition<"waddle">): Record<string, IPart> {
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
  toys(pet.motion.play, out, p);

  return out;
}
