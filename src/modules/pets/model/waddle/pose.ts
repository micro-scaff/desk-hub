import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import type TPetDefinition from "../../species/TPetDefinition";
import stride from "./stride";
import play from "./play";
import feed from "./feed";

/**
 * 用各鸟种不同的颈部、羽冠和翼展节奏衔接七种动作。
 * @param input 物种及动作状态。
 * @param time 当前动作的有效秒数。
 * @param pet 当前骨架的造型和动作配置。
 * @returns 头部和躯干动作参数。
 */
export default function pose(input: IAvatarProps, time: number, pet: TPetDefinition<"waddle">): Record<string, number> {
  const duck = pet.anatomy === "duck";

  const chick = pet.anatomy === "chick";

  const beat = time * 2 * Math.PI;

  const m = poseFrame(input.pose, time);

  const breath = Math.sin(beat / (duck ? 2.73 : (chick ? 2.08 : 3.16)));

  const ambient = {
    ParamEyeLOpen: m.open,
    ParamEyeROpen: m.open,
    ParamBreath: breath,
    ParamHeadY: -2 * breath,
    ParamWing: 2 + 2 * breath,
    ParamTail: .55 * Math.sin(beat / 2.35),
    ParamPlume: .37 * Math.sin(beat / 2.55)
  };

  switch (input.pose) {
    case "run": {
      return {
        ...ambient,
        ...stride(input, time, pet.motion)
      };
    }
    case "pet": {
      const rub = m.nuzzle;

      // 雏鸡抖冠，小鸭轻摇扁喙，企鹅抱拢两只鳍肢。
      const ruffle = chick ? Math.sin(beat * 4) : 0;

      return {
        ...ambient,
        ParamAngleX: .48 * m.nuzzle,
        ParamAngleY: -.39,
        ParamHeadX: 9 * m.nuzzle,
        ParamHeadY: 10 + 4 * rub + 3 * ruffle,
        ParamAngleZ: (duck ? 14 : 9) * rub,
        ParamMouthOpenY: .45 + .26 * rub + .18 * ruffle,
        ParamWing: duck || chick ? 12 + 5 * rub + 8 * ruffle : -29 - 7 * rub,
        ParamFan: 7 * rub,
        ParamPlume: .76 * rub + .76 * ruffle,
        ParamSmile: 1
      };
    }
    case "feed": {
      return {
        ...ambient,
        ...feed(pet.motion.feed, time, input.stage)
      };
    }
    case "play": {
      return {
        ...ambient,
        ...play(pet.motion.play, time)
      };
    }
    case "stretch": {
      const spread = Math.sin(beat / 6) ** 2;

      // 小鸭两翼交替向外伸展，雏鸡先撑起再抖动，企鹅同时展鳍。
      const alternate = duck ? Math.sin(beat / 3) : 0;

      const flutter = chick ? 13 * Math.sin(3 * beat) : 0;

      return {
        ...ambient,
        ParamStretch: 1,
        ParamHeadY: 4 - 6 * spread,
        ParamAngleY: -.67 * spread,
        ParamAngleZ: 7 * spread - 9 * alternate,
        ParamMouthOpenY: .89 * spread,
        ParamWing: 13 + (chick ? 92 + flutter : 68) * spread,
        ParamFan: 5 * spread + 35 * alternate,
        ParamTail: .92 * spread
      };
    }
    case "rest": {
      const slow = Math.sin(beat / (chick ? 3.7 : 4.51));

      const lean = duck ? -1 : (chick ? 1 : 0);

      return {
        ...ambient,
        ParamRest: 1,
        ParamBreath: .77 * slow,
        ParamTail: .08 * slow,
        ParamAngleZ: 16 * lean + 1.8 * slow,
        ParamAngleX: .53 * lean,
        ParamAngleY: .63,
        ParamHeadX: 9 * lean,
        ParamHeadY: (duck ? 51 : (chick ? 38 : 19)) + 1.9 * slow,
        ParamHeadScale: .94,
        ParamPlume: -.83,
        ParamWing: duck || chick ? -14 : -26
      };
    }
    default: {
      const look = poseFrame("idle", Math.max(0, time - .17)).gaze;

      const trill = Math.max(0, 1 - ((time % 8 - 4.65) / .66) ** 2);

      return {
        ...ambient,
        ParamEyeBallX: m.gaze,
        ParamAngleX: look * .62,
        ParamAngleZ: look * (duck ? 9 : (chick ? 12 : 7)) + 1.45 * breath,
        ParamHeadX: 6 * look,
        ParamHeadY: ambient.ParamHeadY + 4 * Math.abs(look) - 2 * trill,
        ParamMouthOpenY: trill * (.55 + .43 * Math.sin(beat * 2.8)),
        ParamWing: ambient.ParamWing + (duck ? 23 : 8) * trill * (1 + Math.cos(beat * 3.2)),
        ParamFan: duck || chick ? 0 : 15 * Math.abs(look)
      };
    }
  }
}
