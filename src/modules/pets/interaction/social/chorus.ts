/**
 * 从相遇的一对向附近扩展伸懒腰接力，鹦鹉会模仿两段不同动作。
 */
import {
  Music2,
  Sparkles
} from "lucide-react";

import type Performer from "./Performer";

/**
 * 角色依次观察前一位的动作，并在相同节奏上晚半拍加入。
 * @param cast 发起者及按距离排列的旁观者。
 * @param echo 是否为鹦鹉跟学彩蛋。
 * @returns {void} 无返回值。
 */
export default function chorus(cast: Performer[], echo: boolean): void {
  const [
    first,
    second
  ] = cast;

  for (const [
    index,
    pet
  ] of cast.entries()) {
    const neighbor = index ? first : second;

    pet.direction = neighbor.x > pet.x ? 1 : -1;

    if (index) {
      pet.act(index * 580, "idle", "peek");
      pet.emote(echo ? Music2 : Sparkles, echo ? "#a495ea" : "#e8aa4c");
    }

    if (echo) {
      pet.act(620, "idle", "nod", {
        gesture: "reach"
      });
      pet.act(930, "pet", "sway");
      pet.act(790, "idle", "bounce", {
        gesture: "wink"
      });
    } else {
      pet.act(2470, "stretch");
      pet.act(600, "idle", "nod", {
        gesture: "yawn"
      });
    }
  }
}
