/** 双宠轮流闭眼、躲到伙伴身后，在另一侧探出头来交换角色。 */
import {
  CircleHelp,
  EyeOff,
  Sparkles
} from "lucide-react";

import clamp from "../../utils/math/clamp";
import meet from "./meet";
import type Performer from "./Performer";
import travelTime from "./travelTime";

/**
 * 找的一方闭眼趴下，再往对方原先的位置张望；躲的一方藏到身后，等它走开才露面。
 * @param hider 本轮藏起来的宠物。
 * @param seeker 本轮负责寻找的宠物。
 * @param peek 从伙伴身后探出的水平距离，单位像素。
 * @returns {void} 无返回值。
 */
function hide(hider: Performer, seeker: Performer, peek: number): void {
  const hideAt = seeker.x;

  const searchAt = hider.x;

  const distance = Math.abs(searchAt - hideAt);

  const sneak = Math.round(clamp(travelTime(distance / hider.size), 480, 1200));

  const search = Math.round(clamp(travelTime(distance / seeker.size), 630, 1360));

  const look = Math.floor(search * .52);

  const side = hider.direction;

  // 闭眼和寻找期间，前景都留给寻找者；两只只能在这一段短暂遮挡。
  seeker.emote(EyeOff, "#9987df", 650);
  seeker.act(390, "idle", "nod", {
    front: true,
    gesture: "wink"
  });
  hider.act(390, "idle", "peek");
  seeker.act(sneak, "rest", undefined, {
    front: true
  });
  hider.act(sneak, "run", undefined, {
    x: hideAt
  });

  seeker.emote(CircleHelp, "#da9947", 780);
  seeker.act(410, "idle", "peek", {
    front: true
  });
  hider.act(410, "rest", "squash");

  // 先露出半张脸，等伙伴走到另一边才从背后出来，避免一换层就整只出现。
  seeker.act(look, "run", undefined, {
    x: hideAt + (searchAt - hideAt) * .42,
    front: true
  });
  hider.act(look, "idle", "peek", {
    x: hideAt + side * peek
  });
  seeker.act(search - look, "run", undefined, {
    x: searchAt,
    front: true
  });
  hider.act(search - look, "idle", "nod", {
    x: hideAt,
    gesture: "reach"
  });

  hider.direction = -side;
  seeker.direction = side;
  hider.emote(Sparkles, "#e6b043", 530);
  hider.act(580, "pet", "sway", {
    gesture: "wink"
  });
  seeker.act(580, "idle", "shake");
}

/**
 * 一次交换后两只宠物占据彼此的原位，按较大的一只给两侧都留出探头空间。
 * @param a 首先躲藏的宠物。
 * @param b 首先寻找的宠物。
 * @returns {void} 无返回值。
 */
export default function peekaboo(a: Performer, b: Performer): void {
  const unit = (a.size + b.size) / 2;

  const largest = Math.max(a.size, b.size);

  const margin = Math.min(largest * .08, Math.max(0, (window.innerWidth - largest) / 2));

  const room = window.innerWidth - largest - margin * 2;

  const peek = Math.min(Math.min(a.size, b.size) * .27, Math.max(0, room - unit) / 2);

  const spacing = clamp((room - peek * 2) / unit, 0, 1.14);

  if (spacing < .85) {

    // 窄屏容不下换位时，保留各自的落脚位置，轮流装睡和偷看。
    meet(a, b, clamp(window.innerWidth / unit - 1, 0, 1));

    for (const seeker of [
      a,
      b
    ]) {
      const hider = seeker === a ? b : a;

      seeker.emote(EyeOff, "#9987df");
      seeker.act(820, "rest", "nod");
      hider.act(820, "idle", "peek", {
        front: true
      });
      seeker.act(680, "idle", "shake");
      hider.act(680, "pet", "sway", {
        gesture: "wink"
      });
    }

    return;
  }

  meet(a, b, spacing, {
    behindA: margin + peek + (largest - a.size) / 2,
    behindB: margin + peek + (largest - b.size) / 2,
    headroom: Math.min(36, largest * .32)
  });
  hide(a, b, peek);
  hide(b, a, peek);
}
