/** 用三个成长阶段实际装配的网格验证眼睑遮挡、视线、唇峰与下颌的同步。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import parts from "@/modules/pets/model/cat/parts";
import catalog from "@/modules/pets/species/catalog";

import petAtlas from "./helpers/petAtlas.mjs";

/**
 * 检查已打包的眼部图层，避免缩放后出现矩形硬边或整层消失。
 * @param plane 图集的透明度通道。
 * @param size 图集单行像素数。
 * @param layer 眼部的独立裁切区域。
 * @returns {void} 无返回值。
 */
function checkEdges(plane, size, layer) {
  const [
    x,
    y,
    w,
    h
  ] = layer.frame;

  let peak = 0;

  for (let row = 0; row < h; row++) {
    const start = (row + y) * size + x;

    const pixels = plane.subarray(start, start + w);

    assert.ok(pixels[0] < 8 && pixels[w - 1] < 8, `${layer.id} 两侧有明显硬边`);
    peak = Math.max(peak, ...pixels);
  }

  assert.ok(peak > 150, layer.id);
}

/**
 * 计算两个画布坐标之间的距离。
 * @param a 首个点。
 * @param b 第二个点。
 * @returns 逻辑画布中的长度。
 */
function gap(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/**
 * 取上眼皮下缘到下眼皮上缘的中央距离。
 * @param pose 当帧姿态。
 * @param i 眼睛编号。
 * @returns 两条眼缘之间的距离。
 */
function aperture(pose, i) {
  return gap(pose[`upperLid${i}`].point(.5, 1), pose[`lowerLid${i}`].point(.5, 0));
}

for(const [
  stage,
  label
] of catalog.cat.atlasStages.entries()) {
  const {
    atlas, texture
  } = petAtlas("cat", stage);

  const order = atlas.layers.map(layer => {
    return layer.id;
  });

  const rest = parts({}, stage);

  const half = parts({
    eyeL: .5,
    eyeR: .5
  }, stage);

  const shut = parts({
    eyeL: 0,
    eyeR: 0
  }, stage);

  const glance = parts({
    gazeX: 1,
    gazeY: .3
  }, stage);

  test(`${label} 眨眼改变遮挡范围，瞳孔和高光保持完整，视线移动不拉扯眼皮`, () => {
    for(const id of [
      0,
      1
    ]) {
      const eye = `eye${id}`;

      const lid = `upperLid${id}`;

      const pupil = `pupil${id}`;

      const glint = `glint${id}`;

      assert.ok(order.indexOf(eye) < order.indexOf(pupil));
      assert.ok(order.indexOf(glint) < order.indexOf(lid));
      assert.ok(order.indexOf(lid) < order.indexOf(`lid${id}`));
      assert.ok(aperture(rest, id) > aperture(half, id) * 1.9);
      assert.ok(aperture(shut, id) < .5);
      assert.equal(aperture(rest, id), aperture(glance, id));

      for(const key of [
        eye,
        pupil,
        glint
      ]) {
        assert.equal(shut[key].alpha, 0);
        assert.equal(half[key].alpha, 1);
        assert.deepEqual(rest[key].point(.5, 1), half[key].point(.5, 1));
        assert.deepEqual(rest[key].point(.5, 0), shut[key].point(.5, 0));
      }

      assert.ok(gap(rest[pupil].point(.5, .5), glance[pupil].point(.5, .5)) > .8);
    }
  });

  test(`${label} 左右眼使用各自的虹膜和睑缘，闭眼毛发在四角透明，眼睑先覆盖瞳孔再渐隐`, async () => {
    const layers = new Map(atlas.layers.map(layer => {
      return [
        layer.id,
        layer
      ];
    }));

    const plane = await sharp(texture).extractChannel(3).raw().toBuffer();

    const closing = parts({
      eyeL: .09,
      eyeR: .09
    }, stage);

    for (const side of [
      0,
      1
    ]) {
      assert.equal(closing[`eye${side}`].alpha, 0);
      assert.equal(closing[`upperLid${side}`].alpha, 1);
      assert.equal(rest[`resting${side}`].alpha, 0);
      assert.equal(shut[`resting${side}`].alpha, 1);
    }

    for (const key of [
      "eye",
      "pupil",
      "glint",
      "upperLid",
      "lowerLid",
      "lid",
      "rim",
      "resting"
    ]) {
      const left = layers.get(`${key}0`);

      const right = layers.get(`${key}1`);

      if (key !== "resting") {
        assert.notDeepEqual(left.frame, right.frame);
      }

      checkEdges(plane, atlas.size, left);
      checkEdges(plane, atlas.size, right);
    }
  });

  test(`${label} 鼻尖稳定，嘴唇贴合口腔，下颌随开口幅度移动，犬齿仅在大哈欠时露出`, () => {
    const call = parts({
      meow: 1,
      mouth: .78,
      tongue: .35
    }, stage);

    const yawn = parts({
      yawn: 1,
      mouth: 1,
      tongue: .62
    }, stage);

    const chin = rest.chin.point(5, 11);

    assert.ok(order.indexOf("mouth") < order.indexOf("tongue"));
    assert.ok(order.indexOf("lip") < order.indexOf("nose"));
    assert.equal(rest.mouth.alpha, 0);
    assert.equal(rest.tongue.alpha, 0);
    assert.equal(call.canines.alpha, 0);
    assert.equal(yawn.canines.alpha, 1);
    assert.ok(gap(chin, yawn.chin.point(5, 11)) > gap(chin, call.chin.point(5, 11)));

    for(const pose of [
      call,
      yawn
    ]) {
      assert.deepEqual(pose.nose.point(5, 4), rest.nose.point(5, 4));
      assert.deepEqual(pose.lip.point(.5, .5), pose.mouth.point(.5, 0));
      assert.ok(gap(pose.mouth.point(.5, 1), pose.tongue.point(.5, 1)) < 4);
    }
  });
}
