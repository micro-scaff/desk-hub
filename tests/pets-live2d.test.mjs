import sharp from "sharp";

import assert from "node:assert/strict";
import {
  readdirSync,
  readFileSync
} from "node:fs";
import test from "node:test";

import poses from "@/modules/pets/animation/previewPoses";
import actor from "@/modules/pets/live2d/motion/actor";
import readBundle from "@/modules/pets/live2d/runtime/readBundle";
import palette from "@/modules/pets/live2d/appearance/palette";
import schema from "@/shared/avatar/config";
import {
  validateMoc
} from "mochi2d";

function filesFor(dir) {
  return Object.fromEntries(readdirSync(dir).
      filter(name => {
        return name.endsWith(".json");
      }).
      map(name => {
        return [
          name,
          JSON.parse(readFileSync(dir + name, "utf8"))
        ];
      }));
}

for (const kind of [
  "cat",
  "dog"
]) {
  const dir = `src/modules/pets/assets/live2d/${ kind }/`;

  const files = filesFor(dir);

  const bytes = readFileSync(`${dir + kind}.moc3`);

  const bundle = readBundle(kind, files, bytes);

  const {
    model
  } = bundle;

  const input = {
    kind,
    scene: "desktop",
    stage: 0,
    pose: "idle",
    parameters: schema.defaults(kind)
  };

  const index = id => {
    return model.parameters.ids.indexOf(`Param${id}`);
  };

  const mesh = id => {
    return model.meshes.ids.indexOf(id);
  };

  test(`${kind} 的离线模型可独立解析，引用的贴图、动作、表情、物理都存在`, async () => {
    assert.deepEqual(validateMoc(bytes, {
      level: "strict"
    }).diagnostics, []);
    assert.deepEqual(Object.keys(bundle.motions), poses);
    assert.ok(bundle.physics.settings.length > 0 && bundle.happy.parameters.length > 0);
    assert.ok(model.meshes.ids.length >= 50);
    const {
      width, height, hasAlpha
    } = await sharp(`${dir}texture.png`).metadata();

    assert.ok(hasAlpha && width === 2048 && height === 2048);
    assert.throws(() => {
      return readBundle(kind, files, bytes.subarray(0, 80));
    });
    assert.throws(() => {
      return readBundle(kind, {
        ...files,
        "idle.motion3.json": null
      }, bytes);
    });
    assert.throws(() => {
      return readBundle(kind, {
        ...files,
        [`${kind}.model3.json`]: {
          Version: 3,
          FileReferences: {
            Moc: "https://example.invalid/external.moc3"
          }
        }
      }, bytes);
    });
  });

  test(`${kind} 的七种动作在循环接缝处保持各关节、表情和道具位置连续`, () => {
    for (const pose of poses) {
      const motion = files[`${pose}.motion3.json`];

      assert.equal(motion.Meta.Loop, true);

      for (const {
        Id, Segments
      } of motion.Curves) {
        assert.equal(Segments.at(-2), motion.Meta.Duration);
        assert.equal(Segments[1], Segments.at(-1), `${pose} ${Id}`);
      }
    }
  });

  test(`${kind} 的七种动作均驱动网格，连续运动与减少动态的静态姿态彼此独立`, () => {
    for (const pose of poses) {
      const moving = actor(bundle);

      const still = actor(bundle);

      const props = {
        ...input,
        pose
      };

      const frozen = {
        ...props,
        reduced: true
      };

      moving.advance(props, 0);
      still.advance(frozen, 0);
      const snapshot = new Float32Array(still.instance.parameterValues);

      const first = moving.instance.drawableVertices.map(values => {
        return new Float32Array(values);
      });

      for (let i = 0; i < 15; i++) {
        moving.advance(props, 0.033);
      }

      still.advance(frozen, 0.5);
      assert.deepEqual(still.instance.parameterValues, snapshot);
      assert.notDeepEqual(moving.instance.drawableVertices, first, pose);
      assert.ok(
          moving.instance.drawableVertices.every(points => {
            return points.every(value => {
              return Number.isFinite(value);
            });
          }),
          pose
      );
      assert.ok(moving.instance.drawableOpacity.some(alpha => {
        return alpha > 0;
      }));
    }
  });

  test(`${kind} 的毛色、局部开关、斑纹和三个成长阶段跟随同一份草稿`, () => {
    const {
      parameters
    } = input;

    const {
      colors
    } = palette(kind, parameters, model.meshes.ids);

    assert.ok(colors.every(x => {
      return x === 1;
    }));

    for (const key of [
      "base",
      "eyes",
      "nose",
      "ink",
      "chest",
      "belly",
      "paws",
      "tip"
    ]) {
      const updated = palette(kind, {
        ...parameters,
        [key]: "#0f1234"
      }, model.meshes.ids);

      assert.notDeepEqual(updated.colors, colors, key);

      for (const [
        i,
        id
      ] of model.meshes.ids.entries()) {
        assert.equal(updated.colors[i * 4] !== 1, id.toLowerCase().startsWith(`${key }_`), id);
      }
    }

    const coat = {
      ...parameters,
      seed: 741,
      pattern: "spots",
      intensity: 32,
      fluffy: false,
      paws: ""
    };

    const first = actor(bundle);

    const sizes = new Set();

    for (const stage of [
      0,
      1,
      2
    ]) {
      first.advance({
        ...input,
        parameters: coat,
        stage
      }, 0);
      sizes.add(first.instance.parameterValues[index("HeadScale")]);
      assert.equal(first.instance.parameterValues[index("Fluff")], 0);
      assert.equal(first.instance.drawableOpacity[mesh("Ink_ForeheadStripes")], 0);
      assert.ok(Math.abs(first.instance.drawableOpacity[mesh("Ink_ForeheadSpots")] - 0.32) < 1e-5);
    }

    assert.equal(sizes.size, 3);
    const mark = mesh("Ink_ForeheadSpots");

    const vertices = new Float32Array(first.instance.drawableVertices[mark]);

    first.advance({
      ...input,
      stage: 2,
      parameters: {
        ...coat,
        seed: 1
      }
    }, 0);
    assert.notDeepEqual(first.instance.drawableVertices[mark], vertices);
    first.advance({
      ...input,
      stage: 2,
      parameters: structuredClone(coat)
    }, 0);
    assert.deepEqual(first.instance.drawableVertices[mark], vertices);
  });

  test(`${kind} 的桌面支撑脚跟随路线时钟，低帧率和暂停不会积累误差`, () => {
    for (const period of [
      320,
      960
    ]) {
      const pet = actor(bundle);

      let turns = 0;

      const gait = {
        period,
        phase: () => {
          return turns * 2 * Math.PI;
        }
      };

      const run = {
        ...input,
        pose: "run",
        gait
      };

      const feet = [
        "FL",
        "FR",
        "HL",
        "HR"
      ];

      const ground = new Map();

      let checks = 0;

      for (let i = 0; i < 60; i++) {
        turns = i / 40;
        pet.advance(run, 0.08);

        for (const foot of feet) {
          if (pet.instance.parameterValues[index(`Lift${foot}`)] > 0.001) {
            ground.delete(foot);
          } else {
            const travel = 256 * 0.6 * turns;

            const planted = pet.instance.drawableVertices[mesh(`Paws_Foot${foot}`)][0] * 128 + travel;

            const anchor = ground.get(foot) ?? planted;

            assert.ok(Math.abs(anchor - planted) < 0.01);
            checks += Number(ground.has(foot));
            ground.set(foot, anchor);
          }
        }
      }

      assert.ok(checks > 90);
    }
  });
}
