/** 两只宠物传递礼盒，收礼的一只摇出星形饼干。 */
import clamp from "../../utils/math/clamp";
import type IPoint from "../../types/geometry/IPoint";
import type Performer from "./Performer";
import meet from "./meet";

const beat = 150;

/**
 * 让盒底靠近前爪，按各自的实际落点取坐标，兼容固定在上沿的小个子。
 * @param pet 伸爪的角色。
 * @param size 礼盒边长，单位像素。
 * @returns 礼盒中心位置。
 */
function paw(pet: Performer, size: number): IPoint {
  const x = pet.x + pet.direction * (.42 * pet.size + .14 * size);

  return {
    x: clamp(x, size * .6, window.innerWidth - size * .6),
    y: pet.y + pet.size * .42 - size / 2
  };
}

/**
 * 从递出、接住到左右摇晃只使用一个礼盒，摇晃结束时从盒中弹出星星。
 * @param a 送礼的宠物。
 * @param b 接礼的宠物。
 * @returns {void} 无返回值。
 */
export default function gift(a: Performer, b: Performer): void {
  const size = clamp(Math.min(a.size, b.size) * .4, 26, 64);

  meet(a, b, 1.48, {
    headroom: Math.max(a.size, b.size) * .2
  });
  const from = paw(a, size);

  const box = paw(b, size);

  const via = [
    from,
    from
  ];

  // 伸爪时先亮出礼物，再轻轻托起递给对方。
  for (let i = 1; i < 6; i++) {
    const t = i / 6;

    via.push({
      x: from.x + (box.x - from.x) * t,
      y: from.y + (box.y - from.y) * t - size * t * (1 - t)
    });
  }

  via.push(box, box, box);

  for (let i = 0; i < 5; i++) {
    const shift = i % 2 ? -.15 : .15;

    via.push({
      x: clamp(box.x + b.direction * shift * size, size * .6, window.innerWidth - size * .6),
      y: box.y - (i % 2 ? .04 : .13) * size
    });
  }

  a.stage.prop("gift-box", a.time, (via.length + 1) * beat, from, box, "#f05465", size, via);
  a.act(6 * beat, "idle", undefined, {
    gesture: "reach"
  });
  b.act(6 * beat, "idle", "peek");
  a.act(4 * beat, "idle", "nod");
  b.act(4 * beat, "idle", undefined, {
    gesture: "reach"
  });
  a.act(5 * beat, "idle", "peek");
  b.act(5 * beat, "idle", "shake");

  // 开盒时从最后一次摇晃的位置接力，星星在两只宠物之间停一停，再落回掌心。
  const high = {
    x: clamp((a.x + b.x + a.direction * (a.size - b.size) / 2) / 2, size / 2, window.innerWidth - size / 2),
    y: Math.max(size / 2, box.y - Math.max(size * 1.7, b.size * .52))
  };

  const halfway = {
    x: (box.x + high.x) / 2,
    y: high.y + (box.y - high.y) / 4
  };

  b.stage.prop("star-cookie", b.time, 10 * beat, via[via.length - 1], box, "#ffbd36", .8 * size, [
    halfway,
    high,
    high,
    high,
    high,
    halfway,
    box,
    box,
    box
  ]);
  b.act(4 * beat, "pet", b.y > b.size * .67 ? "bounce" : "squash");
  a.act(4 * beat, "pet", "sway");
  b.act(6 * beat, "idle", undefined, {
    gesture: "reach"
  });
  a.act(6 * beat, "pet", a.y > a.size * .67 ? "bounce" : "nod", {
    gesture: "wink"
  });
  b.act(5 * beat, "pet", "nod", {
    gesture: "wink"
  });
  a.act(5 * beat, "pet", "sway");
}
