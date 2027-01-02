/**
 * 同伴靠近、讨摸、蹭饭、陪睡和装摔的表演。照顾来源的时钟由原控制器独占。
 */
import {
  Angry,
  CircleHelp,
  Heart,
  MoonStar,
  Sparkles,
  Utensils
} from "lucide-react";

import type Performer from "./Performer";
import meet from "./meet";

/**
 * 编排两只宠物相遇后的近身反应。
 * @param a 发起者或正在被照顾的宠物。
 * @param b 被吸引过来的宠物。
 * @param story 本次互动。
 * @returns {void} 无返回值。
 */
export default function encounter(a: Performer, b: Performer, story: "share" | "jealous" | "nap" | "greet" | "flop"): void {
  meet(a, b, story === "nap" ? .68 : (story === "share" ? .96 : .79));

  switch (story) {
    case "share": {
      b.act(540, "idle", "peek", {
        tilt: 7 * b.direction
      });
      b.emote(Utensils, "#df9441");
      b.act(1040, "idle", "nod", {
        gesture: "reach"
      });
      b.act(970, "pet", "sway");

      break;
    }
    case "jealous": {
      b.emote(Angry, "#f48456", 640);
      b.act(690, "idle", "shake");
      b.act(670, "idle", "bounce", {
        gesture: "reach"
      });
      b.emote(Heart, "#fa6388");
      b.act(950, "pet", "sway");

      break;
    }
    case "nap": {
      a.act(4600, "rest");
      b.act(1100, "idle", "nod", {
        gesture: "yawn"
      });
      b.emote(MoonStar, "#a396ec", 1700);
      b.act(3500, "rest");

      break;
    }
    case "flop": {
      a.act(480, "idle", "nod", {
        gesture: "reach"
      });
      b.act(480, "idle", "squash");
      b.act(880, "rest", "flip");
      b.act(900, "rest", undefined, {
        tilt: 32 * a.direction
      });
      a.emote(CircleHelp, "#e8a23b", 1300);
      a.act(1780, "idle", "peek");
      b.act(720, "pet", "bounce", {
        gesture: "wink"
      });
      a.act(720, "idle", "shake");

      break;
    }
    default: {
      a.emote(Heart, "#fa6388", 780);
      a.act(650, "idle", "nod", {
        gesture: "reach"
      });
      b.act(480, "idle", "peek");
      b.emote(Sparkles, "#f4b64e");
      b.act(650, "idle", "nod", {
        gesture: "reach"
      });
      a.act(480, "idle", "peek");
      a.act(980, "pet", "sway", {
        gesture: "wink"
      });
      b.act(980, "pet", "sway");

      break;
    }
  }
}
