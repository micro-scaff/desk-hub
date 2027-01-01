/**
 * 寻食彩蛋只表演观察和猜测，不触发实际喂食或成长结算。
 */
import {
  Bean,
  CircleAlert,
  CircleHelp,
  Nut,
  Sparkles
} from "lucide-react";

import type Performer from "./Performer";
import meet from "./meet";

/**
 * 仓鼠邀请伙伴研究一颗瓜子，松鼠则将蜷起的刺猬当成栗子。
 * @param a 仓鼠或松鼠。
 * @param b 小伙伴或刺猬。
 * @param chestnut 是否表演松鼠误认栗子的情节。
 * @returns {void} 无返回值。
 */
export default function forage(a: Performer, b: Performer, chestnut: boolean): void {
  meet(a, b, .84);

  if (chestnut) {
    b.act(1910, "rest");
    a.act(520, "idle", "peek");
    a.emote(Nut, "#b87c44", 1100);
    a.act(1390, "idle", "nod", {
      gesture: "reach"
    });
    b.act(670, "idle", "bounce");
    a.emote(CircleAlert, "#e18446");
    a.act(670, "idle", "shake", {
      x: a.x - a.direction * a.size * .48
    });
    b.emote(CircleHelp, "#e4af54");
    b.act(1100, "idle", "peek");
    a.act(1100, "pet", "sway");
  } else {
    const seed = {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2 + .29 * Math.min(a.size, b.size)
    };

    a.stage.prop(Bean, a.time, 2650, seed, seed, "#b77b42", 17);
    a.act(940, "idle", "nod", {
      gesture: "reach"
    });
    b.act(940, "idle", "peek");
    b.emote(CircleHelp, "#d99831");
    b.act(1000, "idle", "nod", {
      gesture: "reach"
    });
    a.act(1000, "idle", "peek");
    a.emote(Sparkles, "#d99831");
    a.act(950, "pet", "bounce");
    b.act(950, "pet", "sway");
  }
}
