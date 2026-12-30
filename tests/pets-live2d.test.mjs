import sharp from "sharp";

import assert from "node:assert/strict";
import {
  readdirSync,
  readFileSync
} from "node:fs";
import test from "node:test";

import poses from "@/modules/pets/animation/previewPoses";
import readBundle from "@/modules/pets/live2d/runtime/readBundle";
import palette from "@/modules/pets/live2d/appearance/palette";
import schema from "@/shared/avatar/config";
import "./helpers/cubism.mjs";

const {
  default: actor
} = await import("@/modules/pets/live2d/motion/actor");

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

  const input = {
    kind,
    scene: "desktop",
    stage: 0,
    pose: "idle",
    parameters: schema.defaults(kind)
  };

  function create(t) {
    const pet = actor(bundle);

    const wrapper = pet.instance.getModel();

    t.after(() => {
      pet.dispose();
      assert.equal(wrapper.getModel(), null);
    });
    const model = wrapper.getModel();

    return {
      advance: pet.advance,
      model,
      index: id => {
        return model.parameters.ids.indexOf(`Param${id}`);
      },
      mesh: id => {
        return model.drawables.ids.indexOf(id);
      }
    };
  }

  test(`${kind} 的离线模型可独立解析，引用的贴图、动作、表情、物理都存在`, async t => {
    const {
      model
    } = create(t);

    const refs = files[`${kind}.model3.json`].FileReferences;

    assert.ok(model instanceof globalThis.Live2DCubismCore.Model);
    assert.deepEqual(Object.keys(refs.Motions), poses);
    assert.ok(files[refs.Physics].PhysicsSettings.length > 0 && files[refs.Expressions[0].File].Parameters.length > 0);
    assert.ok(model.drawables.ids.length >= 50);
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

    // Cubism 可以为未知参数创建临时 ID，宠物资源需更严格地校验真实模型绑定。
    const invalid = structuredClone(files["idle.motion3.json"]);

    invalid.Curves[0].Id = "ParamMissing";
    assert.throws(() => {
      return actor(readBundle(kind, {
        ...files,
        "idle.motion3.json": invalid
      }, bytes));
    });

    const broken = structuredClone(files["idle.motion3.json"]);

    broken.Curves[0].Segments[2] = 99;
    assert.throws(() => {
      return actor(readBundle(kind, {
        ...files,
        "idle.motion3.json": broken
      }, bytes));
    }, /idle 加载失败/u);
  });

  test(`${kind} 的玩耍动作跨周期继续播放，回到待机后清除道具并保留物理和抚摸表情`, t => {
    const {
      advance, model, index
    } = create(t);

    const value = id => {
      return model.parameters.values[index(id)];
    };

    const play = {
      ...input,
      pose: "play"
    };

    const step = files["play.motion3.json"].Meta.Duration / 30;

    advance(play, 0);
    advance(play, step);
    const ballX = value("BallX");

    for (let i = 0; i < 30; i++) {
      advance(play, step);
    }

    assert.equal(value("Play"), 1);
    assert.ok(Math.abs(value("BallX") - ballX) < 1e-5);
    advance(play, step);
    assert.notEqual(value("BallX"), ballX);

    for (let i = 0; i < 45; i++) {
      advance(input, 1 / 30);
    }

    assert.equal(value("Play"), 0);
    assert.equal(value("BallX"), 0);
    assert.ok(Math.abs(value("Spring")) > 0 && Math.abs(value("TailLag")) > 0);
    advance({
      ...input,
      petting: true,
      reduced: true
    }, 0);
    assert.equal(value("Blush"), 1);
    assert.equal(value("Smile"), 1);
    assert.equal(value("EyeLOpen"), 0);
    advance({
      ...input,
      reduced: true
    }, 0);
    assert.equal(value("Blush"), 0);
    assert.equal(value("Smile"), 0);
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

  test(`${kind} 的七种动作均驱动网格，连续运动与减少动态的静态姿态彼此独立`, t => {
    for (const pose of poses) {
      const moving = create(t);

      const still = create(t);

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
      const snapshot = new Float32Array(still.model.parameters.values);

      const first = moving.model.drawables.vertexPositions.map(values => {
        return new Float32Array(values);
      });

      for (let i = 0; i < 15; i++) {
        moving.advance(props, 0.033);
      }

      still.advance(frozen, 0.5);
      assert.deepEqual(still.model.parameters.values, snapshot);
      assert.notDeepEqual(moving.model.drawables.vertexPositions, first, pose);
      assert.ok(
          moving.model.drawables.vertexPositions.every(points => {
            return points.every(value => {
              return Number.isFinite(value);
            });
          }),
          pose
      );
      assert.ok(moving.model.drawables.opacities.some(alpha => {
        return alpha > 0;
      }));
    }
  });

  test(`${kind} 的毛色、局部开关、斑纹和三个成长阶段跟随同一份草稿`, t => {
    const first = create(t);

    const {
      model, index, mesh
    } = first;

    const {
      parameters
    } = input;

    const {
      colors
    } = palette(kind, parameters, model.drawables.ids);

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
      }, model.drawables.ids);

      assert.notDeepEqual(updated.colors, colors, key);

      for (const [
        i,
        id
      ] of model.drawables.ids.entries()) {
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
      sizes.add(first.model.parameters.values[index("HeadScale")]);
      assert.equal(first.model.parameters.values[index("Fluff")], 0);
      assert.equal(first.model.drawables.opacities[mesh("Ink_ForeheadStripes")], 0);
      assert.ok(Math.abs(first.model.drawables.opacities[mesh("Ink_ForeheadSpots")] - 0.32) < 1e-5);
    }

    assert.equal(sizes.size, 3);
    const mark = mesh("Ink_ForeheadSpots");

    const vertices = new Float32Array(first.model.drawables.vertexPositions[mark]);

    first.advance({
      ...input,
      stage: 2,
      parameters: {
        ...coat,
        seed: 1
      }
    }, 0);
    assert.notDeepEqual(first.model.drawables.vertexPositions[mark], vertices);
    first.advance({
      ...input,
      stage: 2,
      parameters: structuredClone(coat)
    }, 0);
    assert.deepEqual(first.model.drawables.vertexPositions[mark], vertices);
  });

  if (kind === "cat") {
    test("猫咪侧身慢走、提速和小跑时，同侧前后爪始终留有一个脚掌的间距", t => {
      for (const period of [
        320,
        520,
        600,
        680,
        810,
        960,
        undefined
      ]) {
        const pet = create(t);

        let turns = 0;

        const run = {
          ...input,
          pose: "run",
          gait: period ? {
            period,
            phase: () => {
              return turns * Math.PI * 2;
            }
          } : undefined
        };

        const footX = id => {
          const vertices = pet.model.drawables.vertexPositions[pet.mesh(`Paws_Foot${id}`)];

          // 用脚掌网格中心测量，避免脚尖抬起时角点随之偏移。
          return (vertices[0] + vertices[2] + vertices[4] + vertices[6]) * 32;
        };

        for (let i = 0; i < 160; i++) {
          turns = i / 160;
          pet.advance(run, files["run.motion3.json"].Meta.Duration / 160);
          assert.ok(footX("FL") - footX("HL") >= 30, `近侧 ${period}ms ${turns}`);
          assert.ok(footX("FR") - footX("HR") >= 30, `远侧 ${period}ms ${turns}`);
        }
      }
    });

    test("猫咪途中悬停保留原步相，继续和结束路线时不会突然回到坐姿", t => {
      const pet = create(t);

      const run = {
        ...input,
        pose: "run",
        gait: {
          period: 960,
          phase: () => {
            return 1.5 * Math.PI;
          }
        }
      };

      pet.advance(run, 0);
      const moving = new Float32Array(pet.model.parameters.values);

      pet.advance({
        ...run,
        pose: "idle",
        paused: true
      }, 0);
      assert.deepEqual(pet.model.parameters.values, moving);
      pet.advance(run, 0);
      assert.equal(pet.model.parameters.values[pet.index("StepHR")], moving[pet.index("StepHR")]);
      pet.advance(input, 0.08);
      const turning = pet.model.parameters.values[pet.index("Run")];

      assert.ok(turning > 0 && turning < 1);
      assert.ok(pet.model.parameters.values[pet.index("LiftHR")] > moving[pet.index("LiftHR")]);
      pet.advance(input, 0.2);
      assert.equal(pet.model.parameters.values[pet.index("Run")], 0);
    });
  }

  test(`${kind} 的桌面支撑脚跟随路线时钟，低帧率和暂停不会积累误差`, t => {
    for (const period of [
      320,
      960
    ]) {
      const pet = create(t);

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
          if (pet.model.parameters.values[pet.index(`Lift${foot}`)] > 0.001) {
            ground.delete(foot);
          } else {
            const travel = 256 * 0.6 * turns;

            const planted = pet.model.drawables.vertexPositions[pet.mesh(`Paws_Foot${foot}`)][0] * 128 + travel;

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
