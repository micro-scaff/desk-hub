import assert from "node:assert/strict";
import test from "node:test";

import createRenderer from "@/modules/pets/live2d/renderer/createRenderer";

const model = {
  meshes: {
    uvs: [
      Float32Array.of(0, 0, 0.5, 0, 0, 1),
      Float32Array.of(0.5, 0, 1, 0, 1, 1)
    ],
    triangles: [
      Uint16Array.of(0, 1, 2),
      Uint16Array.of(1, 2, 0)
    ]
  }
};

const instance = {
  drawableVertices: [
    Float32Array.of(0.5, 1, 1, 1, 0, 0),
    Float32Array.of(1, 0, 0, 1, 0, 0)
  ],
  drawableVisible: Uint8Array.of(1, 0),
  drawableOpacity: Float32Array.of(0.5, 1)
};

const colors = Float32Array.of(2, 1, 0.5, 0.5, 1, 1, 1, 1);

// 记录显卡调用和资源配对，不依赖测试机的图形驱动。
function fixture(fail = "") {
  const calls = [];

  const live = new Set();

  const gl = new Proxy({}, {
    get: (_target, name) => {
      if ((/^[A-Z]/u).test(name)) {
        return name;
      }

      return (...args) => {
        calls.push([
          name,
          ...args
        ]);

        if (name === fail) {
          throw new Error(fail);
        }

        if (name.startsWith("create")) {
          const handle = {};

          live.add(handle);

          return handle;
        }

        if (name.startsWith("delete") && args[0]) {
          assert.ok(live.delete(args[0]));
        }

        return name === "getError" ? "NO_ERROR" : true;
      };
    }
  });

  return {
    gl,
    live,
    find: name => {
      return calls.filter(call => {
        return call[0] === name;
      });
    }
  };
}

test("单次提交保持图层顺序、预乘透明和镜像，重复绘制沿用同一块顶点内存", () => {
  const {
    gl, find, live
  } = fixture();

  const session = createRenderer(gl, model, {});

  session.draw(instance, colors, true);
  assert.deepEqual(find("bufferData")[1][2], Uint16Array.of(0, 1, 2, 4, 5, 3));
  assert.deepEqual(find("blendFunc")[0].slice(1), [
    "ONE",
    "ONE_MINUS_SRC_ALPHA"
  ]);
  assert.equal(find("drawElements").length, 1);
  const vertices = find("bufferSubData")[0].at(-1);

  assert.deepEqual(vertices.slice(0, 8), Float32Array.of(-0.5, 1, 0, 0, 2, 1, 0.5, 0.25));
  assert.equal(vertices[31], 0);
  session.draw(instance, colors, false);
  assert.equal(find("bufferSubData")[1][3], vertices);
  assert.equal(vertices[0], 0.5);
  session.dispose();
  session.dispose();
  session.draw(instance, colors, false);
  assert.equal(find("drawElements").length, 2);
  assert.equal(live.size, 0);
});

test("着色器编译、资源创建和纹理上传中途报错都释放已有资源", () => {
  for (const fail of [
    "compileShader",
    "createTexture",
    "texImage2D"
  ]) {
    const {
      gl, live
    } = fixture(fail);

    assert.throws(() => {
      createRenderer(gl, model, {});
    }, {
      message: fail
    });
    assert.equal(live.size, 0);
  }
});
