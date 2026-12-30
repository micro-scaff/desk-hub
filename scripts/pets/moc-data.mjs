// MOC3 按列保存数组，显式声明未使用的表，保证空模型部件也有正确的字段类型。
function columns(rows, integers, floats = "") {
  const result = {};

  const intKeys = integers ? integers.split(" ") : [];

  const floatKeys = floats ? floats.split(" ") : [];

  for (const key of intKeys) {
    result[key] = Int32Array.from(rows, row => {
      return row[key];
    });
  }

  for (const key of floatKeys) {
    result[key] = Float32Array.from(rows, row => {
      if (!Number.isFinite(row[key])) {
        throw new TypeError(`模型字段 ${key} 缺少有效数值`);
      }

      return row[key];
    });
  }

  return result;
}

function visible(rows) {
  return {
    ids: rows.map(row => {
      return row.id;
    }),
    visible: new Int32Array(rows.length).fill(1),
    enabled: new Int32Array(rows.length).fill(1),
    part: new Int32Array(rows.length).fill(-1)
  };
}

/**
 * 将骨骼、网格和参数绑定表转换成 Mochi2D 的 MOC3 第三版列式数据。
 * @param {object} model 按关键帧展开后的模型数据。
 * @returns {object} 供 writeMoc 序列化的数据。
 */
export default function mocData(model) {
  const {
    table, joints, rotations, layers, frames, positions, uvs, triangles
  } = model;

  const {
    axes, keys, bands, bindingIndices
  } = table;

  const count = layers.length;

  return {
    canvas: {
      pixelsPerUnit: 128,
      originX: 128,
      originY: 128,
      width: 256,
      height: 256,
      flags: 0
    },
    parameters: {
      ids: axes.map(row => {
        return row.id;
      }),
      ...columns(axes, "repeat decimals firstBinding bindingCount", "min max defaultValue")
    },
    parameterBindings: columns(axes, "firstKey keyCount"),
    keys: Float32Array.from(keys),
    bands: columns(bands, "firstEntry entryCount"),
    bindingIndices: Int32Array.from(bindingIndices),
    deformers: {
      ...visible(joints),
      ...columns(joints, "band parent kindIndex"),
      kind: new Int32Array(joints.length).fill(1)
    },
    rotationDeformers: {
      ...columns(joints, "band firstKeyform keyformCount"),
      baseAngle: new Float32Array(joints.length)
    },
    rotationKeyforms: {
      ...columns(rotations, "", "opacity angle originX originY scale"),
      mirrorX: new Int32Array(rotations.length),
      mirrorY: new Int32Array(rotations.length)
    },
    artMeshes: {
      ...visible(layers),
      ...columns(layers, "band firstKeyform keyformCount deformer vertexCount firstUv firstTriangleIndex triangleIndexCount"),
      texture: new Int32Array(count),

      // 两侧可见，左右镜像不改变可见性。
      flags: new Uint8Array(count).fill(4),
      firstMask: new Int32Array(count),
      maskCount: new Int32Array(count)
    },
    artMeshKeyforms: columns(frames, "firstPosition", "opacity drawOrder"),
    keyformPositions: Float32Array.from(positions),
    uvs: Float32Array.from(uvs),
    triangleIndices: Uint16Array.from(triangles),
    maskEntries: new Int32Array(),
    drawOrderGroups: columns([
      {
        firstObject: 0,
        objectCount: count,
        entryCount: count,
        minDrawOrder: 0,
        maxDrawOrder: count - 1
      }
    ], "firstObject objectCount entryCount minDrawOrder maxDrawOrder"),
    drawOrderGroupObjects: {
      kind: new Int32Array(count),
      index: Int32Array.from(layers, (_layer, i) => {
        return i;
      }),
      nestedGroup: new Int32Array(count).fill(-1)
    },
    parts: {
      ids: [],
      ...columns([], "band firstKeyform keyformCount initiallyVisible enabled parent")
    },
    partKeyforms: columns([], "", "drawOrder"),
    warpDeformers: columns([], "band firstKeyform keyformCount pointCount rows columns bilinear"),
    warpKeyforms: columns([], "firstPosition", "opacity"),
    glues: {
      ids: [],
      ...columns([], "band firstKeyform keyformCount artMeshA artMeshB firstInfo infoCount")
    },
    glueInfo: {
      weight: new Float32Array(),
      vertex: new Uint16Array()
    },
    glueKeyforms: columns([], "", "intensity")
  };
}
