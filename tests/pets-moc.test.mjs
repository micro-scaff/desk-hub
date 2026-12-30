import assert from "node:assert/strict";
import test from "node:test";

import {
  loadMoc,
  ModelInstance,
  readMoc,
  validateMoc
} from "mochi2d";

import compile from "../scripts/pets/moc.mjs";

const triangle = {
  id: "Cheek",
  uvs: Float32Array.of(0, 0, 1, 0, 0, 1),
  indices: Int32Array.of(0, 1, 2),
  form: () => {
    return {
      positions: Float32Array.of(0, 0, 16, 0, 0, 8)
    };
  }
};

// 从渲染坐标还原原画的像素，允许旋转和多轴插值的浮点误差。
function checkPoints(vertices, ...expected) {
  assert.equal(vertices.length, expected.length);

  for (const [
    i,
    value
  ] of vertices.entries()) {
    const px = 128 + (i % 2 === 0 ? value : -value) * 128;

    assert.ok(Math.abs(px - expected[i]) < 0.0001, `第 ${i} 个坐标 ${px}，预期 ${expected[i]}`);
  }
}

test("旋转骨骼按顺时针角度和本地像素组合，继承缩放与透明度", () => {
  const bytes = compile({
    parameters: {
      Turn: {
        keys: Float32Array.of(-1, 0, 1)
      }
    },
    bones: [
      {
        id: "Head",
        params: [
          "Turn"
        ],
        form: ({
          Turn
        }) => {
          return {
            x: 120,
            y: 96,
            angle: Turn * 90,
            scale: 1 + Turn / 2,
            opacity: 0.5
          };
        }
      },
      {
        id: "Jaw",
        parent: "Head",
        form: () => {
          return {
            x: 16,
            y: 8,
            opacity: 0.25
          };
        }
      }
    ],
    meshes: [
      {
        ...triangle,
        parent: "Jaw"
      }
    ]
  });

  assert.deepEqual(validateMoc(bytes, {
    level: "strict"
  }).diagnostics, []);
  const model = new ModelInstance(loadMoc(bytes));

  assert.equal(model.drawableOpacity[0], 0.125);
  checkPoints(model.drawableVertices[0], 136, 104, 152, 104, 136, 112);
  model.setParameter(model.parameterIndex("Turn"), 1);
  model.evaluate();

  checkPoints(model.drawableVertices[0], 108, 120, 108, 144, 96, 120);
});

test("多轴网格插值保持纹理、图层顺序及无参数图层的绝对坐标", () => {
  const bytes = compile({
    parameters: {
      Open: {
        keys: Float32Array.of(0, 1),
        default: 1
      },
      Look: {
        keys: Float32Array.of(-1, 0, 1)
      }
    },
    meshes: [
      triangle,
      {
        ...triangle,
        id: "Eye",
        params: [
          "Look",
          "Open"
        ],
        form: ({
          Look, Open
        }) => {
          const x = 124 + 16 * Look;

          const y = 100 - 4 * Open;

          return {
            positions: [
              x,
              y,
              x + 10,
              y,
              x,
              y + Open * 12
            ],
            opacity: Open * (0.75 + 0.25 * Look)
          };
        }
      }
    ]
  });

  assert.deepEqual(readMoc(bytes).data.artMeshes.keyformCount, Int32Array.of(1, 6));
  const model = new ModelInstance(loadMoc(bytes));

  assert.deepEqual(model.model.meshes.uvs[1], triangle.uvs);
  assert.deepEqual(model.drawableRenderOrder, Int32Array.of(0, 1));
  checkPoints(model.drawableVertices[1], 124, 96, 134, 96, 124, 108);
  model.setParameter(model.parameterIndex("Look"), -0.5);
  model.setParameter(model.parameterIndex("Open"), 0.25);
  model.evaluate();

  assert.equal(model.drawableOpacity[1], 0.15625);
  checkPoints(model.drawableVertices[0], ...triangle.form().positions);
  checkPoints(model.drawableVertices[1], 116, 99, 126, 99, 116, 102);
});

test("生成器拒绝未定义的绑定、顶点数量不一致和损坏的关键帧", () => {
  function invalid(patch) {
    return () => {
      compile({
        parameters: {},
        meshes: [
          {
            ...triangle,
            ...patch
          }
        ]
      });
    };
  }

  assert.throws(invalid({
    parent: "Unknown"
  }), /父骨骼/u);
  assert.throws(invalid({
    params: [
      "Look"
    ]
  }), /参数/u);
  assert.throws(invalid({
    indices: Int32Array.of(0, 1, 65_538)
  }), /索引/u);
  assert.throws(invalid({
    form: () => {
      return {
        positions: Float32Array.of(0, 0)
      };
    }
  }), /顶点数/u);
  assert.throws(invalid({
    form: () => {
      return {
        positions: Float32Array.of(0, 0, NaN, 0, 0, 1)
      };
    }
  }), /non-finite/u);
});
