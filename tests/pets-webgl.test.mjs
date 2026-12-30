import assert from "node:assert/strict";
import {
  readFileSync
} from "node:fs";
import test from "node:test";

import "./helpers/cubism.mjs";

const {
  default: createRenderer
} = await import("@/modules/pets/live2d/renderer/createRenderer");

const {
  CubismUserModel
} = await import("@framework/model/cubismusermodel");

const core = {
  drawables: {
    vertexUvs: [
      Float32Array.of(0, 1, 0.5, 1, 0, 0),
      Float32Array.of(0.5, 1, 1, 1, 1, 0)
    ],
    indices: [
      Uint16Array.of(0, 1, 2),
      Uint16Array.of(1, 2, 0)
    ],
    vertexPositions: [
      Float32Array.of(0.5, 1, 1, 1, 0, 0),
      Float32Array.of(1, 0, 0, 1, 0, 0)
    ]
  }
};

const instance = {
  getModel() {
    return {
      getModel: () => {
        return core;
      },
      getDrawableCount: () => {
        return 2;
      },
      getDrawableVertexPositions: i => {
        return core.drawables.vertexPositions[i];
      },
      getDrawableDynamicFlagIsVisible: i => {
        return i === 0;
      },
      getDrawableOpacity: () => {
        return 0.5;
      }
    };
  }
};

const colors = Float32Array.of(2, 1, 0.5, 0.5, 1, 1, 1, 1);

// 记录显卡调用和资源配对，不依赖测试机的图形驱动。
function fixture(fail = "", webgl2 = false) {
  const calls = [];

  const live = new Set();

  const gl = new Proxy(webgl2 ? {
    TEXTURE_MAX_LEVEL: "TEXTURE_MAX_LEVEL",
    drawingBufferWidth: 256,
    drawingBufferHeight: 256
  } : {}, {
    get: (target, name) => {
      if (Object.hasOwn(target, name)) {
        return target[name];
      }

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

        if (name === "isContextLost" || name === "getExtension") {
          return false;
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

test("WebGL 1 单次提交保持图层顺序、纹理方向、预乘透明和镜像，重复绘制沿用同一块顶点内存", () => {
  const {
    gl, find, live
  } = fixture();

  const session = createRenderer(gl, instance, {});

  assert.ok(session.draw(colors, true));
  assert.deepEqual(find("bufferData")[1][2], Uint16Array.of(0, 1, 2, 4, 5, 3));
  assert.deepEqual(find("blendFunc")[0].slice(1), [
    "ONE",
    "ONE_MINUS_SRC_ALPHA"
  ]);
  assert.equal(find("drawElements").length, 1);
  const vertices = find("bufferSubData")[0].at(-1);

  assert.deepEqual(vertices.slice(0, 8), Float32Array.of(-0.5, 1, 0, 0, 2, 1, 0.5, 0.25));
  assert.equal(vertices[31], 0);
  session.draw(colors, false);
  assert.equal(find("bufferSubData")[1][3], vertices);
  assert.equal(vertices[0], 0.5);
  session.dispose();
  session.dispose();
  assert.equal(session.draw(colors, false), false);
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
      createRenderer(gl, instance, {});
    }, {
      message: fail
    });
    assert.equal(live.size, 0);
  }
});

test("WebGL 2 用官方模型绘制，等待着色器、同步换色与镜像，并支持加载期间销毁后重建", async t => {
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      baseURI: new URL("../vendor/", import.meta.url).href
    }
  });
  t.after(() => {
    delete globalThis.document;
  });
  t.mock.method(globalThis, "fetch", async url => {
    return new Response(readFileSync(new URL(url)));
  });
  const {
    gl, find, live
  } = fixture("", true);

  const pet = new CubismUserModel();

  t.after(() => {
    return pet.release();
  });
  const bytes = new Uint8Array(readFileSync("src/modules/pets/assets/live2d/cat/cat.moc3"));

  pet.loadModel(bytes.buffer, true);
  const model = pet.getModel();

  model.update();
  const tint = new Float32Array(model.getDrawableCount() * 4).fill(1);

  tint[0] = 0.5;
  const first = createRenderer(gl, pet, {});

  assert.equal(first.draw(tint, false), false);
  first.dispose();
  assert.equal(live.size, 0);
  const session = createRenderer(gl, pet, {});

  assert.equal(session.draw(tint, false), false);
  assert.equal(find("drawElements").length, 0);
  await t.waitFor(() => {
    assert.ok(session.draw(tint, true));
  });
  assert.ok(find("drawElements").length > 1);
  assert.equal(model.getOverrideMultiplyAndScreenColor().getDrawableMultiplyColor(0).r, 0.5);
  assert.equal(pet.getRenderer().getMvpMatrix().getScaleX(), -1);
  gl.drawingBufferWidth = 512;
  assert.ok(session.draw(new Float32Array(tint.length).fill(1), false));
  assert.equal(model.getOverrideMultiplyAndScreenColor().getDrawableMultiplyColor(0).r, 1);
  assert.equal(pet.getRenderer().getMvpMatrix().getScaleX(), 0.5);
  session.dispose();
  session.dispose();
  assert.equal(pet.getRenderer(), null);
  assert.equal(live.size, 0);
});
