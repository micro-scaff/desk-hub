/** 检查正式图集的梳洗、翻身和收爪帧，确保毛色与掌心一起换层，眼前不会多出第二只爪子。 */
import assert from "node:assert/strict";
import test from "node:test";

import sample from "@/modules/pets/model/cat/motion/sample";
import profiles from "@/modules/pets/model/cat/stages/profiles";
import createRig from "@/modules/pets/model/rig/createRig";
import preset from "@/modules/pets/species/preset";

import petAtlas from "./helpers/petAtlas.mjs";

for (const [
  stage,
  spec
] of profiles.entries()) {
  const input = {
    kind: "cat",
    stage,
    pose: "idle",
    scene: "garden"
  };

  const {
    atlas
  } = petAtlas("cat", stage);

  test(`阶段 ${stage} 触脸、抓耳时整条腿移到前景，收爪后恢复，不叠画尾巴和脚掌`, () => {
    const rig = createRig("cat", atlas, stage);

    const gray = preset("cat", 2);

    const offsets = new Map(rig.ranges.map(layer => {
      return [
        layer.id,
        layer.offset
      ];
    }));

    /**
     * 读取绘制器实际收到的第一枚三角形索引位置。
     * @param id 待检查的图层名。
     * @returns 本帧中的绘制位置。
     */
    function order(id) {
      assert.ok(offsets.has(id), id);

      const index = rig.indices.indexOf(offsets.get(id));

      assert.ok(index !== -1, id);

      return index;
    }

    const ids = [
      ...offsets.keys()
    ];

    assert.equal(ids.filter(id => {
      return id.endsWith("Tail");
    }).length, 1);
    assert.equal(ids.filter(id => {
      return id.endsWith("Paw");
    }).length, 4);
    assert.ok(!offsets.has("touch") && !offsets.has("toe"));

    for (const action of [
      "wash",
      "scratch",
      "lick"
    ]) {
      const front = action !== "scratch";

      const leg = front ? "FR" : "HR";

      const other = front ? "HR" : "FR";

      for (const t of [
        0,
        1.91,
        3.7
      ]) {
        rig.update(sample(input, action, t, t), gray, true);

        for (const region of [
          "Upper",
          "UpperDye",
          "Ink",
          "Lower",
          "LowerDye",
          "Sock",
          "Paw"
        ]) {
          assert.equal(order(leg + region) > order("face"), t === 1.91, `${action} ${leg} ${region} ${t}`);
          assert.ok(order(other + region) < order("face"));
        }
      }
    }
  });

  test(`阶段 ${stage} 翻身收腿时保持腕部空间，爪子从脸后绕过`, () => {
    const rig = createRig("cat", atlas, stage);

    for (let i = 0; i <= 80; i++) {
      const t = .5 + i * .03;

      rig.update(sample(input, "roll", t, t), undefined, false, state => {
        for (const leg of [
          "FR",
          "FL",
          "HR",
          "HL"
        ]) {
          const arm = state[`${leg}Upper`];

          const [
            base
          ] = arm.joints();

          const foot = state[`${leg}Paw`];

          const joint = leg[0] === "F" ? spec.arm : spec.haunch;

          const point = foot.point(joint.toe, .45);

          assert.ok(Math.hypot(base[0] - point[0], base[1] - point[1]) > 23, `${leg} ${t}`);
          assert.equal(foot.depth, 0);
        }
      });
    }
  });
}
