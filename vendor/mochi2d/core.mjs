/*! Mochi2D MIT · https://github.com/waifucave/Mochi2D/tree/24029af9092edb23ab9a873b110f92cba3568e24 · see LICENSE.txt */

// src/core/binary/utf8.ts
function decodeUtf8(bytes) {
  let out = "";
  const chunk = [];
  const flush = () => {
    out += String.fromCharCode(...chunk);
    chunk.length = 0;
  };
  for (let i = 0; i < bytes.length; ) {
    const b0 = bytes[i];
    let cp = 65533;
    let len = 1;
    if (b0 < 128) {
      cp = b0;
    } else if (b0 >= 194 && b0 < 224) {
      len = 2;
    } else if (b0 >= 224 && b0 < 240) {
      len = 3;
    } else if (b0 >= 240 && b0 < 245) {
      len = 4;
    }
    if (len > 1) {
      let ok = i + len <= bytes.length;
      let v = b0 & 255 >> len + 1;
      for (let k = 1; ok && k < len; k++) {
        const b = bytes[i + k];
        if ((b & 192) !== 128) ok = false;
        else v = v << 6 | b & 63;
      }
      const min = len === 2 ? 128 : len === 3 ? 2048 : 65536;
      if (ok && v >= min && v <= 1114111 && !(v >= 55296 && v <= 57343)) {
        cp = v;
      } else {
        cp = 65533;
        len = 1;
      }
    }
    i += len;
    if (cp > 65535) {
      cp -= 65536;
      chunk.push(55296 + (cp >> 10), 56320 + (cp & 1023));
    } else {
      chunk.push(cp);
    }
    if (chunk.length > 4096) flush();
  }
  flush();
  return out;
}

// src/core/binary/byte-reader.ts
var HOST_LITTLE_ENDIAN = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
var BinaryReadError = class extends Error {
  constructor(message, offset, length2, byteLength, label) {
    super(message);
    this.offset = offset;
    this.length = length2;
    this.byteLength = byteLength;
    this.label = label;
    this.name = "BinaryReadError";
  }
};
function hex(n) {
  return "0x" + n.toString(16).padStart(8, "0");
}
var ByteReader = class _ByteReader {
  view;
  bytes;
  pos = 0;
  /** True when multi-byte values are little-endian. */
  littleEndian;
  /** Typed arrays can be copied directly when the data matches the host byte order. */
  fastPath;
  constructor(data, offset = 0, length2, littleEndian = true) {
    this.littleEndian = littleEndian;
    this.fastPath = littleEndian === HOST_LITTLE_ENDIAN;
    if (ArrayBuffer.isView(data)) {
      const base = data.byteOffset + offset;
      const len = length2 ?? data.byteLength - offset;
      if (offset < 0 || len < 0 || offset + len > data.byteLength) {
        throw new RangeError(
          `ByteReader window [${offset}, +${len}) exceeds ${data.byteLength} bytes`
        );
      }
      this.view = new DataView(data.buffer, base, len);
    } else {
      const len = length2 ?? data.byteLength - offset;
      if (offset < 0 || len < 0 || offset + len > data.byteLength) {
        throw new RangeError(
          `ByteReader window [${offset}, +${len}) exceeds ${data.byteLength} bytes`
        );
      }
      this.view = new DataView(data, offset, len);
    }
    this.bytes = new Uint8Array(this.view.buffer, this.view.byteOffset, this.view.byteLength);
  }
  /** Total number of bytes in this reader's window. */
  get byteLength() {
    return this.view.byteLength;
  }
  /** Current cursor position (relative to the window start). */
  get position() {
    return this.pos;
  }
  /** Bytes left between the cursor and the end of the window. */
  get remaining() {
    return this.view.byteLength - this.pos;
  }
  /** Moves the cursor to an absolute position (end of window is allowed). */
  seek(offset, label) {
    if (!Number.isInteger(offset) || offset < 0 || offset > this.view.byteLength) {
      throw new BinaryReadError(
        `${label ? label + ": " : ""}seek to ${offset} outside [0, ${this.view.byteLength}]`,
        offset,
        0,
        this.view.byteLength,
        label
      );
    }
    this.pos = offset;
    return this;
  }
  skip(count, label) {
    this.check(this.pos, count, label);
    this.pos += count;
    return this;
  }
  /** Throws unless `[offset, offset + length)` lies inside the window. */
  check(offset, length2, label) {
    if (!Number.isInteger(offset) || !Number.isInteger(length2) || offset < 0 || length2 < 0 || offset + length2 > this.view.byteLength) {
      const what = label ? `${label}: ` : "";
      throw new BinaryReadError(
        `${what}read of ${length2} byte(s) at ${hex(offset)} exceeds buffer of ${this.view.byteLength} byte(s)`,
        offset,
        length2,
        this.view.byteLength,
        label
      );
    }
  }
  /** Returns `true` if `[offset, offset + length)` lies inside the window. */
  inBounds(offset, length2) {
    return Number.isInteger(offset) && Number.isInteger(length2) && offset >= 0 && length2 >= 0 && offset + length2 <= this.view.byteLength;
  }
  // ---- absolute reads (do not move the cursor) ----
  u8At(offset, label) {
    this.check(offset, 1, label);
    return this.view.getUint8(offset);
  }
  i8At(offset, label) {
    this.check(offset, 1, label);
    return this.view.getInt8(offset);
  }
  u16At(offset, label) {
    this.check(offset, 2, label);
    return this.view.getUint16(offset, this.littleEndian);
  }
  i16At(offset, label) {
    this.check(offset, 2, label);
    return this.view.getInt16(offset, this.littleEndian);
  }
  u32At(offset, label) {
    this.check(offset, 4, label);
    return this.view.getUint32(offset, this.littleEndian);
  }
  i32At(offset, label) {
    this.check(offset, 4, label);
    return this.view.getInt32(offset, this.littleEndian);
  }
  f32At(offset, label) {
    this.check(offset, 4, label);
    return this.view.getFloat32(offset, this.littleEndian);
  }
  f64At(offset, label) {
    this.check(offset, 8, label);
    return this.view.getFloat64(offset, this.littleEndian);
  }
  /** 64-bit unsigned integer; throws if it does not fit a safe JS integer. */
  u64At(offset, label) {
    this.check(offset, 8, label);
    const v = this.view.getBigUint64(offset, this.littleEndian);
    if (v > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new BinaryReadError(
        `${label ? label + ": " : ""}u64 value ${v} at ${hex(offset)} exceeds 2^53-1`,
        offset,
        8,
        this.view.byteLength,
        label
      );
    }
    return Number(v);
  }
  /** Copy of `length` bytes at `offset`. */
  bytesAt(offset, length2, label) {
    this.check(offset, length2, label);
    return this.bytes.slice(offset, offset + length2);
  }
  /** Zero-copy view of `length` bytes at `offset` (shares memory with the source). */
  viewAt(offset, length2, label) {
    this.check(offset, length2, label);
    return this.bytes.subarray(offset, offset + length2);
  }
  /** `count` float32 values starting at `offset` (copied, alignment-independent). */
  f32ArrayAt(offset, count, label) {
    this.check(offset, count * 4, label);
    if (this.fastPath) return new Float32Array(this.copyBytes(offset, count * 4));
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++)
      out[i] = this.view.getFloat32(offset + i * 4, this.littleEndian);
    return out;
  }
  i32ArrayAt(offset, count, label) {
    this.check(offset, count * 4, label);
    if (this.fastPath) return new Int32Array(this.copyBytes(offset, count * 4));
    const out = new Int32Array(count);
    for (let i = 0; i < count; i++) out[i] = this.view.getInt32(offset + i * 4, this.littleEndian);
    return out;
  }
  u32ArrayAt(offset, count, label) {
    this.check(offset, count * 4, label);
    const out = new Uint32Array(count);
    for (let i = 0; i < count; i++) out[i] = this.view.getUint32(offset + i * 4, this.littleEndian);
    return out;
  }
  u16ArrayAt(offset, count, label) {
    this.check(offset, count * 2, label);
    if (this.fastPath) return new Uint16Array(this.copyBytes(offset, count * 2));
    const out = new Uint16Array(count);
    for (let i = 0; i < count; i++) out[i] = this.view.getUint16(offset + i * 2, this.littleEndian);
    return out;
  }
  i16ArrayAt(offset, count, label) {
    this.check(offset, count * 2, label);
    const out = new Int16Array(count);
    for (let i = 0; i < count; i++) out[i] = this.view.getInt16(offset + i * 2, this.littleEndian);
    return out;
  }
  /**
   * Fixed-size, NUL-padded string field decoded as UTF-8. Bytes after the first
   * NUL are ignored.
   */
  fixedStringAt(offset, size, label) {
    const raw = this.viewAt(offset, size, label);
    let end = raw.indexOf(0);
    if (end < 0) end = size;
    return decodeUtf8(raw.subarray(0, end));
  }
  // ---- sequential reads (advance the cursor) ----
  u8(label) {
    const v = this.u8At(this.pos, label);
    this.pos += 1;
    return v;
  }
  i8(label) {
    const v = this.i8At(this.pos, label);
    this.pos += 1;
    return v;
  }
  u16(label) {
    const v = this.u16At(this.pos, label);
    this.pos += 2;
    return v;
  }
  i16(label) {
    const v = this.i16At(this.pos, label);
    this.pos += 2;
    return v;
  }
  u32(label) {
    const v = this.u32At(this.pos, label);
    this.pos += 4;
    return v;
  }
  i32(label) {
    const v = this.i32At(this.pos, label);
    this.pos += 4;
    return v;
  }
  f32(label) {
    const v = this.f32At(this.pos, label);
    this.pos += 4;
    return v;
  }
  f64(label) {
    const v = this.f64At(this.pos, label);
    this.pos += 8;
    return v;
  }
  u64(label) {
    const v = this.u64At(this.pos, label);
    this.pos += 8;
    return v;
  }
  readBytes(length2, label) {
    const v = this.bytesAt(this.pos, length2, label);
    this.pos += length2;
    return v;
  }
  fixedString(size, label) {
    const v = this.fixedStringAt(this.pos, size, label);
    this.pos += size;
    return v;
  }
  /** Advances the cursor to the next multiple of `alignment`. */
  align(alignment, label) {
    const rem = this.pos % alignment;
    if (rem !== 0) this.skip(alignment - rem, label);
    return this;
  }
  /** Copies bytes into a fresh, aligned ArrayBuffer. */
  copyBytes(offset, length2) {
    const out = new Uint8Array(length2);
    out.set(this.bytes.subarray(offset, offset + length2));
    return out.buffer;
  }
  /** A reader over a sub-range of this one (offsets in the child start at 0). */
  slice(offset, length2, label) {
    this.check(offset, length2, label);
    return new _ByteReader(this.view, offset, length2, this.littleEndian);
  }
};

// src/core/moc/schema.ts
var MIN_VERSION = 1;
var MAX_VERSION = 6;
var HEADER_SIZE = 64;
var MAGIC = "MOC3";
function slotTableLength(version) {
  return version >= 6 ? 1440 : 480;
}
function countTableLength(version) {
  return version >= 5 ? 64 : 32;
}
var Count = {
  Parts: 0,
  Deformers: 1,
  Warps: 2,
  Rotations: 3,
  ArtMeshes: 4,
  Parameters: 5,
  PartKeyforms: 6,
  WarpKeyforms: 7,
  RotationKeyforms: 8,
  ArtMeshKeyforms: 9,
  PositionFloats: 10,
  BindingIndexEntries: 11,
  Bands: 12,
  ParameterBindings: 13,
  KeyValues: 14,
  UvFloats: 15,
  TriangleIndexEntries: 16,
  MaskEntries: 17,
  DrawOrderGroups: 18,
  DrawOrderGroupObjects: 19,
  Glues: 20,
  GlueInfoEntries: 21,
  GlueKeyforms: 22,
  MultiplyColors: 23,
  ScreenColors: 24,
  BlendShapeParameterBindings: 25,
  BlendShapeKeyformBindings: 26,
  WarpBlendShapeTargets: 27,
  ArtMeshBlendShapeTargets: 28,
  BlendShapeConstraintIndexEntries: 29,
  BlendShapeConstraints: 30,
  BlendShapeConstraintValues: 31,
  PartBlendShapeTargets: 32,
  RotationBlendShapeTargets: 33,
  GlueBlendShapeTargets: 34,
  Offscreens: 35,
  OffscreenKeyforms: 36,
  OffscreenBlendShapeTargets: 37
};
function countSince(index) {
  if (index <= 22) return 1;
  if (index <= 31) return 4;
  if (index <= 34) return 5;
  if (index <= 37) return 6;
  return Number.POSITIVE_INFINITY;
}
var COUNT_NAMES = {
  0: "parts",
  1: "deformers",
  2: "warp deformers",
  3: "rotation deformers",
  4: "art meshes",
  5: "parameters",
  6: "part keyforms",
  7: "warp keyforms",
  8: "rotation keyforms",
  9: "art-mesh keyforms",
  10: "keyform position floats",
  11: "binding-index entries",
  12: "keyform bindings",
  13: "parameter bindings",
  14: "key values",
  15: "UV floats",
  16: "triangle-index entries",
  17: "mask entries",
  18: "draw-order groups",
  19: "draw-order group objects",
  20: "glues",
  21: "glue-info entries",
  22: "glue keyforms",
  23: "multiply-color entries",
  24: "screen-color entries",
  25: "blend-shape parameter bindings",
  26: "blend-shape keyform bindings",
  27: "warp blend-shape targets",
  28: "art-mesh blend-shape targets",
  29: "blend-shape constraint-index entries",
  30: "blend-shape constraints",
  31: "blend-shape constraint values",
  32: "part blend-shape targets",
  33: "rotation blend-shape targets",
  34: "glue blend-shape targets",
  35: "offscreens",
  36: "offscreen keyforms",
  37: "unknown v6 group"
};
var ELEMENT_SIZE = {
  name: 64,
  placeholder: 8,
  i32: 4,
  f32: 4,
  u16: 2,
  u8: 1
};
var FIELD_TABLE = [
  // Parts
  ["part.reserved", 2, "placeholder", Count.Parts],
  ["part.id", 3, "name", Count.Parts],
  ["part.band", 4, "i32", Count.Parts],
  ["part.firstKeyform", 5, "i32", Count.Parts],
  ["part.keyformCount", 6, "i32", Count.Parts],
  ["part.initiallyVisible", 7, "i32", Count.Parts],
  ["part.enabled", 8, "i32", Count.Parts],
  ["part.parent", 9, "i32", Count.Parts],
  ["part.offscreen", 152, "i32", Count.Parts, 6],
  // Deformers
  ["deformer.reserved", 10, "placeholder", Count.Deformers],
  ["deformer.id", 11, "name", Count.Deformers],
  ["deformer.band", 12, "i32", Count.Deformers],
  ["deformer.visible", 13, "i32", Count.Deformers],
  ["deformer.enabled", 14, "i32", Count.Deformers],
  ["deformer.part", 15, "i32", Count.Deformers],
  ["deformer.parent", 16, "i32", Count.Deformers],
  ["deformer.kind", 17, "i32", Count.Deformers],
  ["deformer.kindIndex", 18, "i32", Count.Deformers],
  // Warp deformers
  ["warp.band", 19, "i32", Count.Warps],
  ["warp.firstKeyform", 20, "i32", Count.Warps],
  ["warp.keyformCount", 21, "i32", Count.Warps],
  ["warp.pointCount", 22, "i32", Count.Warps],
  ["warp.rows", 23, "i32", Count.Warps],
  ["warp.columns", 24, "i32", Count.Warps],
  ["warp.bilinear", 101, "i32", Count.Warps, 2],
  ["warp.firstColor", 105, "i32", Count.Warps, 4],
  // Rotation deformers
  ["rotation.band", 25, "i32", Count.Rotations],
  ["rotation.firstKeyform", 26, "i32", Count.Rotations],
  ["rotation.keyformCount", 27, "i32", Count.Rotations],
  ["rotation.baseAngle", 28, "f32", Count.Rotations],
  ["rotation.firstColor", 106, "i32", Count.Rotations, 4],
  // Art meshes
  ["mesh.reserved0", 29, "placeholder", Count.ArtMeshes],
  ["mesh.reserved1", 30, "placeholder", Count.ArtMeshes],
  ["mesh.reserved2", 31, "placeholder", Count.ArtMeshes],
  ["mesh.reserved3", 32, "placeholder", Count.ArtMeshes],
  ["mesh.id", 33, "name", Count.ArtMeshes],
  ["mesh.band", 34, "i32", Count.ArtMeshes],
  ["mesh.firstKeyform", 35, "i32", Count.ArtMeshes],
  ["mesh.keyformCount", 36, "i32", Count.ArtMeshes],
  ["mesh.visible", 37, "i32", Count.ArtMeshes],
  ["mesh.enabled", 38, "i32", Count.ArtMeshes],
  ["mesh.part", 39, "i32", Count.ArtMeshes],
  ["mesh.deformer", 40, "i32", Count.ArtMeshes],
  ["mesh.texture", 41, "i32", Count.ArtMeshes],
  ["mesh.flags", 42, "u8", Count.ArtMeshes],
  ["mesh.vertexCount", 43, "i32", Count.ArtMeshes],
  ["mesh.firstUv", 44, "i32", Count.ArtMeshes],
  ["mesh.firstTriangleIndex", 45, "i32", Count.ArtMeshes],
  ["mesh.triangleIndexCount", 46, "i32", Count.ArtMeshes],
  ["mesh.firstMask", 47, "i32", Count.ArtMeshes],
  ["mesh.maskCount", 48, "i32", Count.ArtMeshes],
  ["mesh.firstColor", 107, "i32", Count.ArtMeshes, 4],
  ["mesh.blendMode", 153, "i32", Count.ArtMeshes, 6],
  // Parameters
  ["parameter.reserved", 49, "placeholder", Count.Parameters],
  ["parameter.id", 50, "name", Count.Parameters],
  ["parameter.max", 51, "f32", Count.Parameters],
  ["parameter.min", 52, "f32", Count.Parameters],
  ["parameter.default", 53, "f32", Count.Parameters],
  ["parameter.repeat", 54, "i32", Count.Parameters],
  ["parameter.decimals", 55, "i32", Count.Parameters],
  ["parameter.firstBinding", 56, "i32", Count.Parameters],
  ["parameter.bindingCount", 57, "i32", Count.Parameters],
  ["parameter.reserved4", 102, "placeholder", Count.Parameters, 4],
  ["parameter.firstKey", 103, "i32", Count.Parameters, 4],
  ["parameter.keyCount", 104, "i32", Count.Parameters, 4],
  ["parameter.type", 114, "i32", Count.Parameters, 4],
  ["parameter.firstBlendShapeBinding", 115, "i32", Count.Parameters, 4],
  ["parameter.blendShapeBindingCount", 116, "i32", Count.Parameters, 4],
  // Keyforms
  ["partKeyform.drawOrder", 58, "f32", Count.PartKeyforms],
  ["partKeyform.offscreenKeyform", 160, "i32", Count.PartKeyforms, 6],
  ["warpKeyform.opacity", 59, "f32", Count.WarpKeyforms],
  ["warpKeyform.firstPosition", 60, "i32", Count.WarpKeyforms],
  ["warpKeyform.multiplyColor", 137, "i32", Count.WarpKeyforms, 5],
  ["warpKeyform.screenColor", 138, "i32", Count.WarpKeyforms, 5],
  ["rotationKeyform.opacity", 61, "f32", Count.RotationKeyforms],
  ["rotationKeyform.angle", 62, "f32", Count.RotationKeyforms],
  ["rotationKeyform.originX", 63, "f32", Count.RotationKeyforms],
  ["rotationKeyform.originY", 64, "f32", Count.RotationKeyforms],
  ["rotationKeyform.scale", 65, "f32", Count.RotationKeyforms],
  ["rotationKeyform.mirrorX", 66, "i32", Count.RotationKeyforms],
  ["rotationKeyform.mirrorY", 67, "i32", Count.RotationKeyforms],
  ["rotationKeyform.multiplyColor", 139, "i32", Count.RotationKeyforms, 5],
  ["rotationKeyform.screenColor", 140, "i32", Count.RotationKeyforms, 5],
  ["meshKeyform.opacity", 68, "f32", Count.ArtMeshKeyforms],
  ["meshKeyform.drawOrder", 69, "f32", Count.ArtMeshKeyforms],
  ["meshKeyform.firstPosition", 70, "i32", Count.ArtMeshKeyforms],
  ["meshKeyform.multiplyColor", 141, "i32", Count.ArtMeshKeyforms, 5],
  ["meshKeyform.screenColor", 142, "i32", Count.ArtMeshKeyforms, 5],
  ["offscreenKeyform.opacity", 161, "f32", Count.OffscreenKeyforms, 6],
  ["offscreenKeyform.multiplyColor", 162, "i32", Count.OffscreenKeyforms, 6],
  ["offscreenKeyform.screenColor", 163, "i32", Count.OffscreenKeyforms, 6],
  ["glueKeyform.intensity", 100, "f32", Count.GlueKeyforms],
  // Shared pools and bindings
  ["positions", 71, "f32", Count.PositionFloats],
  ["bindingIndex", 72, "i32", Count.BindingIndexEntries],
  ["band.firstEntry", 73, "i32", Count.Bands],
  ["band.entryCount", 74, "i32", Count.Bands],
  ["binding.firstKey", 75, "i32", Count.ParameterBindings],
  ["binding.keyCount", 76, "i32", Count.ParameterBindings],
  ["keys", 77, "f32", Count.KeyValues],
  ["uvs", 78, "f32", Count.UvFloats],
  ["triangleIndices", 79, "u16", Count.TriangleIndexEntries],
  ["maskEntries", 80, "i32", Count.MaskEntries],
  // Draw-order groups
  ["group.firstObject", 81, "i32", Count.DrawOrderGroups],
  ["group.objectCount", 82, "i32", Count.DrawOrderGroups],
  ["group.entryCount", 83, "i32", Count.DrawOrderGroups],
  ["group.maxDrawOrder", 84, "i32", Count.DrawOrderGroups],
  ["group.minDrawOrder", 85, "i32", Count.DrawOrderGroups],
  ["groupObject.kind", 86, "i32", Count.DrawOrderGroupObjects],
  ["groupObject.index", 87, "i32", Count.DrawOrderGroupObjects],
  ["groupObject.nestedGroup", 88, "i32", Count.DrawOrderGroupObjects],
  // Glues
  ["glue.reserved", 89, "placeholder", Count.Glues],
  ["glue.id", 90, "name", Count.Glues],
  ["glue.band", 91, "i32", Count.Glues],
  ["glue.firstKeyform", 92, "i32", Count.Glues],
  ["glue.keyformCount", 93, "i32", Count.Glues],
  ["glue.meshA", 94, "i32", Count.Glues],
  ["glue.meshB", 95, "i32", Count.Glues],
  ["glue.firstInfo", 96, "i32", Count.Glues],
  ["glue.infoCount", 97, "i32", Count.Glues],
  ["glueInfo.weight", 98, "f32", Count.GlueInfoEntries],
  ["glueInfo.vertex", 99, "u16", Count.GlueInfoEntries],
  // Colors (v4)
  ["multiplyColor.r", 108, "f32", Count.MultiplyColors, 4],
  ["multiplyColor.g", 109, "f32", Count.MultiplyColors, 4],
  ["multiplyColor.b", 110, "f32", Count.MultiplyColors, 4],
  ["screenColor.r", 111, "f32", Count.ScreenColors, 4],
  ["screenColor.g", 112, "f32", Count.ScreenColors, 4],
  ["screenColor.b", 113, "f32", Count.ScreenColors, 4],
  // Blend shapes (v4, v5)
  ["bsBinding.firstKey", 117, "i32", Count.BlendShapeParameterBindings, 4],
  ["bsBinding.keyCount", 118, "i32", Count.BlendShapeParameterBindings, 4],
  ["bsBinding.baseKey", 119, "i32", Count.BlendShapeParameterBindings, 4],
  ["bsKeyformBinding.binding", 120, "i32", Count.BlendShapeKeyformBindings, 4],
  ["bsKeyformBinding.firstKeyform", 121, "i32", Count.BlendShapeKeyformBindings, 4],
  ["bsKeyformBinding.keyformCount", 122, "i32", Count.BlendShapeKeyformBindings, 4],
  ["bsKeyformBinding.firstConstraintEntry", 123, "i32", Count.BlendShapeKeyformBindings, 4],
  ["bsKeyformBinding.constraintEntryCount", 124, "i32", Count.BlendShapeKeyformBindings, 4],
  ["warpTarget.warp", 125, "i32", Count.WarpBlendShapeTargets, 4],
  ["warpTarget.firstBinding", 126, "i32", Count.WarpBlendShapeTargets, 4],
  ["warpTarget.bindingCount", 127, "i32", Count.WarpBlendShapeTargets, 4],
  ["meshTarget.mesh", 128, "i32", Count.ArtMeshBlendShapeTargets, 4],
  ["meshTarget.firstBinding", 129, "i32", Count.ArtMeshBlendShapeTargets, 4],
  ["meshTarget.bindingCount", 130, "i32", Count.ArtMeshBlendShapeTargets, 4],
  ["constraintIndex", 131, "i32", Count.BlendShapeConstraintIndexEntries, 4],
  ["constraint.parameter", 132, "i32", Count.BlendShapeConstraints, 4],
  ["constraint.firstValue", 133, "i32", Count.BlendShapeConstraints, 4],
  ["constraint.valueCount", 134, "i32", Count.BlendShapeConstraints, 4],
  ["constraintValue.key", 135, "f32", Count.BlendShapeConstraintValues, 4],
  ["constraintValue.weight", 136, "f32", Count.BlendShapeConstraintValues, 4],
  ["partTarget.part", 143, "i32", Count.PartBlendShapeTargets, 5],
  ["partTarget.firstBinding", 144, "i32", Count.PartBlendShapeTargets, 5],
  ["partTarget.bindingCount", 145, "i32", Count.PartBlendShapeTargets, 5],
  ["rotationTarget.rotation", 146, "i32", Count.RotationBlendShapeTargets, 5],
  ["rotationTarget.firstBinding", 147, "i32", Count.RotationBlendShapeTargets, 5],
  ["rotationTarget.bindingCount", 148, "i32", Count.RotationBlendShapeTargets, 5],
  ["glueTarget.glue", 149, "i32", Count.GlueBlendShapeTargets, 5],
  ["glueTarget.firstBinding", 150, "i32", Count.GlueBlendShapeTargets, 5],
  ["glueTarget.bindingCount", 151, "i32", Count.GlueBlendShapeTargets, 5],
  // Offscreens (v6)
  ["offscreen.reserved", 154, "placeholder", Count.Offscreens, 6],
  ["offscreen.part", 155, "i32", Count.Offscreens, 6],
  ["offscreen.flags", 156, "u8", Count.Offscreens, 6],
  ["offscreen.blendMode", 157, "i32", Count.Offscreens, 6],
  ["offscreen.firstMask", 158, "i32", Count.Offscreens, 6],
  ["offscreen.maskCount", 159, "i32", Count.Offscreens, 6],
  // Offscreen blend-shape targets (v6): their keyforms are offscreen keyforms.
  ["offscreenTarget.offscreen", 164, "i32", Count.OffscreenBlendShapeTargets, 6],
  ["offscreenTarget.firstBinding", 165, "i32", Count.OffscreenBlendShapeTargets, 6],
  ["offscreenTarget.bindingCount", 166, "i32", Count.OffscreenBlendShapeTargets, 6]
];
var FIELDS = FIELD_TABLE.map((row) => ({
  key: row[0],
  slot: row[1],
  type: row[2],
  count: row[3],
  since: row.length > 4 ? row[4] : 1
}));
var COUNT_TABLE_SLOT = 0;
var CANVAS_SLOT = 1;
var CANVAS_BLOCK_SIZE = 64;
function fieldsForVersion(version) {
  return FIELDS.filter((fs) => fs.since <= version);
}

// src/core/moc/read.ts
var MocFormatError = class extends Error {
  constructor(message, code = "invalid") {
    super(message);
    this.code = code;
    this.name = "MocFormatError";
  }
};
function fail(message, code = "invalid") {
  throw new MocFormatError(message, code);
}
function readNames(r, offset, count, field) {
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const raw = r.viewAt(offset + i * 64, 64, field.key);
    const end = raw.indexOf(0);
    if (end < 0)
      fail(`${field.key}[${i}]: name has no NUL terminator within 64 bytes`, "name-terminator");
    out[i] = decodeUtf8(raw.subarray(0, end));
  }
  return out;
}
function readMocSections(data, options = {}) {
  try {
    return readUnchecked(data, options.lenient === true);
  } catch (e) {
    if (e instanceof MocFormatError) throw e;
    if (e instanceof BinaryReadError) throw new MocFormatError(e.message, "section-bounds");
    throw e;
  }
}
function readUnchecked(data, lenient) {
  const issues = [];
  const bytes = ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data);
  const byteLength = bytes.byteLength;
  if (byteLength < HEADER_SIZE)
    fail(`file is ${byteLength} bytes, shorter than the 64-byte header`, "file-length");
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (magic !== MAGIC) fail(`bad magic ${JSON.stringify(magic)} (expected "MOC3")`, "magic");
  const version = bytes[4];
  if (version < MIN_VERSION || version > MAX_VERSION) {
    fail(
      `unsupported file version ${version} (supported ${MIN_VERSION}\u2013${MAX_VERSION})`,
      "version"
    );
  }
  if (byteLength % 64 !== 0) {
    const message = `file length ${byteLength} is not a multiple of 64`;
    if (!lenient) fail(message, "file-length");
    issues.push({ code: "file-length", message });
  }
  const bigEndian = bytes[5] !== 0;
  const r = new ByteReader(bytes, 0, byteLength, !bigEndian);
  const slotCount = slotTableLength(version);
  if (HEADER_SIZE + slotCount * 4 > byteLength) {
    fail(`offset table (${slotCount} slots) extends past end of file`, "section-bounds");
  }
  const slots = r.u32ArrayAt(HEADER_SIZE, slotCount, "offset table");
  const countOffset = slots[COUNT_TABLE_SLOT];
  const countEntries = countTableLength(version);
  if (countOffset + countEntries * 4 > byteLength)
    fail(`count table at ${countOffset} extends past end of file`, "section-bounds");
  const rawCounts = r.i32ArrayAt(countOffset, countEntries, "count table");
  const counts = new Int32Array(countEntries);
  for (let i = 0; i < countEntries; i++) {
    if (countSince(i) > version) continue;
    const n = rawCounts[i];
    if (n < 0) fail(`negative count ${n} for ${COUNT_NAMES[i] ?? `count ${i}`}`, "negative-count");
    counts[i] = n;
  }
  const canvasOffset = slots[CANVAS_SLOT];
  if (canvasOffset + CANVAS_BLOCK_SIZE > byteLength)
    fail(`canvas block at ${canvasOffset} extends past end of file`, "section-bounds");
  const canvas = {
    pixelsPerUnit: r.f32At(canvasOffset),
    originX: r.f32At(canvasOffset + 4),
    originY: r.f32At(canvasOffset + 8),
    width: r.f32At(canvasOffset + 12),
    height: r.f32At(canvasOffset + 16),
    flags: r.u8At(canvasOffset + 20)
  };
  const fields = /* @__PURE__ */ new Map();
  const sections = [
    {
      slot: COUNT_TABLE_SLOT,
      what: "count table",
      start: countOffset,
      end: countOffset + countEntries * 4
    },
    {
      slot: CANVAS_SLOT,
      what: "canvas block",
      start: canvasOffset,
      end: canvasOffset + CANVAS_BLOCK_SIZE
    }
  ];
  for (const field of fieldsForVersion(version)) {
    const count = counts[field.count];
    const offset = slots[field.slot];
    const size = count * ELEMENT_SIZE[field.type];
    if (count > 0 && offset + size > byteLength) {
      fail(
        `section ${field.key} (slot ${field.slot}, ${count} \xD7 ${ELEMENT_SIZE[field.type]} bytes at ${offset}) extends past end of file (${byteLength} bytes)`,
        "section-bounds"
      );
    }
    if (size > 0)
      sections.push({
        slot: field.slot,
        what: `section ${field.key}`,
        start: offset,
        end: offset + size
      });
    let value;
    switch (field.type) {
      case "placeholder":
        value = null;
        break;
      case "name":
        value = readNames(r, offset, count, field);
        break;
      case "i32":
        value = count ? r.i32ArrayAt(offset, count, field.key) : new Int32Array(0);
        break;
      case "f32":
        value = count ? r.f32ArrayAt(offset, count, field.key) : new Float32Array(0);
        break;
      case "u16":
        value = count ? r.u16ArrayAt(offset, count, field.key) : new Uint16Array(0);
        break;
      case "u8":
        value = count ? r.bytesAt(offset, count, field.key) : new Uint8Array(0);
        break;
    }
    fields.set(field.key, value);
  }
  const order = slotOrderProblem(sections, HEADER_SIZE + slotCount * 4);
  if (order) {
    if (!lenient) fail(order, "slot-order");
    issues.push({ code: "slot-order", message: order });
  }
  return { version, bigEndian, byteLength, counts, canvas, fields, issues };
}
function slotOrderProblem(sections, tableEnd) {
  const inOrder = [...sections].sort((a, b) => a.slot - b.slot);
  let prev = { what: "the offset table", slot: -1, end: tableEnd };
  for (const s of inOrder) {
    if (s.start < prev.end)
      return `${s.what} (slot ${s.slot}) starts at byte ${s.start}, before the end (${prev.end}) of ${prev.slot >= 0 ? `${prev.what} (slot ${prev.slot})` : prev.what}: sections must be in slot order without overlaps`;
    prev = s;
  }
  return null;
}
var SectionAccess = class {
  constructor(sections) {
    this.sections = sections;
  }
  has(key) {
    return this.sections.fields.has(key);
  }
  i32(key) {
    const v = this.sections.fields.get(key);
    if (v === void 0) return new Int32Array(0);
    if (!(v instanceof Int32Array)) throw new Error(`${key} is not an i32 field`);
    return v;
  }
  f32(key) {
    const v = this.sections.fields.get(key);
    if (v === void 0) return new Float32Array(0);
    if (!(v instanceof Float32Array)) throw new Error(`${key} is not an f32 field`);
    return v;
  }
  u16(key) {
    const v = this.sections.fields.get(key);
    if (v === void 0) return new Uint16Array(0);
    if (!(v instanceof Uint16Array)) throw new Error(`${key} is not a u16 field`);
    return v;
  }
  u8(key) {
    const v = this.sections.fields.get(key);
    if (v === void 0) return new Uint8Array(0);
    if (!(v instanceof Uint8Array)) throw new Error(`${key} is not a u8 field`);
    return v;
  }
  names(key) {
    const v = this.sections.fields.get(key);
    if (v === void 0) return [];
    if (!Array.isArray(v)) throw new Error(`${key} is not a name field`);
    return v;
  }
  count(index) {
    return this.sections.counts[index] ?? 0;
  }
};

// src/core/eval/f32.ts
var fr = Math.fround;
var KEY_EPSILON = fr(1e-3);
function keyTolerance(decimals) {
  return decimals >= 0 ? fr(Number(`1e-${decimals}`)) : fr(10 ** -decimals);
}
var DRAW_ORDER_TOLERANCE = fr(1e-3);
var TARGET_DRAW_ORDER_MAX = 1e3;
function keyformDrawOrder(v, target2, version) {
  const n = Math.trunc(fr(v + DRAW_ORDER_TOLERANCE));
  if (!target2 || version < 5) return n;
  return Math.min(TARGET_DRAW_ORDER_MAX, Math.max(0, Math.trunc(fr(n + DRAW_ORDER_TOLERANCE))));
}
function clampTarget(x, lo, hi) {
  return x < lo ? lo : x > hi ? hi : x;
}
var TARGET_SCALE_MIN = fr(1e-4);
var TARGET_SCALE_MAX = 100;
var TARGET_ANGLE_LIMIT = 3600;
var PI_32 = fr(Math.PI);
var TWO_PI_32 = fr(2 * Math.PI);
var HALF_PI_32 = fr(Math.PI / 2);
function radians32(degrees) {
  return fr(fr(degrees * PI_32) / 180);
}

// src/core/moc/model.ts
var WARP_KIND = 0;
var ROTATION_KIND = 1;
var Checker = class {
  check(cond, message) {
    if (!cond) throw new MocFormatError(message());
  }
  /** `i` must be an integer in [lo, hi). */
  index(i, lo, hi, what) {
    if (!(Number.isInteger(i) && i >= lo && i < hi)) {
      throw new MocFormatError(`${what()}: index ${i} out of range [${lo}, ${hi})`);
    }
  }
  /** [first, first + count) must lie within [0, total). An empty range may start anywhere. */
  range(first, count, total, what) {
    if (count < 0) throw new MocFormatError(`${what()}: negative count ${count}`);
    if (count === 0) return;
    if (!(first >= 0 && first + count <= total)) {
      throw new MocFormatError(
        `${what()}: range [${first}, ${first + count}) out of bounds (0\u2026${total})`
      );
    }
  }
};
function loadMoc(data, options = {}) {
  return buildModel(readMocSections(data), options);
}
function buildModel(sections, options = {}) {
  const loadWarnings = [];
  const s = new SectionAccess(sections);
  const v = sections.version;
  const c = new Checker();
  const n = {
    parts: s.count(Count.Parts),
    deformers: s.count(Count.Deformers),
    warps: s.count(Count.Warps),
    rotations: s.count(Count.Rotations),
    meshes: s.count(Count.ArtMeshes),
    parameters: s.count(Count.Parameters),
    partKeyforms: s.count(Count.PartKeyforms),
    warpKeyforms: s.count(Count.WarpKeyforms),
    rotationKeyforms: s.count(Count.RotationKeyforms),
    meshKeyforms: s.count(Count.ArtMeshKeyforms),
    positions: s.count(Count.PositionFloats),
    bindingEntries: s.count(Count.BindingIndexEntries),
    bands: s.count(Count.Bands),
    bindings: s.count(Count.ParameterBindings),
    keys: s.count(Count.KeyValues),
    uvs: s.count(Count.UvFloats),
    triangleEntries: s.count(Count.TriangleIndexEntries),
    maskEntries: s.count(Count.MaskEntries),
    groups: s.count(Count.DrawOrderGroups),
    groupObjects: s.count(Count.DrawOrderGroupObjects),
    glues: s.count(Count.Glues),
    glueInfos: s.count(Count.GlueInfoEntries),
    glueKeyforms: s.count(Count.GlueKeyforms),
    multiplyColors: s.count(Count.MultiplyColors),
    screenColors: s.count(Count.ScreenColors),
    bsBindings: s.count(Count.BlendShapeParameterBindings),
    bsKeyformBindings: s.count(Count.BlendShapeKeyformBindings),
    constraintEntries: s.count(Count.BlendShapeConstraintIndexEntries),
    constraints: s.count(Count.BlendShapeConstraints),
    constraintValues: s.count(Count.BlendShapeConstraintValues),
    offscreens: s.count(Count.Offscreens),
    offscreenKeyforms: s.count(Count.OffscreenKeyforms)
  };
  const keys = s.f32("keys");
  const bindingFirstKey = s.i32("binding.firstKey");
  const bindingKeyCount = s.i32("binding.keyCount");
  const bindingKeys = [];
  const keysAt = (first, count, what) => {
    c.range(first, count, n.keys, what);
    c.check(count >= 1, () => `${what()}: has no keys`);
    const k = keys.subarray(first, first + count);
    for (let i = 1; i < k.length; i++) {
      c.check(
        k[i] > k[i - 1],
        () => `${what()}: keys are not strictly ascending (${k[i - 1]} then ${k[i]})`
      );
    }
    return k;
  };
  for (let b = 0; b < n.bindings; b++) {
    bindingKeys.push(
      keysAt(bindingFirstKey[b], bindingKeyCount[b], () => `parameter binding ${b}`)
    );
  }
  for (const key of [
    "part.initiallyVisible",
    "part.enabled",
    "deformer.visible",
    "deformer.enabled",
    "mesh.visible",
    "mesh.enabled",
    "parameter.repeat"
  ]) {
    const values = s.i32(key);
    for (let i = 0; i < values.length; i++)
      c.check(
        values[i] === 0 || values[i] === 1,
        () => `${key} ${i}: ${values[i]} is not a flag value (0 or 1)`
      );
  }
  const pIds = s.names("parameter.id");
  const pMin = s.f32("parameter.min");
  const pMax = s.f32("parameter.max");
  const pFirstBinding = s.i32("parameter.firstBinding");
  const pBindingCount = s.i32("parameter.bindingCount");
  const pDecimals = s.i32("parameter.decimals");
  const bindingParameter = new Int32Array(n.bindings).fill(-1);
  const pType = new Uint8Array(n.parameters);
  const pTypeRaw = s.i32("parameter.type");
  for (let p = 0; p < n.parameters; p++) {
    const what = () => `parameter ${p} (${pIds[p]})`;
    c.check(!(pMin[p] > pMax[p]), () => `${what()}: min ${pMin[p]} > max ${pMax[p]}`);
    c.check(pDecimals[p] >= 0, () => `${what()}: negative decimal places ${pDecimals[p]}`);
    c.range(pFirstBinding[p], pBindingCount[p], n.bindings, () => `${what()} bindings`);
    for (let b = pFirstBinding[p]; b < pFirstBinding[p] + pBindingCount[p]; b++) {
      c.check(bindingParameter[b] === -1, () => `parameter binding ${b} is owned twice`);
      bindingParameter[b] = p;
    }
    if (v >= 4) {
      const t = pTypeRaw[p];
      c.check(t === 0 || t === 1, () => `${what()}: unknown type ${t}`);
      pType[p] = t;
    }
  }
  for (let b = 0; b < n.bindings; b++) {
    c.check(
      bindingParameter[b] !== -1,
      () => `parameter binding ${b} is not owned by any parameter`
    );
  }
  const keyLists = [];
  if (v >= 4) {
    const firstKey = s.i32("parameter.firstKey");
    const keyCount = s.i32("parameter.keyCount");
    for (let p = 0; p < n.parameters; p++) {
      c.range(firstKey[p], keyCount[p], n.keys, () => `parameter ${p} (${pIds[p]}) key list`);
      keyLists.push(keys.slice(firstKey[p], firstKey[p] + keyCount[p]));
    }
  } else {
    for (let p = 0; p < n.parameters; p++) {
      const set = /* @__PURE__ */ new Set();
      for (let b = pFirstBinding[p]; b < pFirstBinding[p] + pBindingCount[p]; b++) {
        for (const k of bindingKeys[b]) set.add(k);
      }
      keyLists.push(Float32Array.from([...set].sort((a, b) => a - b)));
    }
  }
  const bandFirst = s.i32("band.firstEntry");
  const bandCount = s.i32("band.entryCount");
  const bindingIndex = s.i32("bindingIndex");
  for (let e = 0; e < n.bindingEntries; e++) {
    c.index(bindingIndex[e], 0, n.bindings, () => `binding-index entry ${e}`);
  }
  const bands = [];
  for (let b = 0; b < n.bands; b++) {
    c.range(bandFirst[b], bandCount[b], n.bindingEntries, () => `keyform binding ${b}`);
    const list = bindingIndex.slice(bandFirst[b], bandFirst[b] + bandCount[b]);
    const strides = new Int32Array(list.length);
    let size = 1;
    for (let j = 0; j < list.length; j++) {
      strides[j] = size;
      size *= bindingKeys[list[j]].length;
      c.check(size <= 2147483647, () => `keyform binding ${b}: keyform count overflows`);
    }
    bands.push({ bindings: list, strides, keyformCount: size });
  }
  const keyformRange = (band, first, count, total, what) => {
    c.index(band, 0, n.bands, () => `${what()} keyform binding`);
    c.range(first, count, total, () => `${what()} keyforms`);
    const expected = bands[band].keyformCount;
    c.check(
      count === expected,
      () => `${what()}: ${count} keyforms but its bindings need ${expected}`
    );
  };
  const multiplyColors = new Float32Array(n.multiplyColors * 3);
  const screenColors = new Float32Array(n.screenColors * 3);
  if (v >= 4) {
    const [mr, mg, mb] = [
      s.f32("multiplyColor.r"),
      s.f32("multiplyColor.g"),
      s.f32("multiplyColor.b")
    ];
    for (let i = 0; i < n.multiplyColors; i++) multiplyColors.set([mr[i], mg[i], mb[i]], i * 3);
    const [sr, sg, sb] = [s.f32("screenColor.r"), s.f32("screenColor.g"), s.f32("screenColor.b")];
    for (let i = 0; i < n.screenColors; i++) screenColors.set([sr[i], sg[i], sb[i]], i * 3);
  }
  const noColors = (count) => ({
    multiply: new Int32Array(count).fill(-1),
    screen: new Int32Array(count).fill(-1)
  });
  const v5Colors = (mKey, sKey) => ({
    multiply: Int32Array.from(s.i32(mKey)),
    screen: Int32Array.from(s.i32(sKey))
  });
  const checkOwnColors = (colors, what) => {
    for (let k = 0; k < colors.multiply.length; k++) {
      c.index(
        colors.multiply[k],
        0,
        n.multiplyColors,
        () => `${what} keyform ${k} multiply color`
      );
      c.index(colors.screen[k], 0, n.screenColors, () => `${what} keyform ${k} screen color`);
    }
  };
  const checkColors = (colors, what) => {
    for (let k = 0; k < colors.multiply.length; k++) {
      c.index(
        colors.multiply[k],
        0,
        n.multiplyColors,
        () => `${what} keyform ${k} multiply color`
      );
      c.index(colors.screen[k], 0, n.screenColors, () => `${what} keyform ${k} screen color`);
    }
  };
  const v4Colors = (target2, first, count, firstColor, what) => {
    c.range(
      firstColor,
      count,
      Math.min(n.multiplyColors, n.screenColors),
      () => `${what()} colors`
    );
    for (let k = 0; k < count; k++) {
      target2.multiply[first + k] = firstColor + k;
      target2.screen[first + k] = firstColor + k;
    }
  };
  const partIds = s.names("part.id");
  const partBand = s.i32("part.band");
  const partFirst = s.i32("part.firstKeyform");
  const partCount = s.i32("part.keyformCount");
  const partParent = s.i32("part.parent");
  const partOffscreen = v >= 6 ? s.i32("part.offscreen") : new Int32Array(n.parts).fill(-1);
  const partInitial = new Float32Array(n.parts);
  const partEnabled = new Uint8Array(n.parts);
  const rawInitial = s.i32("part.initiallyVisible");
  const rawPartEnabled = s.i32("part.enabled");
  for (let i = 0; i < n.parts; i++) {
    const what = () => `part ${i} (${partIds[i]})`;
    c.check(
      partParent[i] >= -1 && partParent[i] < i,
      () => `${what()}: parent ${partParent[i]} must be -1 or an earlier part`
    );
    keyformRange(partBand[i], partFirst[i], partCount[i], n.partKeyforms, what);
    c.index(partOffscreen[i], -1, n.offscreens, () => `${what()} offscreen`);
    partInitial[i] = rawInitial[i] === 1 ? 1 : 0;
    partEnabled[i] = rawPartEnabled[i] !== 0 ? 1 : 0;
  }
  const dIds = s.names("deformer.id");
  const dKind = s.i32("deformer.kind");
  const dKindIndex = s.i32("deformer.kindIndex");
  const dPart = s.i32("deformer.part");
  const dParent = s.i32("deformer.parent");
  const dBandRaw = s.i32("deformer.band");
  const dEnabledRaw = s.i32("deformer.enabled");
  const dKindU8 = new Uint8Array(n.deformers);
  const dBand = new Int32Array(n.deformers);
  const dEnabled = new Uint8Array(n.deformers);
  const warpBand = s.i32("warp.band");
  const rotBand = s.i32("rotation.band");
  for (let d = 0; d < n.deformers; d++) {
    const what = () => `deformer ${d} (${dIds[d]})`;
    const kind2 = dKind[d];
    c.check(kind2 === WARP_KIND || kind2 === ROTATION_KIND, () => `${what()}: unknown kind ${kind2}`);
    c.index(
      dKindIndex[d],
      0,
      kind2 === WARP_KIND ? n.warps : n.rotations,
      () => `${what()} ${kind2 === WARP_KIND ? "warp" : "rotation"} record`
    );
    c.index(dPart[d], -1, n.parts, () => `${what()} owning part`);
    c.check(
      dParent[d] >= -1 && dParent[d] < d,
      () => `${what()}: parent ${dParent[d]} must be -1 or an earlier deformer`
    );
    c.index(dBandRaw[d], 0, n.bands, () => `${what()} keyform binding`);
    dKindU8[d] = kind2;
    dBand[d] = kind2 === WARP_KIND ? warpBand[dKindIndex[d]] : rotBand[dKindIndex[d]];
    dEnabled[d] = dEnabledRaw[d] !== 0 ? 1 : 0;
  }
  const warpFirst = s.i32("warp.firstKeyform");
  const warpCount = s.i32("warp.keyformCount");
  const warpRows = s.i32("warp.rows");
  const warpCols = s.i32("warp.columns");
  const warpPoints = s.i32("warp.pointCount");
  const warpBilinear = new Uint8Array(n.warps);
  const rawBilinear = v >= 2 ? s.i32("warp.bilinear") : new Int32Array(n.warps);
  const warpColors = v >= 5 ? v5Colors("warpKeyform.multiplyColor", "warpKeyform.screenColor") : noColors(n.warpKeyforms);
  if (v >= 5) checkOwnColors(warpColors, "warp");
  const warpFirstPosition = s.i32("warpKeyform.firstPosition");
  const warpFirstColor = s.i32("warp.firstColor");
  const checkPositions = (first, k, floats, what) => {
    c.range(first[k], floats, n.positions, () => `${what()} keyform ${k} positions`);
  };
  for (let w = 0; w < n.warps; w++) {
    const what = () => `warp ${w}`;
    const R = warpRows[w];
    const C = warpCols[w];
    c.check(R >= 1 && C >= 1, () => `${what()}: grid of ${R}\xD7${C} cells`);
    c.check(
      warpPoints[w] === (R + 1) * (C + 1),
      () => `${what()}: ${warpPoints[w]} grid points, expected (R+1)(C+1) = ${(R + 1) * (C + 1)}`
    );
    keyformRange(warpBand[w], warpFirst[w], warpCount[w], n.warpKeyforms, what);
    for (let k = warpFirst[w]; k < warpFirst[w] + warpCount[w]; k++)
      checkPositions(warpFirstPosition, k, 2 * warpPoints[w], what);
    if (v >= 4) v4Colors(warpColors, warpFirst[w], warpCount[w], warpFirstColor[w], what);
    warpBilinear[w] = rawBilinear[w] !== 0 ? 1 : 0;
  }
  if (v >= 5) checkColors(warpColors, "warp");
  const rotFirst = s.i32("rotation.firstKeyform");
  const rotCount = s.i32("rotation.keyformCount");
  const rotColors = v >= 5 ? v5Colors("rotationKeyform.multiplyColor", "rotationKeyform.screenColor") : noColors(n.rotationKeyforms);
  if (v >= 5) checkOwnColors(rotColors, "rotation");
  const rotFirstColor = s.i32("rotation.firstColor");
  for (let r = 0; r < n.rotations; r++) {
    const what = () => `rotation ${r}`;
    keyformRange(rotBand[r], rotFirst[r], rotCount[r], n.rotationKeyforms, what);
    if (v >= 4) v4Colors(rotColors, rotFirst[r], rotCount[r], rotFirstColor[r], what);
  }
  if (v >= 5) checkColors(rotColors, "rotation");
  const toU8 = (a) => Uint8Array.from(a, (x) => x !== 0 ? 1 : 0);
  const mIds = s.names("mesh.id");
  const mBand = s.i32("mesh.band");
  const mFirst = s.i32("mesh.firstKeyform");
  const mCount = s.i32("mesh.keyformCount");
  const mPart = s.i32("mesh.part");
  const mDeformer = s.i32("mesh.deformer");
  const mTexture = s.i32("mesh.texture");
  const mFlags = s.u8("mesh.flags");
  const mVertexCount = s.i32("mesh.vertexCount");
  const mFirstUv = s.i32("mesh.firstUv");
  const mFirstTri = s.i32("mesh.firstTriangleIndex");
  const mTriCount = s.i32("mesh.triangleIndexCount");
  const mFirstMask = s.i32("mesh.firstMask");
  const mMaskCount = s.i32("mesh.maskCount");
  const mFirstColor = s.i32("mesh.firstColor");
  const uvsAll = s.f32("uvs");
  const trisAll = s.u16("triangleIndices");
  const masksAll = s.i32("maskEntries");
  for (let e = 0; e < masksAll.length; e++)
    c.index(masksAll[e], -1, n.meshes, () => `mask entry ${e}`);
  const meshFirstPosition = s.i32("meshKeyform.firstPosition");
  const meshColors = v >= 5 ? v5Colors("meshKeyform.multiplyColor", "meshKeyform.screenColor") : noColors(n.meshKeyforms);
  if (v >= 5) checkOwnColors(meshColors, "art-mesh");
  const uvs = [];
  const triangles = [];
  const masks = [];
  const blendMode = new Int32Array(n.meshes);
  const rawBlend = s.i32("mesh.blendMode");
  for (let m = 0; m < n.meshes; m++) {
    const what = () => `art mesh ${m} (${mIds[m]})`;
    const V = mVertexCount[m];
    c.check(V >= 0, () => `${what()}: negative vertex count`);
    keyformRange(mBand[m], mFirst[m], mCount[m], n.meshKeyforms, what);
    c.index(mPart[m], -1, n.parts, () => `${what()} parent part`);
    c.index(mDeformer[m], -1, n.deformers, () => `${what()} parent deformer`);
    c.check(mTexture[m] >= 0, () => `${what()}: negative texture index ${mTexture[m]}`);
    c.range(mFirstUv[m], 2 * V, n.uvs, () => `${what()} UVs`);
    uvs.push(uvsAll.subarray(mFirstUv[m], mFirstUv[m] + 2 * V));
    c.range(mFirstTri[m], mTriCount[m], n.triangleEntries, () => `${what()} triangles`);
    c.check(
      mTriCount[m] % 3 === 0,
      () => `${what()}: ${mTriCount[m]} triangle indices, not a multiple of 3`
    );
    const tri = trisAll.subarray(mFirstTri[m], mFirstTri[m] + mTriCount[m]);
    for (let i = 0; i < tri.length; i++)
      c.check(tri[i] < V, () => `${what()}: triangle index ${tri[i]} \u2265 vertex count ${V}`);
    triangles.push(tri);
    c.range(mFirstMask[m], mMaskCount[m], n.maskEntries, () => `${what()} masks`);
    const mk = masksAll.subarray(mFirstMask[m], mFirstMask[m] + mMaskCount[m]);
    masks.push(Int32Array.from(mk).filter((e) => e !== -1));
    for (let k = mFirst[m]; k < mFirst[m] + mCount[m]; k++)
      checkPositions(meshFirstPosition, k, 2 * V, what);
    if (v >= 4) v4Colors(meshColors, mFirst[m], mCount[m], mFirstColor[m], what);
    const flags = mFlags[m];
    blendMode[m] = v >= 6 ? rawBlend[m] : flags & 1 ? 1 : flags & 2 ? 2 : 0;
  }
  if (v >= 5) checkColors(meshColors, "art-mesh");
  for (let i = 0; i < n.meshes && i < n.meshKeyforms; i++) {
    const end = meshFirstPosition[i] + 2 * mVertexCount[i];
    c.check(
      end >= 0 && end <= n.positions,
      () => `art-mesh keyform ${i}: start ${meshFirstPosition[i]} + the ${2 * mVertexCount[i]} position floats of art mesh ${i} ends outside [0, ${n.positions}] (the official check rejects it)`
    );
  }
  for (let i = 0; i < n.warps && i < n.warpKeyforms; i++) {
    const end = warpFirstPosition[i] + 2 * warpPoints[i];
    c.check(
      end >= 0 && end <= n.positions,
      () => `warp keyform ${i}: start ${warpFirstPosition[i]} + the ${2 * warpPoints[i]} position floats of warp ${i} ends outside [0, ${n.positions}] (the official check rejects it)`
    );
  }
  const gIds = s.names("glue.id");
  const gBand = s.i32("glue.band");
  const gFirst = s.i32("glue.firstKeyform");
  const gCount = s.i32("glue.keyformCount");
  const gA = s.i32("glue.meshA");
  const gB = s.i32("glue.meshB");
  const gFirstInfo = s.i32("glue.firstInfo");
  const gInfoCount = s.i32("glue.infoCount");
  const infoWeight = s.f32("glueInfo.weight");
  const infoVertex = s.u16("glueInfo.vertex");
  const vertexA = [];
  const weightA = [];
  const vertexB = [];
  const weightB = [];
  for (let g = 0; g < n.glues; g++) {
    const what = () => `glue ${g} (${gIds[g]})`;
    keyformRange(gBand[g], gFirst[g], gCount[g], n.glueKeyforms, what);
    c.index(gA[g], 0, n.meshes, () => `${what()} art mesh A`);
    c.index(gB[g], 0, n.meshes, () => `${what()} art mesh B`);
    c.range(gFirstInfo[g], gInfoCount[g], n.glueInfos, () => `${what()} glue info`);
    c.check(gInfoCount[g] % 2 === 0, () => `${what()}: odd glue-info count ${gInfoCount[g]}`);
    const pairs = gInfoCount[g] / 2;
    const va = new Uint16Array(pairs);
    const wa = new Float32Array(pairs);
    const vb = new Uint16Array(pairs);
    const wb = new Float32Array(pairs);
    for (let i = 0; i < pairs; i++) {
      const e = gFirstInfo[g] + 2 * i;
      va[i] = infoVertex[e];
      wa[i] = infoWeight[e];
      vb[i] = infoVertex[e + 1];
      wb[i] = infoWeight[e + 1];
      c.check(
        va[i] < mVertexCount[gA[g]],
        () => `${what()}: vertex ${va[i]} of mesh A out of range`
      );
      c.check(
        vb[i] < mVertexCount[gB[g]],
        () => `${what()}: vertex ${vb[i]} of mesh B out of range`
      );
    }
    vertexA.push(va);
    weightA.push(wa);
    vertexB.push(vb);
    weightB.push(wb);
  }
  const oPart = s.i32("offscreen.part");
  const oFirstMask = s.i32("offscreen.firstMask");
  const oMaskCount = s.i32("offscreen.maskCount");
  const oMasks = [];
  for (let o = 0; o < n.offscreens; o++) {
    const what = () => `offscreen ${o}`;
    c.index(oPart[o], 0, n.parts, () => `${what()} owner part`);
    c.check(
      partOffscreen[oPart[o]] === o,
      () => `${what()}: owner part ${oPart[o]} does not point back to it`
    );
    c.range(oFirstMask[o], oMaskCount[o], n.maskEntries, () => `${what()} masks`);
    const mk = masksAll.subarray(oFirstMask[o], oFirstMask[o] + oMaskCount[o]);
    oMasks.push(Int32Array.from(mk).filter((e) => e !== -1));
  }
  for (let p = 0; p < n.parts; p++) {
    const o = partOffscreen[p];
    if (o >= 0) c.check(oPart[o] === p, () => `part ${p}: offscreen ${o} names a different owner`);
  }
  const partOffscreenKeyform = v >= 6 ? Int32Array.from(s.i32("partKeyform.offscreenKeyform")) : new Int32Array(n.partKeyforms).fill(-1);
  const lenientOffscreenKeyforms = options.offscreenKeyformRange === "load";
  for (let k = 0; k < n.partKeyforms; k++) {
    const ok = partOffscreenKeyform[k];
    if (lenientOffscreenKeyforms && !(ok >= -1 && ok < n.offscreenKeyforms)) {
      loadWarnings.push(
        `part keyform ${k}: offscreen keyform ${ok} is not \u22121 or an offscreen keyform; read as \u22121`
      );
      partOffscreenKeyform[k] = -1;
      continue;
    }
    c.index(ok, -1, n.offscreenKeyforms, () => `part keyform ${k} offscreen keyform`);
  }
  const offscreenColors = v >= 6 ? v5Colors("offscreenKeyform.multiplyColor", "offscreenKeyform.screenColor") : noColors(0);
  if (v >= 6) {
    const raw = Int32Array.from(offscreenColors.multiply);
    for (let o = 0; o < n.offscreens; o++) {
      const p = oPart[o];
      const firstOk = partOffscreenKeyform[partFirst[p]];
      if (firstOk < 0) continue;
      for (let j = 0; j < partCount[p]; j++) {
        const ok = partOffscreenKeyform[partFirst[p] + j];
        if (ok < 0) continue;
        offscreenColors.multiply[ok] = raw[firstOk] + j;
        offscreenColors.screen[ok] = raw[firstOk] + j;
      }
    }
    checkColors(offscreenColors, "offscreen");
  }
  const blendShapeTargets = (objectKey, countKey, objects, since) => {
    const out = new Uint8Array(objects);
    if (v < since) return out;
    const obj2 = s.i32(objectKey);
    const cnt = s.i32(countKey);
    for (let t = 0; t < obj2.length; t++)
      if (cnt[t] > 0 && obj2[t] >= 0 && obj2[t] < objects) out[obj2[t]] = 1;
    return out;
  };
  const grpFirst = s.i32("group.firstObject");
  const grpCount = s.i32("group.objectCount");
  const objKind = s.i32("groupObject.kind");
  const objIndex = s.i32("groupObject.index");
  const objNested = s.i32("groupObject.nestedGroup");
  const groupObjects = [];
  c.check(n.groups >= 1 || n.meshes === 0, () => "no draw-order groups");
  for (let i = 0; i < n.groupObjects; i++) {
    const kind2 = objKind[i];
    c.check(kind2 === 0 || kind2 === 1, () => `draw-order object ${i}: unknown kind ${kind2}`);
    c.index(objIndex[i], 0, kind2 === 0 ? n.meshes : n.parts, () => `draw-order object ${i} index`);
    c.index(objNested[i], -1, n.groups, () => `draw-order object ${i} child group`);
  }
  for (let g = 0; g < n.groups; g++) {
    c.range(grpFirst[g], grpCount[g], n.groupObjects, () => `draw-order group ${g} objects`);
    const list = [];
    for (let i = grpFirst[g]; i < grpFirst[g] + grpCount[g]; i++) {
      const kind2 = objKind[i];
      c.check(kind2 === 0 || kind2 === 1, () => `draw-order object ${i}: unknown kind ${kind2}`);
      if (kind2 === 0) {
        c.index(objIndex[i], 0, n.meshes, () => `draw-order object ${i} art mesh`);
        list.push({ kind: 0, index: objIndex[i], nestedGroup: -1 });
      } else {
        c.index(objIndex[i], 0, n.parts, () => `draw-order object ${i} part`);
        c.index(objNested[i], 0, n.groups, () => `draw-order object ${i} nested group`);
        list.push({ kind: 1, index: objIndex[i], nestedGroup: objNested[i] });
      }
    }
    groupObjects.push(list);
  }
  if (n.groups > 0) {
    const meshSeen = new Uint8Array(n.meshes);
    const offscreenSeen = new Uint8Array(n.offscreens);
    const groupState = new Uint8Array(n.groups);
    const visit = (g) => {
      c.check(groupState[g] === 0, () => `draw-order group ${g} is reached twice or forms a cycle`);
      groupState[g] = 1;
      for (const o of groupObjects[g]) {
        if (o.kind === 0) {
          c.check(
            meshSeen[o.index] === 0,
            () => `art mesh ${o.index} appears in more than one draw-order position`
          );
          meshSeen[o.index] = 1;
        } else {
          const off = partOffscreen[o.index];
          if (off >= 0) {
            c.check(offscreenSeen[off] === 0, () => `offscreen ${off} is reached twice`);
            offscreenSeen[off] = 1;
          }
          visit(o.nestedGroup);
        }
      }
      groupState[g] = 2;
    };
    visit(0);
    const totals = s.i32("group.entryCount");
    const total = (g) => {
      let t = 0;
      for (const o of groupObjects[g])
        t += o.kind === 0 ? 1 : (partOffscreen[o.index] >= 0 ? 1 : 0) + total(o.nestedGroup);
      c.check(
        totals[g] === t,
        () => `draw-order group ${g}: total ${totals[g]} in the file, but it holds ${t} entries`
      );
      return t;
    };
    total(0);
    const gMax = s.i32("group.maxDrawOrder");
    const gMin = s.i32("group.minDrawOrder");
    const meshOrder = s.f32("meshKeyform.drawOrder");
    const partOrder = s.f32("partKeyform.drawOrder");
    const meshFirst = s.i32("mesh.firstKeyform");
    const meshCount = s.i32("mesh.keyformCount");
    const partFirstKf = s.i32("part.firstKeyform");
    const partCountKf = s.i32("part.keyformCount");
    const strict = options.drawOrderRange === "reject";
    const meshTarget = blendShapeTargets("meshTarget.mesh", "meshTarget.bindingCount", n.meshes, 4);
    const partTarget = blendShapeTargets("partTarget.part", "partTarget.bindingCount", n.parts, 5);
    for (let g = 0; g < n.groups; g++)
      for (const o of groupObjects[g]) {
        const mesh = o.kind === 0;
        const first = (mesh ? meshFirst : partFirstKf)[o.index];
        const count = (mesh ? meshCount : partCountKf)[o.index];
        const orders = mesh ? meshOrder : partOrder;
        const target2 = (mesh ? meshTarget : partTarget)[o.index] === 1;
        const outside = [];
        for (let k = first; k < first + count; k++) {
          const v2 = orders[k];
          const order = keyformDrawOrder(v2, target2, sections.version);
          if (order >= gMin[g] && order <= gMax[g]) continue;
          const what = () => `${mesh ? `art mesh ${mIds[o.index]}` : `part ${partIds[o.index]}`}: keyform draw order ${v2} is outside the range [${gMin[g]}, ${gMax[g]}] of draw-order group ${g}`;
          if (strict) c.check(false, what);
          outside.push(v2);
        }
        if (outside.length)
          loadWarnings.push(
            `${mesh ? `art mesh ${mIds[o.index]}` : `part ${partIds[o.index]}`}: keyform draw order${outside.length > 1 ? "s" : ""} ${outside.join(", ")} outside the range [${gMin[g]}, ${gMax[g]}] of draw-order group ${g}; drawn by the evaluated value`
          );
      }
    for (let m = 0; m < n.meshes; m++)
      c.check(meshSeen[m] === 1, () => `art mesh ${m} (${mIds[m]}) is in no draw-order group`);
    for (let o = 0; o < n.offscreens; o++)
      c.check(offscreenSeen[o] === 1, () => `offscreen ${o} is in no draw-order group`);
  }
  const bs = {
    warp: [],
    mesh: [],
    part: [],
    rotation: [],
    glue: [],
    offscreen: []
  };
  for (let i = 0; i < n.warps; i++) bs.warp.push([]);
  for (let i = 0; i < n.meshes; i++) bs.mesh.push([]);
  for (let i = 0; i < n.parts; i++) bs.part.push([]);
  for (let i = 0; i < n.rotations; i++) bs.rotation.push([]);
  for (let i = 0; i < n.glues; i++) bs.glue.push([]);
  for (let i = 0; i < n.offscreens; i++) bs.offscreen.push([]);
  if (v >= 4) {
    const bsOwner = new Int32Array(n.bsBindings).fill(-1);
    const pFirstBs = s.i32("parameter.firstBlendShapeBinding");
    const pBsCount = s.i32("parameter.blendShapeBindingCount");
    for (let p = 0; p < n.parameters; p++) {
      c.range(
        pFirstBs[p],
        pBsCount[p],
        n.bsBindings,
        () => `parameter ${p} (${pIds[p]}) blend-shape bindings`
      );
      for (let b = pFirstBs[p]; b < pFirstBs[p] + pBsCount[p]; b++) {
        c.check(bsOwner[b] === -1, () => `blend-shape parameter binding ${b} is owned twice`);
        bsOwner[b] = p;
      }
    }
    const bsFirstKey = s.i32("bsBinding.firstKey");
    const bsKeyCount = s.i32("bsBinding.keyCount");
    const bsBase = s.i32("bsBinding.baseKey");
    const bsKeys = [];
    for (let b = 0; b < n.bsBindings; b++) {
      c.check(
        bsOwner[b] !== -1,
        () => `blend-shape parameter binding ${b} is not owned by any parameter`
      );
      bsKeys.push(
        keysAt(bsFirstKey[b], bsKeyCount[b], () => `blend-shape parameter binding ${b}`)
      );
      c.index(bsBase[b], 0, bsKeyCount[b], () => `blend-shape parameter binding ${b} base key`);
    }
    const conParam = s.i32("constraint.parameter");
    const conFirst = s.i32("constraint.firstValue");
    const conCount = s.i32("constraint.valueCount");
    const cvKey = s.f32("constraintValue.key");
    const cvWeight = s.f32("constraintValue.weight");
    const constraintList = [];
    for (let k = 0; k < n.constraints; k++) {
      const what = () => `blend-shape constraint ${k}`;
      c.index(conParam[k], 0, n.parameters, () => `${what()} parameter`);
      c.range(conFirst[k], conCount[k], n.constraintValues, () => `${what()} values`);
      c.check(conCount[k] >= 1, () => `${what()}: no values`);
      const ks = cvKey.slice(conFirst[k], conFirst[k] + conCount[k]);
      for (let i = 1; i < ks.length; i++)
        c.check(ks[i] > ks[i - 1], () => `${what()}: keys not ascending`);
      constraintList.push({
        parameter: conParam[k],
        keys: ks,
        weights: cvWeight.slice(conFirst[k], conFirst[k] + conCount[k])
      });
    }
    const conIndex = s.i32("constraintIndex");
    for (let e = 0; e < n.constraintEntries; e++)
      c.index(conIndex[e], 0, n.constraints, () => `constraint-index entry ${e}`);
    const kbBinding = s.i32("bsKeyformBinding.binding");
    const kbFirst = s.i32("bsKeyformBinding.firstKeyform");
    const kbCount = s.i32("bsKeyformBinding.keyformCount");
    const kbConFirst = s.i32("bsKeyformBinding.firstConstraintEntry");
    const kbConCount = s.i32("bsKeyformBinding.constraintEntryCount");
    const keyformBinding = (i, keyformTotal, what) => {
      c.index(i, 0, n.bsKeyformBindings, what);
      const b = kbBinding[i];
      c.index(b, 0, n.bsBindings, () => `${what()} blend-shape parameter binding`);
      c.range(kbFirst[i], kbCount[i], keyformTotal, () => `${what()} keyforms`);
      c.check(
        kbCount[i] === bsKeys[b].length,
        () => `${what()}: ${kbCount[i]} keyforms for ${bsKeys[b].length} keys`
      );
      c.range(kbConFirst[i], kbConCount[i], n.constraintEntries, () => `${what()} constraints`);
      const constraints = [];
      for (let e = kbConFirst[i]; e < kbConFirst[i] + kbConCount[i]; e++)
        constraints.push(constraintList[conIndex[e]]);
      return {
        parameter: bsOwner[b],
        keys: bsKeys[b],
        baseKey: bsBase[b],
        firstKeyform: kbFirst[i],
        constraints
      };
    };
    const targets = (targetKey, objectField, count, objectCount, keyformTotal, out, after) => {
      const obj2 = s.i32(`${targetKey}.${objectField}`);
      const first = s.i32(`${targetKey}.firstBinding`);
      const cnt = s.i32(`${targetKey}.bindingCount`);
      for (let t = 0; t < count; t++) {
        const what = () => `${objectField} blend-shape target ${t}`;
        c.index(obj2[t], 0, objectCount, what);
        c.range(first[t], cnt[t], n.bsKeyformBindings, () => `${what()} bindings`);
        for (let i = first[t]; i < first[t] + cnt[t]; i++) {
          const b = keyformBinding(i, keyformTotal, () => `${what()} binding ${i}`);
          after(obj2[t], b, what);
          out[obj2[t]].push(b);
        }
      }
    };
    targets(
      "warpTarget",
      "warp",
      s.count(Count.WarpBlendShapeTargets),
      n.warps,
      n.warpKeyforms,
      bs.warp,
      (w, b, what) => {
        for (let k = b.firstKeyform; k < b.firstKeyform + b.keys.length; k++)
          checkPositions(warpFirstPosition, k, 2 * warpPoints[w], what);
      }
    );
    targets(
      "meshTarget",
      "mesh",
      s.count(Count.ArtMeshBlendShapeTargets),
      n.meshes,
      n.meshKeyforms,
      bs.mesh,
      (m, b, what) => {
        for (let k = b.firstKeyform; k < b.firstKeyform + b.keys.length; k++)
          checkPositions(meshFirstPosition, k, 2 * mVertexCount[m], what);
      }
    );
    if (v >= 5) {
      targets(
        "partTarget",
        "part",
        s.count(Count.PartBlendShapeTargets),
        n.parts,
        n.partKeyforms,
        bs.part,
        () => {
        }
      );
      targets(
        "rotationTarget",
        "rotation",
        s.count(Count.RotationBlendShapeTargets),
        n.rotations,
        n.rotationKeyforms,
        bs.rotation,
        () => {
        }
      );
      targets(
        "glueTarget",
        "glue",
        s.count(Count.GlueBlendShapeTargets),
        n.glues,
        n.glueKeyforms,
        bs.glue,
        () => {
        }
      );
    }
    if (v >= 6)
      targets(
        "offscreenTarget",
        "offscreen",
        s.count(Count.OffscreenBlendShapeTargets),
        n.offscreens,
        n.offscreenKeyforms,
        bs.offscreen,
        () => {
        }
      );
  }
  const rotMirrorX = toU8(s.i32("rotationKeyform.mirrorX"));
  const rotMirrorY = toU8(s.i32("rotationKeyform.mirrorY"));
  if (options.nonFiniteOpacity !== "load")
    for (const [key, what] of [
      ["warpKeyform.opacity", "warp"],
      ["rotationKeyform.opacity", "rotation"],
      ["meshKeyform.opacity", "art-mesh"],
      ["offscreenKeyform.opacity", "offscreen"]
    ]) {
      const values = s.f32(key);
      for (let k = 0; k < values.length; k++)
        c.check(
          Number.isFinite(values[k]),
          () => `${what} keyform ${k} opacity is ${values[k]} (not finite)`
        );
    }
  return {
    loadWarnings,
    version: v,
    bigEndian: sections.bigEndian,
    canvas: sections.canvas,
    parameters: {
      ids: pIds,
      min: pMin,
      max: pMax,
      defaults: s.f32("parameter.default"),
      repeat: toU8(s.i32("parameter.repeat")),
      type: pType,
      keyLists,
      decimals: Int32Array.from(pDecimals)
    },
    bindings: {
      parameter: bindingParameter,
      keys: bindingKeys,
      epsilon: Float32Array.from(
        bindingParameter,
        (p) => p >= 0 ? keyTolerance(pDecimals[p]) : KEY_EPSILON
      )
    },
    bands,
    parts: {
      ids: partIds,
      band: partBand,
      firstKeyform: partFirst,
      initialOpacity: partInitial,
      enabled: partEnabled,
      parent: partParent,
      offscreen: partOffscreen
    },
    deformers: {
      ids: dIds,
      band: dBand,
      enabled: dEnabled,
      part: dPart,
      parent: dParent,
      kind: dKindU8,
      kindIndex: dKindIndex
    },
    warps: {
      band: warpBand,
      firstKeyform: warpFirst,
      rows: warpRows,
      columns: warpCols,
      bilinear: warpBilinear
    },
    rotations: { band: rotBand, firstKeyform: rotFirst, baseAngle: s.f32("rotation.baseAngle") },
    meshes: {
      ids: mIds,
      band: mBand,
      firstKeyform: mFirst,
      enabled: toU8(s.i32("mesh.enabled")),
      part: mPart,
      deformer: mDeformer,
      texture: mTexture,
      flags: mFlags,
      blendMode,
      vertexCount: mVertexCount,
      uvs,
      triangles,
      masks
    },
    glues: {
      ids: gIds,
      band: gBand,
      firstKeyform: gFirst,
      meshA: gA,
      meshB: gB,
      firstInfo: gFirstInfo,
      vertexA,
      weightA,
      vertexB,
      weightB
    },
    groups: {
      objects: groupObjects,
      minDrawOrder: s.i32("group.minDrawOrder"),
      maxDrawOrder: s.i32("group.maxDrawOrder"),
      entryCount: s.i32("group.entryCount")
    },
    offscreens: {
      part: oPart,
      flags: s.u8("offscreen.flags"),
      blendMode: s.i32("offscreen.blendMode"),
      masks: oMasks
    },
    keyforms: {
      partDrawOrder: s.f32("partKeyform.drawOrder"),
      partOffscreenKeyform,
      warpOpacity: s.f32("warpKeyform.opacity"),
      warpFirstPosition,
      warpColors,
      rotationOpacity: s.f32("rotationKeyform.opacity"),
      rotationAngle: s.f32("rotationKeyform.angle"),
      rotationOriginX: s.f32("rotationKeyform.originX"),
      rotationOriginY: s.f32("rotationKeyform.originY"),
      rotationScale: s.f32("rotationKeyform.scale"),
      rotationMirrorX: rotMirrorX,
      rotationMirrorY: rotMirrorY,
      rotationColors: rotColors,
      meshOpacity: s.f32("meshKeyform.opacity"),
      meshDrawOrder: s.f32("meshKeyform.drawOrder"),
      meshFirstPosition,
      meshColors,
      offscreenOpacity: s.f32("offscreenKeyform.opacity"),
      offscreenColors,
      glueIntensity: s.f32("glueKeyform.intensity")
    },
    positions: s.f32("positions"),
    multiplyColors,
    screenColors,
    blendShapes: bs
  };
}

// src/core/moc/structure.ts
var Report = class {
  constructor(strict) {
    this.strict = strict;
  }
  list = [];
  error(level, code, kind2, message, index, field) {
    if (level === "official" || this.strict)
      this.list.push({
        code,
        severity: "error",
        kind: kind2,
        ...index !== void 0 ? { index } : {},
        ...field !== void 0 ? { field } : {},
        message
      });
  }
  warn(code, kind2, message, index, field) {
    if (this.strict)
      this.list.push({
        code,
        severity: "warning",
        kind: kind2,
        ...index !== void 0 ? { index } : {},
        ...field !== void 0 ? { field } : {},
        message
      });
  }
  get errors() {
    return this.list.filter((d) => d.severity === "error").length;
  }
};
function checkStructure(d, v, r) {
  const ids = (kind2, i) => {
    const id = d[kind2].ids[i];
    return id !== void 0 ? ` (${id})` : "";
  };
  const name2 = (kind2, i) => kind2 === "parts" || kind2 === "deformers" || kind2 === "artMeshes" || kind2 === "parameters" || kind2 === "glues" ? `${kind2}[${i}]${ids(kind2, i)}` : `${kind2}[${i}]`;
  const isIndex = (x, lo, hi) => Number.isInteger(x) && x >= lo && x < hi;
  const index = (level, kind2, i, field, value, lo, hi, target2) => {
    if (isIndex(value, lo, hi)) return true;
    r.error(
      level,
      "index-out-of-range",
      kind2,
      `${name2(kind2, i)}${field ? `.${field}` : ""} = ${value} is out of range [${lo}, ${hi}) of ${target2}`,
      i,
      field
    );
    return false;
  };
  const range = (level, kind2, i, field, first, count, total, target2) => {
    if (count < 0) {
      r.error(
        level,
        "negative-count",
        kind2,
        `${name2(kind2, i)}: negative count ${count} for ${target2}`,
        i,
        field
      );
      return false;
    }
    if (count === 0) return true;
    if (first >= 0 && first + count <= total) return true;
    r.error(
      level,
      "range-out-of-bounds",
      kind2,
      `${name2(kind2, i)}.${field}: [${first}, ${first + count}) is out of bounds of ${target2} (0\u2026${total})`,
      i,
      field
    );
    return false;
  };
  const n = {
    parts: d.parts.ids.length,
    deformers: d.deformers.ids.length,
    warps: d.warpDeformers.band.length,
    rotations: d.rotationDeformers.band.length,
    meshes: d.artMeshes.ids.length,
    parameters: d.parameters.ids.length,
    partKeyforms: d.partKeyforms.drawOrder.length,
    warpKeyforms: d.warpKeyforms.opacity.length,
    rotationKeyforms: d.rotationKeyforms.opacity.length,
    meshKeyforms: d.artMeshKeyforms.opacity.length,
    positions: d.keyformPositions.length,
    bindingEntries: d.bindingIndices.length,
    bands: d.bands.firstEntry.length,
    bindings: d.parameterBindings.firstKey.length,
    keys: d.keys.length,
    uvs: d.uvs.length,
    triangles: d.triangleIndices.length,
    masks: d.maskEntries.length,
    groups: d.drawOrderGroups.firstObject.length,
    groupObjects: d.drawOrderGroupObjects.kind.length,
    glues: d.glues.ids.length,
    glueInfo: d.glueInfo.weight.length,
    glueKeyforms: d.glueKeyforms.intensity.length,
    multiplyColors: d.multiplyColors?.r.length ?? 0,
    screenColors: d.screenColors?.r.length ?? 0,
    offscreens: d.offscreens?.part.length ?? 0,
    offscreenKeyforms: d.offscreenKeyforms?.opacity.length ?? 0
  };
  if (!(d.canvas.pixelsPerUnit > 0))
    r.warn(
      "canvas",
      "canvas",
      `canvas.pixelsPerUnit = ${d.canvas.pixelsPerUnit} is not positive`,
      void 0,
      "pixelsPerUnit"
    );
  const flags = (kind2, field, values) => {
    for (let i = 0; i < values.length; i++)
      if (values[i] !== 0 && values[i] !== 1)
        r.error(
          "official",
          "flag-value",
          kind2,
          `${name2(kind2, i)}.${field} = ${values[i]}, but a flag is 0 or 1`,
          i,
          field
        );
  };
  flags("parts", "initiallyVisible", d.parts.initiallyVisible);
  flags("parts", "enabled", d.parts.enabled);
  flags("deformers", "visible", d.deformers.visible);
  flags("deformers", "enabled", d.deformers.enabled);
  flags("artMeshes", "visible", d.artMeshes.visible);
  flags("artMeshes", "enabled", d.artMeshes.enabled);
  flags("parameters", "repeat", d.parameters.repeat);
  const keys = d.keys;
  const bindingKeyCount = new Int32Array(n.bindings).fill(-1);
  const keysOk = (kind2, i, firstField, first, count) => {
    if (!range("strict", kind2, i, firstField, first, count, n.keys, "keys")) return false;
    for (let k = first + 1; k < first + count; k++)
      if (!(keys[k] > keys[k - 1])) {
        r.error(
          "strict",
          "keys-unsorted",
          kind2,
          `${name2(kind2, i)}: keys are not strictly ascending (${keys[k - 1]} then ${keys[k]})`,
          i,
          firstField
        );
        return false;
      }
    return true;
  };
  for (let b = 0; b < n.bindings; b++) {
    const first = d.parameterBindings.firstKey[b];
    const count = d.parameterBindings.keyCount[b];
    if (count === 0) {
      r.error(
        "strict",
        "no-keys",
        "parameterBindings",
        `parameterBindings[${b}]: has no keys`,
        b,
        "keyCount"
      );
      continue;
    }
    if (keysOk("parameterBindings", b, "firstKey", first, count)) bindingKeyCount[b] = count;
  }
  const bindingOwner = new Int32Array(n.bindings).fill(-1);
  for (let p = 0; p < n.parameters; p++) {
    const min = d.parameters.min[p];
    const max = d.parameters.max[p];
    const def = d.parameters.defaultValue[p];
    if (min > max)
      r.error(
        "strict",
        "min-above-max",
        "parameters",
        `${name2("parameters", p)}: min ${min} > max ${max}`,
        p,
        "min"
      );
    else if (def < min || def > max)
      r.warn(
        "default-outside-range",
        "parameters",
        `${name2("parameters", p)}: default ${def} is outside [${min}, ${max}]`,
        p,
        "defaultValue"
      );
    if (d.parameters.decimals[p] < 0)
      r.error(
        "official",
        "value-range",
        "parameters",
        `${name2("parameters", p)}.decimals = ${d.parameters.decimals[p]} is negative (S6)`,
        p,
        "decimals"
      );
    const first = d.parameters.firstBinding[p];
    const count = d.parameters.bindingCount[p];
    if (range(
      "strict",
      "parameters",
      p,
      "firstBinding",
      first,
      count,
      n.bindings,
      "parameterBindings"
    ))
      for (let b = first; b < first + count; b++) {
        if (bindingOwner[b] !== -1)
          r.error(
            "strict",
            "binding-ownership",
            "parameterBindings",
            `parameterBindings[${b}] is owned by parameters ${bindingOwner[b]} and ${p}`,
            b
          );
        else bindingOwner[b] = p;
      }
    if (v >= 4) {
      const t = d.parameters.type[p];
      if (t !== 0 && t !== 1)
        r.error(
          "strict",
          "parameter-type",
          "parameters",
          `${name2("parameters", p)}.type = ${t} (0 = normal, 1 = blend shape)`,
          p,
          "type"
        );
      range(
        "strict",
        "parameters",
        p,
        "firstKey",
        d.parameters.firstKey[p],
        d.parameters.keyCount[p],
        n.keys,
        "keys"
      );
    }
  }
  for (let b = 0; b < n.bindings; b++)
    if (bindingOwner[b] === -1)
      r.error(
        "strict",
        "binding-ownership",
        "parameterBindings",
        `parameterBindings[${b}] is owned by no parameter`,
        b
      );
  for (let e = 0; e < n.bindingEntries; e++)
    index(
      "official",
      "bindingIndices",
      e,
      void 0,
      d.bindingIndices[e],
      0,
      n.bindings,
      "parameterBindings"
    );
  const bandKeyforms = new Float64Array(n.bands).fill(-1);
  for (let b = 0; b < n.bands; b++) {
    const first = d.bands.firstEntry[b];
    const count = d.bands.entryCount[b];
    if (!range("strict", "bands", b, "firstEntry", first, count, n.bindingEntries, "bindingIndices"))
      continue;
    let size = 1;
    let ok = true;
    for (let j = first; j < first + count; j++) {
      const binding = d.bindingIndices[j];
      const keyCount = isIndex(binding, 0, n.bindings) ? bindingKeyCount[binding] : -1;
      if (keyCount < 0) {
        ok = false;
        break;
      }
      size *= keyCount;
    }
    if (!ok) continue;
    if (size > 2147483647) {
      r.error(
        "strict",
        "band-overflow",
        "bands",
        `bands[${b}]: keyform count ${size} overflows`,
        b
      );
      continue;
    }
    bandKeyforms[b] = size;
  }
  const keyforms = (kind2, i, band, first, count, total, target2) => {
    const bandOk = index("official", kind2, i, "band", band, 0, n.bands, "bands");
    const rangeOk = range("strict", kind2, i, "firstKeyform", first, count, total, target2);
    if (bandOk && bandKeyforms[band] >= 0 && count !== bandKeyforms[band])
      r.error(
        "strict",
        "keyform-count",
        kind2,
        `${name2(kind2, i)}: ${count} keyforms, but its band's bindings need ${bandKeyforms[band]}`,
        i,
        "keyformCount"
      );
    return rangeOk;
  };
  const colorsN = Math.min(n.multiplyColors, n.screenColors);
  const normalOwner = (count) => new Int32Array(count).fill(-1);
  const warpNormal = normalOwner(n.warpKeyforms);
  const rotationNormal = normalOwner(n.rotationKeyforms);
  const meshNormal = normalOwner(n.meshKeyforms);
  const colors = (kind2, i, first, count, firstColor, keyformKind, owner) => {
    const end = Math.min(owner.length, first + count);
    for (let k = Math.max(0, first); k < end; k++) owner[k] = i;
    if (v < 4 || !firstColor) return;
    const fc = firstColor[i];
    if (fc < 0)
      r.error(
        "official",
        "index-out-of-range",
        kind2,
        `${name2(kind2, i)}.firstColor = ${fc} is negative`,
        i,
        "firstColor"
      );
    else range("official", kind2, i, "firstColor", fc, count, colorsN, "the color entries");
    if (v < 5) return;
    const kf = d[keyformKind];
    for (let p = 0; p < count; p++) {
      const k = first + p;
      if (k < 0 || k >= kf.opacity.length) break;
      const m = kf.multiplyColor[k];
      const s = kf.screenColor[k];
      if (m !== fc + p || s !== fc + p)
        r.warn(
          "color-index",
          keyformKind,
          `${keyformKind}[${k}]: color indices ${m}/${s}, but the runtime uses ${name2(kind2, i)}'s first color entry + ${p} = ${fc + p} for both (C5)`,
          k,
          "multiplyColor"
        );
    }
  };
  const keyformColorIndices = (keyformKind) => {
    if (v < 5) return;
    const kf = d[keyformKind];
    for (const [field, N] of [
      ["multiplyColor", n.multiplyColors],
      ["screenColor", n.screenColors]
    ]) {
      const values = kf[field];
      for (let k = 0; k < values.length; k++) {
        const x = values[k];
        if (x >= 0 && x < N) continue;
        r.error(
          x === N ? "strict" : "official",
          "index-out-of-range",
          keyformKind,
          `${keyformKind}[${k}].${field} = ${x} is out of range [0, ${N}) of the color entries${x === N ? " (the official check accepts N)" : ""}`,
          k,
          field
        );
      }
    }
  };
  const partOffscreen = d.parts.offscreen ?? new Int32Array(n.parts).fill(-1);
  for (let p = 0; p < n.parts; p++) {
    const parent = d.parts.parent[p];
    if (index("official", "parts", p, "parent", parent, -1, n.parts, "parts") && !(parent < p))
      r.error(
        "strict",
        "parent-order",
        "parts",
        `${name2("parts", p)}.parent = ${parent} must be -1 or an earlier part`,
        p,
        "parent"
      );
    keyforms(
      "parts",
      p,
      d.parts.band[p],
      d.parts.firstKeyform[p],
      d.parts.keyformCount[p],
      n.partKeyforms,
      "partKeyforms"
    );
    if (v >= 6)
      index("strict", "parts", p, "offscreen", partOffscreen[p], -1, n.offscreens, "offscreens");
  }
  for (let i = 0; i < n.deformers; i++) {
    const kind2 = d.deformers.kind[i];
    if (kind2 !== 0 && kind2 !== 1)
      r.error(
        "official",
        "kind",
        "deformers",
        `${name2("deformers", i)}.kind = ${kind2} (0 = warp, 1 = rotation)`,
        i,
        "kind"
      );
    else
      index(
        "official",
        "deformers",
        i,
        "kindIndex",
        d.deformers.kindIndex[i],
        0,
        kind2 === 0 ? n.warps : n.rotations,
        kind2 === 0 ? "warpDeformers" : "rotationDeformers"
      );
    index("official", "deformers", i, "part", d.deformers.part[i], -1, n.parts, "parts");
    const parent = d.deformers.parent[i];
    if (index("official", "deformers", i, "parent", parent, -1, n.deformers, "deformers") && !(parent < i))
      r.error(
        "strict",
        "parent-order",
        "deformers",
        `${name2("deformers", i)}.parent = ${parent} must be -1 or an earlier deformer`,
        i,
        "parent"
      );
    const band = d.deformers.band[i];
    if (index("official", "deformers", i, "band", band, 0, n.bands, "bands")) {
      const k = d.deformers.kindIndex[i];
      const own = kind2 === 0 && isIndex(k, 0, n.warps) ? d.warpDeformers.band[k] : kind2 === 1 && isIndex(k, 0, n.rotations) ? d.rotationDeformers.band[k] : band;
      if (own !== band)
        r.warn(
          "band-mismatch",
          "deformers",
          `${name2("deformers", i)}.band = ${band}, but its ${kind2 === 0 ? "warp" : "rotation"} record has band ${own}, which is the one evaluated`,
          i,
          "band"
        );
    }
  }
  const positionRuns = [];
  for (let w = 0; w < n.warps; w++) {
    const R = d.warpDeformers.rows[w];
    const C = d.warpDeformers.columns[w];
    const points = d.warpDeformers.pointCount[w];
    if (!(R >= 1 && C >= 1))
      r.error(
        "strict",
        "grid-size",
        "warpDeformers",
        `warpDeformers[${w}]: grid of ${R}\xD7${C} cells`,
        w,
        "rows"
      );
    if (points !== (R + 1) * (C + 1))
      r.error(
        "official",
        "grid-points",
        "warpDeformers",
        `warpDeformers[${w}]: ${points} grid points, but (rows+1)(columns+1) = ${(R + 1) * (C + 1)}`,
        w,
        "pointCount"
      );
    const first = d.warpDeformers.firstKeyform[w];
    const count = d.warpDeformers.keyformCount[w];
    if (keyforms(
      "warpDeformers",
      w,
      d.warpDeformers.band[w],
      first,
      count,
      n.warpKeyforms,
      "warpKeyforms"
    ))
      for (let k = first; k < first + count; k++)
        positionRuns.push({
          kind: "warpDeformers",
          i: w,
          keyform: "warpKeyforms",
          k,
          floats: 2 * points
        });
    colors(
      "warpDeformers",
      w,
      first,
      count,
      d.warpDeformers.firstColor,
      "warpKeyforms",
      warpNormal
    );
  }
  for (let i = 0; i < n.rotations; i++) {
    const first = d.rotationDeformers.firstKeyform[i];
    const count = d.rotationDeformers.keyformCount[i];
    keyforms(
      "rotationDeformers",
      i,
      d.rotationDeformers.band[i],
      first,
      count,
      n.rotationKeyforms,
      "rotationKeyforms"
    );
    colors(
      "rotationDeformers",
      i,
      first,
      count,
      d.rotationDeformers.firstColor,
      "rotationKeyforms",
      rotationNormal
    );
  }
  const meshes = d.artMeshes;
  const maskEntries = (kind2, i, first, count) => {
    range("strict", kind2, i, "firstMask", first, count, n.masks, "maskEntries");
  };
  for (let e = 0; e < n.masks; e++) {
    const m = d.maskEntries[e];
    if (!isIndex(m, -1, n.meshes))
      r.error(
        "official",
        "index-out-of-range",
        "maskEntries",
        `maskEntries[${e}] = ${m} is not an art mesh (\u22121 or 0\u2026${n.meshes - 1})`,
        e
      );
  }
  for (let m = 0; m < n.meshes; m++) {
    const V = meshes.vertexCount[m];
    if (V < 0)
      r.error(
        "strict",
        "value-range",
        "artMeshes",
        `${name2("artMeshes", m)}: negative vertex count ${V}`,
        m,
        "vertexCount"
      );
    const first = meshes.firstKeyform[m];
    const count = meshes.keyformCount[m];
    if (keyforms("artMeshes", m, meshes.band[m], first, count, n.meshKeyforms, "artMeshKeyforms") && V >= 0)
      for (let k = first; k < first + count; k++)
        positionRuns.push({
          kind: "artMeshes",
          i: m,
          keyform: "artMeshKeyforms",
          k,
          floats: 2 * V
        });
    index("strict", "artMeshes", m, "part", meshes.part[m], -1, n.parts, "parts");
    index(
      "official",
      "artMeshes",
      m,
      "deformer",
      meshes.deformer[m],
      -1,
      n.deformers,
      "deformers"
    );
    if (meshes.texture[m] < 0)
      r.error(
        "official",
        "texture-negative",
        "artMeshes",
        `${name2("artMeshes", m)}.texture = ${meshes.texture[m]} is negative`,
        m,
        "texture"
      );
    range(
      "official",
      "artMeshes",
      m,
      "firstUv",
      meshes.firstUv[m],
      2 * Math.max(V, 0),
      n.uvs,
      "uvs"
    );
    const tFirst = meshes.firstTriangleIndex[m];
    const tCount = meshes.triangleIndexCount[m];
    if (range(
      "strict",
      "artMeshes",
      m,
      "firstTriangleIndex",
      tFirst,
      tCount,
      n.triangles,
      "triangleIndices"
    )) {
      if (tCount % 3 !== 0)
        r.error(
          "strict",
          "triangle-count",
          "artMeshes",
          `${name2("artMeshes", m)}: ${tCount} triangle indices, not a multiple of 3`,
          m,
          "triangleIndexCount"
        );
      for (let t = tFirst; t < tFirst + tCount; t++)
        if (d.triangleIndices[t] >= V) {
          r.error(
            "strict",
            "triangle-index",
            "artMeshes",
            `${name2("artMeshes", m)}: triangle index ${d.triangleIndices[t]} \u2265 vertex count ${V}`,
            m,
            "firstTriangleIndex"
          );
          break;
        }
    }
    maskEntries("artMeshes", m, meshes.firstMask[m], meshes.maskCount[m]);
    colors("artMeshes", m, first, count, meshes.firstColor, "artMeshKeyforms", meshNormal);
  }
  keyformColorIndices("warpKeyforms");
  keyformColorIndices("rotationKeyforms");
  keyformColorIndices("artMeshKeyforms");
  for (let g = 0; g < n.glues; g++) {
    const gl = d.glues;
    keyforms(
      "glues",
      g,
      gl.band[g],
      gl.firstKeyform[g],
      gl.keyformCount[g],
      n.glueKeyforms,
      "glueKeyforms"
    );
    const aOk = index("strict", "glues", g, "artMeshA", gl.artMeshA[g], 0, n.meshes, "artMeshes");
    const bOk = index("strict", "glues", g, "artMeshB", gl.artMeshB[g], 0, n.meshes, "artMeshes");
    const first = gl.firstInfo[g];
    const count = gl.infoCount[g];
    if (!range("strict", "glues", g, "firstInfo", first, count, n.glueInfo, "glueInfo")) continue;
    if (count % 2 !== 0) {
      r.error(
        "strict",
        "glue-pairs",
        "glues",
        `${name2("glues", g)}: odd glue-info count ${count} (2 per vertex pair)`,
        g,
        "infoCount"
      );
      continue;
    }
    for (let e = first; e < first + count; e += 2) {
      if (aOk && d.glueInfo.vertex[e] >= meshes.vertexCount[gl.artMeshA[g]])
        r.error(
          "strict",
          "index-out-of-range",
          "glueInfo",
          `glueInfo[${e}].vertex = ${d.glueInfo.vertex[e]} is not a vertex of art mesh A of ${name2("glues", g)}`,
          e,
          "vertex"
        );
      if (bOk && d.glueInfo.vertex[e + 1] >= meshes.vertexCount[gl.artMeshB[g]])
        r.error(
          "strict",
          "index-out-of-range",
          "glueInfo",
          `glueInfo[${e + 1}].vertex = ${d.glueInfo.vertex[e + 1]} is not a vertex of art mesh B of ${name2("glues", g)}`,
          e + 1,
          "vertex"
        );
    }
  }
  const partOffscreenKeyform = d.partKeyforms.offscreenKeyform ?? new Int32Array(n.partKeyforms).fill(-1);
  if (v >= 6 && d.offscreens && d.offscreenKeyforms) {
    const o = d.offscreens;
    for (let i = 0; i < n.offscreens; i++) {
      if (index("strict", "offscreens", i, "part", o.part[i], 0, n.parts, "parts") && partOffscreen[o.part[i]] !== i)
        r.error(
          "strict",
          "offscreen-link",
          "offscreens",
          `offscreens[${i}]: its part ${o.part[i]} does not point back to it`,
          i,
          "part"
        );
      maskEntries("offscreens", i, o.firstMask[i], o.maskCount[i]);
    }
    for (let p = 0; p < n.parts; p++) {
      const off = partOffscreen[p];
      if (isIndex(off, 0, n.offscreens) && o.part[off] !== p)
        r.error(
          "strict",
          "offscreen-link",
          "parts",
          `${name2("parts", p)}.offscreen = ${off}, but that offscreen names part ${o.part[off]}`,
          p,
          "offscreen"
        );
    }
    for (let k = 0; k < n.partKeyforms; k++)
      index(
        "official",
        "partKeyforms",
        k,
        "offscreenKeyform",
        partOffscreenKeyform[k],
        -1,
        n.offscreenKeyforms,
        "offscreenKeyforms"
      );
    const okColors = Int32Array.from(d.offscreenKeyforms.multiplyColor);
    const okScreen = Int32Array.from(d.offscreenKeyforms.screenColor);
    for (let p = 0; p < n.parts; p++) {
      if (partOffscreen[p] < 0) continue;
      const first = d.parts.firstKeyform[p];
      const count = d.parts.keyformCount[p];
      if (!(first >= 0 && first + count <= n.partKeyforms)) continue;
      const base = partOffscreenKeyform[first];
      for (let j = 0; j < count; j++) {
        const ok = partOffscreenKeyform[first + j];
        if (isIndex(ok, 0, n.offscreenKeyforms) && isIndex(base, 0, n.offscreenKeyforms)) {
          okColors[ok] = d.offscreenKeyforms.multiplyColor[base] + j;
          okScreen[ok] = d.offscreenKeyforms.multiplyColor[base] + j;
        }
      }
    }
    for (let k = 0; k < n.offscreenKeyforms; k++) {
      index(
        "strict",
        "offscreenKeyforms",
        k,
        "multiplyColor",
        okColors[k],
        0,
        n.multiplyColors,
        "multiplyColors"
      );
      index(
        "strict",
        "offscreenKeyforms",
        k,
        "screenColor",
        okScreen[k],
        0,
        n.screenColors,
        "screenColors"
      );
    }
  }
  const blendShapeTargets = (t, objects) => {
    const out = new Uint8Array(objects);
    if (t) {
      for (let i = 0; i < t.object.length; i++)
        if (t.bindingCount[i] > 0 && isIndex(t.object[i], 0, objects)) out[t.object[i]] = 1;
    }
    return out;
  };
  const meshTarget = blendShapeTargets(d.artMeshBlendShapeTargets, n.meshes);
  const partTarget = blendShapeTargets(d.partBlendShapeTargets, n.parts);
  const groups = d.drawOrderGroups;
  const objs = d.drawOrderGroupObjects;
  for (let i = 0; i < n.groupObjects; i++) {
    const kind2 = objs.kind[i];
    if (kind2 !== 0 && kind2 !== 1)
      r.error(
        "official",
        "kind",
        "drawOrderGroupObjects",
        `drawOrderGroupObjects[${i}].kind = ${kind2} (0 = art mesh, 1 = part)`,
        i,
        "kind"
      );
    else
      index(
        "official",
        "drawOrderGroupObjects",
        i,
        "index",
        objs.index[i],
        0,
        kind2 === 0 ? n.meshes : n.parts,
        kind2 === 0 ? "artMeshes" : "parts"
      );
    index(
      "official",
      "drawOrderGroupObjects",
      i,
      "nestedGroup",
      objs.nestedGroup[i],
      -1,
      n.groups,
      "drawOrderGroups"
    );
  }
  if (n.groups === 0 && n.meshes > 0)
    r.error(
      "strict",
      "group-structure",
      "drawOrderGroups",
      "there are art meshes but no draw-order groups"
    );
  const groupOk = new Uint8Array(n.groups);
  for (let g = 0; g < n.groups; g++) {
    const first = groups.firstObject[g];
    const count = groups.objectCount[g];
    if (!range(
      "strict",
      "drawOrderGroups",
      g,
      "firstObject",
      first,
      count,
      n.groupObjects,
      "drawOrderGroupObjects"
    ))
      continue;
    let ok = true;
    for (let i = first; i < first + count; i++) {
      const kind2 = objs.kind[i];
      if (kind2 === 0) ok &&= isIndex(objs.index[i], 0, n.meshes);
      else if (kind2 === 1) {
        ok &&= isIndex(objs.index[i], 0, n.parts);
        if (!index(
          "strict",
          "drawOrderGroupObjects",
          i,
          "nestedGroup",
          objs.nestedGroup[i],
          0,
          n.groups,
          "drawOrderGroups"
        ))
          ok = false;
      } else ok = false;
    }
    groupOk[g] = ok ? 1 : 0;
  }
  if (n.groups > 0 && groupOk.every((x) => x === 1)) {
    const meshSeen = new Uint8Array(n.meshes);
    const offscreenSeen = new Uint8Array(n.offscreens);
    const state = new Uint8Array(n.groups);
    const totals = new Float64Array(n.groups).fill(-1);
    let broken = false;
    const visit = (g) => {
      if (state[g] !== 0) {
        r.error(
          "strict",
          "group-structure",
          "drawOrderGroups",
          `drawOrderGroups[${g}] is reached twice or forms a cycle`,
          g
        );
        broken = true;
        return 0;
      }
      state[g] = 1;
      let total = 0;
      for (let i = groups.firstObject[g]; i < groups.firstObject[g] + groups.objectCount[g]; i++) {
        const idx = objs.index[i];
        if (objs.kind[i] === 0) {
          if (meshSeen[idx])
            r.error(
              "strict",
              "group-structure",
              "artMeshes",
              `${name2("artMeshes", idx)} appears in more than one draw-order position`,
              idx
            );
          meshSeen[idx] = 1;
          total += 1;
        } else {
          const off = partOffscreen[idx];
          if (isIndex(off, 0, n.offscreens)) {
            if (offscreenSeen[off])
              r.error(
                "strict",
                "group-structure",
                "offscreens",
                `offscreens[${off}] is reached twice`,
                off
              );
            offscreenSeen[off] = 1;
            total += 1;
          }
          if (broken) return total;
          total += visit(objs.nestedGroup[i]);
        }
      }
      state[g] = 2;
      totals[g] = total;
      return total;
    };
    visit(0);
    if (!broken) {
      for (let g = 0; g < n.groups; g++)
        if (state[g] === 2 && groups.entryCount[g] !== totals[g])
          r.error(
            "strict",
            "group-total",
            "drawOrderGroups",
            `drawOrderGroups[${g}].entryCount = ${groups.entryCount[g]}, but the group holds ${totals[g]} render-order entries (C6)`,
            g,
            "entryCount"
          );
      for (let m = 0; m < n.meshes; m++)
        if (!meshSeen[m])
          r.error(
            "strict",
            "group-structure",
            "artMeshes",
            `${name2("artMeshes", m)} is in no draw-order group`,
            m
          );
      for (let o = 0; o < n.offscreens; o++)
        if (!offscreenSeen[o])
          r.error(
            "strict",
            "group-structure",
            "offscreens",
            `offscreens[${o}] is in no draw-order group`,
            o
          );
      for (let g = 0; g < n.groups; g++) {
        if (state[g] !== 2) continue;
        for (let i = groups.firstObject[g]; i < groups.firstObject[g] + groups.objectCount[g]; i++) {
          const mesh = objs.kind[i] === 0;
          const idx = objs.index[i];
          const kind2 = mesh ? "artMeshes" : "parts";
          const first = (mesh ? meshes.firstKeyform : d.parts.firstKeyform)[idx];
          const count = (mesh ? meshes.keyformCount : d.parts.keyformCount)[idx];
          const orders = mesh ? d.artMeshKeyforms.drawOrder : d.partKeyforms.drawOrder;
          if (!(first >= 0 && first + count <= orders.length)) continue;
          const target2 = (mesh ? meshTarget : partTarget)[idx] === 1;
          const outside = [];
          for (let k = first; k < first + count; k++) {
            const o = orders[k];
            const order = keyformDrawOrder(o, target2, v);
            if (!(order >= groups.minDrawOrder[g] && order <= groups.maxDrawOrder[g]))
              outside.push(o);
          }
          if (outside.length)
            r.warn(
              "draw-order-range",
              kind2,
              `${name2(kind2, idx)}: keyform draw order${outside.length > 1 ? "s" : ""} ${outside.join(", ")} outside the range [${groups.minDrawOrder[g]}, ${groups.maxDrawOrder[g]}] of drawOrderGroups[${g}] (drawn by the evaluated value)`,
              idx
            );
        }
      }
    }
  }
  if (v >= 4) {
    const bsp = d.blendShapeParameterBindings;
    const nBs = bsp.firstKey.length;
    const bsOwner = new Int32Array(nBs).fill(-1);
    for (let p = 0; p < n.parameters; p++) {
      const first = d.parameters.firstBlendShapeBinding[p];
      const count = d.parameters.blendShapeBindingCount[p];
      if (!range(
        "strict",
        "parameters",
        p,
        "firstBlendShapeBinding",
        first,
        count,
        nBs,
        "blendShapeParameterBindings"
      ))
        continue;
      for (let b = first; b < first + count; b++) {
        if (bsOwner[b] !== -1)
          r.error(
            "strict",
            "binding-ownership",
            "blendShapeParameterBindings",
            `blendShapeParameterBindings[${b}] is owned by parameters ${bsOwner[b]} and ${p}`,
            b
          );
        else bsOwner[b] = p;
      }
    }
    const bsKeyCount = new Int32Array(nBs).fill(-1);
    for (let b = 0; b < nBs; b++) {
      if (bsOwner[b] === -1)
        r.error(
          "strict",
          "binding-ownership",
          "blendShapeParameterBindings",
          `blendShapeParameterBindings[${b}] is owned by no parameter`,
          b
        );
      const count = bsp.keyCount[b];
      if (count === 0) {
        r.error(
          "strict",
          "no-keys",
          "blendShapeParameterBindings",
          `blendShapeParameterBindings[${b}]: has no keys`,
          b,
          "keyCount"
        );
        continue;
      }
      if (!keysOk("blendShapeParameterBindings", b, "firstKey", bsp.firstKey[b], count)) continue;
      bsKeyCount[b] = count;
      index(
        "strict",
        "blendShapeParameterBindings",
        b,
        "baseKey",
        bsp.baseKey[b],
        0,
        count,
        "its keys"
      );
    }
    const con = d.blendShapeConstraints;
    const nCon = con.parameter.length;
    const values = d.blendShapeConstraintValues;
    for (let c = 0; c < nCon; c++) {
      index(
        "strict",
        "blendShapeConstraints",
        c,
        "parameter",
        con.parameter[c],
        0,
        n.parameters,
        "parameters"
      );
      const first = con.firstValue[c];
      const count = con.valueCount[c];
      if (!range(
        "strict",
        "blendShapeConstraints",
        c,
        "firstValue",
        first,
        count,
        values.key.length,
        "blendShapeConstraintValues"
      ))
        continue;
      if (count < 1) {
        r.error(
          "strict",
          "no-keys",
          "blendShapeConstraints",
          `blendShapeConstraints[${c}]: no values`,
          c,
          "valueCount"
        );
        continue;
      }
      for (let k = first + 1; k < first + count; k++)
        if (!(values.key[k] > values.key[k - 1])) {
          r.error(
            "strict",
            "keys-unsorted",
            "blendShapeConstraints",
            `blendShapeConstraints[${c}]: keys not ascending`,
            c,
            "firstValue"
          );
          break;
        }
    }
    const entries = d.blendShapeConstraintEntries;
    for (let e = 0; e < entries.length; e++)
      index(
        "strict",
        "blendShapeConstraintEntries",
        e,
        void 0,
        entries[e],
        0,
        nCon,
        "blendShapeConstraints"
      );
    const kb = d.blendShapeKeyformBindings;
    const nKb = kb.parameterBinding.length;
    const bsKeyformOwner = {
      warp: new Int32Array(n.warpKeyforms).fill(-1),
      rotation: new Int32Array(n.rotationKeyforms).fill(-1),
      mesh: new Int32Array(n.meshKeyforms).fill(-1)
    };
    const targets = (kind2, objectCount, objectKind, keyformTotal, after) => {
      const t = d[kind2];
      if (!t) return;
      for (let i = 0; i < t.object.length; i++) {
        const objectOk = index(
          "strict",
          kind2,
          i,
          "object",
          t.object[i],
          0,
          objectCount,
          objectKind
        );
        const first = t.firstBinding[i];
        const count = t.bindingCount[i];
        if (!range("strict", kind2, i, "firstBinding", first, count, nKb, "blendShapeKeyformBindings"))
          continue;
        for (let b = first; b < first + count; b++) {
          const pb = kb.parameterBinding[b];
          const pbOk = index(
            "strict",
            "blendShapeKeyformBindings",
            b,
            "parameterBinding",
            pb,
            0,
            nBs,
            "blendShapeParameterBindings"
          );
          const kFirst = kb.firstKeyform[b];
          const kCount = kb.keyformCount[b];
          const kOk = range(
            "strict",
            "blendShapeKeyformBindings",
            b,
            "firstKeyform",
            kFirst,
            kCount,
            keyformTotal,
            `the ${objectKind} keyforms`
          );
          if (pbOk && bsKeyCount[pb] >= 0 && kCount !== bsKeyCount[pb])
            r.error(
              "strict",
              "keyform-count",
              "blendShapeKeyformBindings",
              `blendShapeKeyformBindings[${b}]: ${kCount} keyforms for ${bsKeyCount[pb]} keys`,
              b,
              "keyformCount"
            );
          range(
            "strict",
            "blendShapeKeyformBindings",
            b,
            "firstConstraintEntry",
            kb.firstConstraintEntry[b],
            kb.constraintEntryCount[b],
            entries.length,
            "blendShapeConstraintEntries"
          );
          if (objectOk && kOk) after(t.object[i], kFirst, kCount, b);
        }
      }
    };
    targets(
      "warpBlendShapeTargets",
      n.warps,
      "warpDeformers",
      n.warpKeyforms,
      (w, first, count) => {
        for (let k = first; k < first + count; k++) {
          bsKeyformOwner.warp[k] = w;
          positionRuns.push({
            kind: "warpDeformers",
            i: w,
            keyform: "warpKeyforms",
            k,
            floats: 2 * d.warpDeformers.pointCount[w]
          });
        }
      }
    );
    targets(
      "artMeshBlendShapeTargets",
      n.meshes,
      "artMeshes",
      n.meshKeyforms,
      (m, first, count) => {
        for (let k = first; k < first + count; k++) {
          bsKeyformOwner.mesh[k] = m;
          if (meshes.vertexCount[m] >= 0)
            positionRuns.push({
              kind: "artMeshes",
              i: m,
              keyform: "artMeshKeyforms",
              k,
              floats: 2 * meshes.vertexCount[m]
            });
        }
      }
    );
    if (v >= 5) {
      targets("partBlendShapeTargets", n.parts, "parts", n.partKeyforms, () => {
      });
      targets(
        "rotationBlendShapeTargets",
        n.rotations,
        "rotationDeformers",
        n.rotationKeyforms,
        (rot, first, count) => {
          for (let k = first; k < first + count; k++) bsKeyformOwner.rotation[k] = rot;
        }
      );
      targets("glueBlendShapeTargets", n.glues, "glues", n.glueKeyforms, () => {
      });
    }
    if (v >= 6)
      targets(
        "offscreenBlendShapeTargets",
        n.offscreens,
        "offscreens",
        n.offscreenKeyforms,
        () => {
        }
      );
  }
  const officialRuns = (keyformKind, objectKind, objects, length2) => {
    const starts = d[keyformKind].firstPosition;
    for (let i = 0; i < objects && i < starts.length; i++) {
      const end = starts[i] + length2(i);
      if (end >= 0 && end <= n.positions) continue;
      r.error(
        "official",
        "position-run",
        keyformKind,
        `${keyformKind}[${i}].firstPosition = ${starts[i]}: the official level tests keyform ${i} with the run length ${length2(i)} of ${name2(objectKind, i)}, and ${starts[i]} + ${length2(i)} = ${end} is outside [0, ${n.positions}]`,
        i,
        "firstPosition"
      );
    }
  };
  officialRuns("artMeshKeyforms", "artMeshes", n.meshes, (i) => 2 * meshes.vertexCount[i]);
  officialRuns("warpKeyforms", "warpDeformers", n.warps, (i) => 2 * d.warpDeformers.pointCount[i]);
  for (const run of positionRuns) {
    if (run.floats <= 0) continue;
    const first = (run.keyform === "warpKeyforms" ? d.warpKeyforms.firstPosition : d.artMeshKeyforms.firstPosition)[run.k];
    if (first === void 0) continue;
    if (!(first >= 0 && first + run.floats <= n.positions))
      r.error(
        "strict",
        "range-out-of-bounds",
        run.keyform,
        `${run.keyform}[${run.k}].firstPosition: [${first}, ${first + run.floats}) (of ${name2(run.kind, run.i)}) is out of bounds of keyformPositions (0\u2026${n.positions})`,
        run.k,
        "firstPosition"
      );
  }
  let nonFinite = 0;
  let firstNonFinite = -1;
  for (let i = 0; i < n.positions; i++)
    if (!Number.isFinite(d.keyformPositions[i])) {
      if (firstNonFinite < 0) firstNonFinite = i;
      nonFinite++;
    }
  if (nonFinite)
    r.warn(
      "position-value",
      "keyformPositions",
      `keyformPositions holds ${nonFinite} non-finite value${nonFinite > 1 ? "s" : ""}, the first at ${firstNonFinite}`,
      firstNonFinite
    );
  for (const [kind2, values] of [
    ["warpKeyforms", d.warpKeyforms.opacity],
    ["rotationKeyforms", d.rotationKeyforms.opacity],
    ["artMeshKeyforms", d.artMeshKeyforms.opacity],
    ["offscreenKeyforms", d.offscreenKeyforms?.opacity]
  ]) {
    if (!values) continue;
    for (let k = 0; k < values.length; k++)
      if (!Number.isFinite(values[k]))
        r.error(
          "strict",
          "opacity-value",
          kind2,
          `${kind2}[${k}].opacity = ${values[k]} is not finite (the official check accepts it)`,
          k,
          "opacity"
        );
  }
  for (const kind2 of ["parts", "deformers", "artMeshes", "parameters", "glues"]) {
    const seen = /* @__PURE__ */ new Map();
    d[kind2].ids.forEach((id, i) => {
      const before = seen.get(id);
      if (before !== void 0)
        r.warn(
          "duplicate-id",
          kind2,
          `${kind2}[${i}] has the ID "${id}" of ${kind2}[${before}] (an ID lookup finds the first)`,
          i,
          "ids"
        );
      else seen.set(id, i);
    });
  }
}

// src/core/moc/data.ts
var MOC_DATA_LAYOUT = {
  parts: {
    count: Count.Parts,
    fields: {
      ids: "part.id",
      band: "part.band",
      firstKeyform: "part.firstKeyform",
      keyformCount: "part.keyformCount",
      initiallyVisible: "part.initiallyVisible",
      enabled: "part.enabled",
      parent: "part.parent",
      offscreen: "part.offscreen"
    }
  },
  deformers: {
    count: Count.Deformers,
    fields: {
      ids: "deformer.id",
      band: "deformer.band",
      visible: "deformer.visible",
      enabled: "deformer.enabled",
      part: "deformer.part",
      parent: "deformer.parent",
      kind: "deformer.kind",
      kindIndex: "deformer.kindIndex"
    }
  },
  warpDeformers: {
    count: Count.Warps,
    fields: {
      band: "warp.band",
      firstKeyform: "warp.firstKeyform",
      keyformCount: "warp.keyformCount",
      pointCount: "warp.pointCount",
      rows: "warp.rows",
      columns: "warp.columns",
      bilinear: "warp.bilinear",
      firstColor: "warp.firstColor"
    }
  },
  rotationDeformers: {
    count: Count.Rotations,
    fields: {
      band: "rotation.band",
      firstKeyform: "rotation.firstKeyform",
      keyformCount: "rotation.keyformCount",
      baseAngle: "rotation.baseAngle",
      firstColor: "rotation.firstColor"
    }
  },
  artMeshes: {
    count: Count.ArtMeshes,
    fields: {
      ids: "mesh.id",
      band: "mesh.band",
      firstKeyform: "mesh.firstKeyform",
      keyformCount: "mesh.keyformCount",
      visible: "mesh.visible",
      enabled: "mesh.enabled",
      part: "mesh.part",
      deformer: "mesh.deformer",
      texture: "mesh.texture",
      flags: "mesh.flags",
      vertexCount: "mesh.vertexCount",
      firstUv: "mesh.firstUv",
      firstTriangleIndex: "mesh.firstTriangleIndex",
      triangleIndexCount: "mesh.triangleIndexCount",
      firstMask: "mesh.firstMask",
      maskCount: "mesh.maskCount",
      firstColor: "mesh.firstColor",
      blendMode: "mesh.blendMode"
    }
  },
  parameters: {
    count: Count.Parameters,
    fields: {
      ids: "parameter.id",
      max: "parameter.max",
      min: "parameter.min",
      defaultValue: "parameter.default",
      repeat: "parameter.repeat",
      decimals: "parameter.decimals",
      firstBinding: "parameter.firstBinding",
      bindingCount: "parameter.bindingCount",
      firstKey: "parameter.firstKey",
      keyCount: "parameter.keyCount",
      type: "parameter.type",
      firstBlendShapeBinding: "parameter.firstBlendShapeBinding",
      blendShapeBindingCount: "parameter.blendShapeBindingCount"
    }
  },
  partKeyforms: {
    count: Count.PartKeyforms,
    fields: {
      drawOrder: "partKeyform.drawOrder",
      offscreenKeyform: "partKeyform.offscreenKeyform"
    }
  },
  warpKeyforms: {
    count: Count.WarpKeyforms,
    fields: {
      opacity: "warpKeyform.opacity",
      firstPosition: "warpKeyform.firstPosition",
      multiplyColor: "warpKeyform.multiplyColor",
      screenColor: "warpKeyform.screenColor"
    }
  },
  rotationKeyforms: {
    count: Count.RotationKeyforms,
    fields: {
      opacity: "rotationKeyform.opacity",
      angle: "rotationKeyform.angle",
      originX: "rotationKeyform.originX",
      originY: "rotationKeyform.originY",
      scale: "rotationKeyform.scale",
      mirrorX: "rotationKeyform.mirrorX",
      mirrorY: "rotationKeyform.mirrorY",
      multiplyColor: "rotationKeyform.multiplyColor",
      screenColor: "rotationKeyform.screenColor"
    }
  },
  artMeshKeyforms: {
    count: Count.ArtMeshKeyforms,
    fields: {
      opacity: "meshKeyform.opacity",
      drawOrder: "meshKeyform.drawOrder",
      firstPosition: "meshKeyform.firstPosition",
      multiplyColor: "meshKeyform.multiplyColor",
      screenColor: "meshKeyform.screenColor"
    }
  },
  keyformPositions: { count: Count.PositionFloats, pool: "positions" },
  bindingIndices: { count: Count.BindingIndexEntries, pool: "bindingIndex" },
  bands: {
    count: Count.Bands,
    fields: { firstEntry: "band.firstEntry", entryCount: "band.entryCount" }
  },
  parameterBindings: {
    count: Count.ParameterBindings,
    fields: { firstKey: "binding.firstKey", keyCount: "binding.keyCount" }
  },
  keys: { count: Count.KeyValues, pool: "keys" },
  uvs: { count: Count.UvFloats, pool: "uvs" },
  triangleIndices: { count: Count.TriangleIndexEntries, pool: "triangleIndices" },
  maskEntries: { count: Count.MaskEntries, pool: "maskEntries" },
  drawOrderGroups: {
    count: Count.DrawOrderGroups,
    fields: {
      firstObject: "group.firstObject",
      objectCount: "group.objectCount",
      entryCount: "group.entryCount",
      maxDrawOrder: "group.maxDrawOrder",
      minDrawOrder: "group.minDrawOrder"
    }
  },
  drawOrderGroupObjects: {
    count: Count.DrawOrderGroupObjects,
    fields: {
      kind: "groupObject.kind",
      index: "groupObject.index",
      nestedGroup: "groupObject.nestedGroup"
    }
  },
  glues: {
    count: Count.Glues,
    fields: {
      ids: "glue.id",
      band: "glue.band",
      firstKeyform: "glue.firstKeyform",
      keyformCount: "glue.keyformCount",
      artMeshA: "glue.meshA",
      artMeshB: "glue.meshB",
      firstInfo: "glue.firstInfo",
      infoCount: "glue.infoCount"
    }
  },
  glueInfo: {
    count: Count.GlueInfoEntries,
    fields: { weight: "glueInfo.weight", vertex: "glueInfo.vertex" }
  },
  glueKeyforms: { count: Count.GlueKeyforms, fields: { intensity: "glueKeyform.intensity" } },
  multiplyColors: {
    count: Count.MultiplyColors,
    fields: { r: "multiplyColor.r", g: "multiplyColor.g", b: "multiplyColor.b" }
  },
  screenColors: {
    count: Count.ScreenColors,
    fields: { r: "screenColor.r", g: "screenColor.g", b: "screenColor.b" }
  },
  blendShapeParameterBindings: {
    count: Count.BlendShapeParameterBindings,
    fields: {
      firstKey: "bsBinding.firstKey",
      keyCount: "bsBinding.keyCount",
      baseKey: "bsBinding.baseKey"
    }
  },
  blendShapeKeyformBindings: {
    count: Count.BlendShapeKeyformBindings,
    fields: {
      parameterBinding: "bsKeyformBinding.binding",
      firstKeyform: "bsKeyformBinding.firstKeyform",
      keyformCount: "bsKeyformBinding.keyformCount",
      firstConstraintEntry: "bsKeyformBinding.firstConstraintEntry",
      constraintEntryCount: "bsKeyformBinding.constraintEntryCount"
    }
  },
  warpBlendShapeTargets: {
    count: Count.WarpBlendShapeTargets,
    fields: {
      object: "warpTarget.warp",
      firstBinding: "warpTarget.firstBinding",
      bindingCount: "warpTarget.bindingCount"
    }
  },
  artMeshBlendShapeTargets: {
    count: Count.ArtMeshBlendShapeTargets,
    fields: {
      object: "meshTarget.mesh",
      firstBinding: "meshTarget.firstBinding",
      bindingCount: "meshTarget.bindingCount"
    }
  },
  blendShapeConstraintEntries: {
    count: Count.BlendShapeConstraintIndexEntries,
    pool: "constraintIndex"
  },
  blendShapeConstraints: {
    count: Count.BlendShapeConstraints,
    fields: {
      parameter: "constraint.parameter",
      firstValue: "constraint.firstValue",
      valueCount: "constraint.valueCount"
    }
  },
  blendShapeConstraintValues: {
    count: Count.BlendShapeConstraintValues,
    fields: { key: "constraintValue.key", weight: "constraintValue.weight" }
  },
  partBlendShapeTargets: {
    count: Count.PartBlendShapeTargets,
    fields: {
      object: "partTarget.part",
      firstBinding: "partTarget.firstBinding",
      bindingCount: "partTarget.bindingCount"
    }
  },
  rotationBlendShapeTargets: {
    count: Count.RotationBlendShapeTargets,
    fields: {
      object: "rotationTarget.rotation",
      firstBinding: "rotationTarget.firstBinding",
      bindingCount: "rotationTarget.bindingCount"
    }
  },
  glueBlendShapeTargets: {
    count: Count.GlueBlendShapeTargets,
    fields: {
      object: "glueTarget.glue",
      firstBinding: "glueTarget.firstBinding",
      bindingCount: "glueTarget.bindingCount"
    }
  },
  offscreens: {
    count: Count.Offscreens,
    fields: {
      part: "offscreen.part",
      flags: "offscreen.flags",
      blendMode: "offscreen.blendMode",
      firstMask: "offscreen.firstMask",
      maskCount: "offscreen.maskCount"
    }
  },
  offscreenKeyforms: {
    count: Count.OffscreenKeyforms,
    fields: {
      opacity: "offscreenKeyform.opacity",
      multiplyColor: "offscreenKeyform.multiplyColor",
      screenColor: "offscreenKeyform.screenColor"
    }
  },
  offscreenBlendShapeTargets: {
    count: Count.OffscreenBlendShapeTargets,
    fields: {
      object: "offscreenTarget.offscreen",
      firstBinding: "offscreenTarget.firstBinding",
      bindingCount: "offscreenTarget.bindingCount"
    }
  }
};
var MOC_DATA_GROUPS = Object.keys(MOC_DATA_LAYOUT).sort(
  (a, b) => MOC_DATA_LAYOUT[a].count - MOC_DATA_LAYOUT[b].count
);

// src/core/moc/io.ts
var MocWriteError = class extends Error {
  constructor(diagnostics) {
    super(
      `cannot write the .moc3 file: ${diagnostics[0]?.message ?? "invalid data"}` + (diagnostics.length > 1 ? ` (and ${diagnostics.length - 1} more)` : "")
    );
    this.diagnostics = diagnostics;
    this.name = "MocWriteError";
  }
};
var WRITABLE_VERSIONS = [1, 2, 3, 4, 5, 6];
var fieldSpec = new Map(FIELDS.map((f) => [f.key, f]));
var TYPED = {
  i32: "Int32Array",
  f32: "Float32Array",
  u16: "Uint16Array",
  u8: "Uint8Array"
};
var tag = (v) => Object.prototype.toString.call(v).slice(8, -1);
var hostLittleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
function groupSince(group) {
  const layout = MOC_DATA_LAYOUT[group];
  if ("pool" in layout) return fieldSpec.get(layout.pool).since;
  return Math.min(...Object.values(layout.fields).map((k) => fieldSpec.get(k).since));
}
function copyValue(value, type) {
  if (value === null) return null;
  if (Array.isArray(value)) return [...value];
  switch (type) {
    case "i32":
      return Int32Array.from(value);
    case "f32":
      return new Float32Array(value);
    case "u16":
      return Uint16Array.from(value);
    case "u8":
      return Uint8Array.from(value);
    default:
      return value;
  }
}
function mocDataFromSections(sections) {
  const v = sections.version;
  const value = (key) => {
    const spec = fieldSpec.get(key);
    return copyValue(sections.fields.get(key) ?? null, spec.type);
  };
  const c = sections.canvas;
  const data = {
    canvas: {
      pixelsPerUnit: c.pixelsPerUnit,
      originX: c.originX,
      originY: c.originY,
      width: c.width,
      height: c.height,
      flags: c.flags
    }
  };
  for (const group of MOC_DATA_GROUPS) {
    if (groupSince(group) > v) continue;
    const layout = MOC_DATA_LAYOUT[group];
    if ("pool" in layout) {
      data[group] = value(layout.pool);
      continue;
    }
    const out = {};
    for (const [name2, key] of Object.entries(layout.fields))
      if (fieldSpec.get(key).since <= v) out[name2] = value(key);
    data[group] = out;
  }
  return data;
}
function readMoc(bytes) {
  let sections;
  try {
    sections = readMocSections(bytes, { lenient: true });
  } catch (e) {
    throw endiannessError(bytes, e) ?? e;
  }
  const diagnostics = sections.issues.map((i) => ({
    code: i.code,
    severity: "error",
    kind: "file",
    message: i.message
  }));
  if (sections.bigEndian)
    diagnostics.push({
      code: "big-endian",
      severity: "warning",
      kind: "file",
      message: "big-endian file: Mochi2D and the official loader read it, but the official consistency check rejects it"
    });
  return {
    data: mocDataFromSections(sections),
    version: sections.version,
    diagnostics
  };
}
function endiannessError(bytes, e) {
  const view = ArrayBuffer.isView(bytes) ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : new Uint8Array(bytes);
  if (!(e instanceof MocFormatError) || view.length < 64 || view[5] === 0) return null;
  const copy = view.slice();
  copy[5] = 0;
  try {
    readMocSections(copy, { lenient: true });
  } catch {
    return null;
  }
  return new MocFormatError(
    "the endianness byte (byte 5) is set, but the data is little-endian",
    "endianness"
  );
}
var encoder = (s) => {
  let n = 0;
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    n += cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
  }
  return n;
};
function checkMocDataShape(data, version) {
  const diagnostics = [];
  const error = (code, kind2, message, where = {}) => diagnostics.push({ code, severity: "error", kind: kind2, ...where, message });
  if (!(Number.isInteger(version) && version >= MIN_VERSION && version <= MAX_VERSION)) {
    error("version", "file", `version ${version} is not a .moc3 version (1\u20136)`);
    return { diagnostics };
  }
  if (typeof data !== "object" || data === null) {
    error("value-type", "file", "the data must be an object");
    return { diagnostics };
  }
  const d = data;
  const canvas = d.canvas;
  if (typeof canvas !== "object" || canvas === null)
    error("missing-field", "canvas", "canvas is missing");
  else {
    for (const f of ["pixelsPerUnit", "originX", "originY", "width", "height"]) {
      const x = canvas[f];
      if (typeof x !== "number")
        error("value-type", "canvas", `canvas.${f} must be a number`, { field: f });
      else if (!Object.is(Math.fround(x), x))
        error(
          "not-float32",
          "canvas",
          `canvas.${f} = ${x} is not a float32 value (the file stores float32: use Math.fround)`,
          { field: f }
        );
    }
    const flags = canvas.flags;
    if (!(Number.isInteger(flags) && flags >= 0 && flags <= 255))
      error("value-range", "canvas", `canvas.flags = ${String(flags)} must be an integer 0\u2013255`, {
        field: "flags"
      });
    for (const k of Object.keys(canvas))
      if (!["pixelsPerUnit", "originX", "originY", "width", "height", "flags"].includes(k))
        error("unknown-field", "canvas", `canvas.${k} is not a field of the canvas`, { field: k });
  }
  for (const k of Object.keys(d))
    if (k !== "canvas" && !(k in MOC_DATA_LAYOUT))
      error("unknown-field", "file", `${k} is not a group of the model data`);
  const counts = new Int32Array(countTableLength(version));
  const values = /* @__PURE__ */ new Map();
  const checkArray = (group, name2, key, value) => {
    const spec = fieldSpec.get(key);
    const where = name2 ? { field: name2 } : {};
    const label = name2 ? `${group}.${name2}` : group;
    if (spec.type === "name") {
      if (!Array.isArray(value)) {
        error("value-type", group, `${label} must be an array of strings`, where);
        return null;
      }
      value.forEach((s, i) => {
        if (typeof s !== "string")
          error("value-type", group, `${label}[${i}] must be a string`, { ...where, index: i });
        else if (s.includes("\0"))
          error("name-nul", group, `${label}[${i}] contains a NUL character`, {
            ...where,
            index: i
          });
        else if (encoder(s) > 63)
          error(
            "name-too-long",
            group,
            `${label}[${i}] "${s}" is ${encoder(s)} bytes in UTF-8; IDs are at most 63`,
            { ...where, index: i }
          );
      });
    } else if (spec.type !== "placeholder") {
      const want = TYPED[spec.type];
      if (tag(value) !== want) {
        error("value-type", group, `${label} must be an ${want} (it is ${tag(value)})`, where);
        return null;
      }
    }
    values.set(key, value);
    return value.length;
  };
  for (const group of MOC_DATA_GROUPS) {
    const layout = MOC_DATA_LAYOUT[group];
    const present = d[group];
    const since = groupSince(group);
    if (since > version) {
      if (present !== void 0)
        error(
          "field-not-in-version",
          group,
          `${group} needs version ${since} or later; version ${version} cannot hold it`
        );
      continue;
    }
    if (present === void 0) {
      error("missing-field", group, `${group} is missing (version ${version} has it)`);
      continue;
    }
    if ("pool" in layout) {
      const n = checkArray(group, void 0, layout.pool, present);
      if (n !== null) counts[layout.count] = n;
      continue;
    }
    if (typeof present !== "object" || present === null || ArrayBuffer.isView(present)) {
      error("value-type", group, `${group} must be an object of arrays`);
      continue;
    }
    const obj2 = present;
    for (const k of Object.keys(obj2))
      if (!(k in layout.fields) && obj2[k] !== void 0)
        error("unknown-field", group, `${group}.${k} is not a field of ${group}`, { field: k });
    let length2 = null;
    let lengthFrom = "";
    for (const [name2, key] of Object.entries(layout.fields)) {
      const spec = fieldSpec.get(key);
      const value = obj2[name2];
      if (spec.since > version) {
        if (value !== void 0)
          error(
            "field-not-in-version",
            group,
            `${group}.${name2} needs version ${spec.since} or later; version ${version} cannot hold it`,
            { field: name2 }
          );
        continue;
      }
      if (value === void 0) {
        error("missing-field", group, `${group}.${name2} is missing (version ${version} has it)`, {
          field: name2
        });
        continue;
      }
      const n = checkArray(group, name2, key, value);
      if (n === null) continue;
      if (length2 === null) {
        length2 = n;
        lengthFrom = name2;
      } else if (n !== length2)
        error(
          "length-mismatch",
          group,
          `${group}.${name2} has ${n} elements, but ${group}.${lengthFrom} has ${length2}: the arrays of a group are parallel`,
          { field: name2 }
        );
    }
    if (length2 !== null) counts[layout.count] = length2;
  }
  for (let i = 0; i < counts.length; i++) if (countSince(i) > version) counts[i] = 0;
  return diagnostics.length ? { diagnostics } : { diagnostics, encodable: { counts, values } };
}
function writeMoc(data, options) {
  const version = checkWritableVersion(options?.version);
  const { diagnostics, encodable } = checkMocDataShape(data, version);
  if (!encodable) throw new MocWriteError(diagnostics);
  const report = new Report(false);
  checkStructure(data, version, report);
  if (report.errors) throw new MocWriteError(report.list);
  return encode(version, data.canvas, encodable);
}
function checkWritableVersion(version) {
  if (!WRITABLE_VERSIONS.includes(version))
    throw new MocWriteError([
      {
        code: "version-unsupported",
        severity: "error",
        kind: "file",
        message: `cannot write version ${String(version)}: writeMoc writes versions 1\u20136`
      }
    ]);
  return version;
}
function encode(version, canvas, input) {
  const { counts, values } = input;
  const slots = slotTableLength(version);
  const countEntries = countTableLength(version);
  const fields = [...fieldsForVersion(version)].sort((a, b) => a.slot - b.slot);
  const align = (x) => Math.ceil(x / 64) * 64;
  const offsets = new Uint32Array(slots);
  let end = HEADER_SIZE + slots * 4;
  const place = (size, packed) => {
    const start = packed && size > 0 ? end : align(end);
    if (size > 0) end = start + size;
    return start;
  };
  offsets[COUNT_TABLE_SLOT] = place(countEntries * 4, false);
  offsets[CANVAS_SLOT] = place(CANVAS_BLOCK_SIZE, false);
  const placed = [];
  for (const spec of fields) {
    const count = counts[spec.count];
    const start = place(count * ELEMENT_SIZE[spec.type], spec.type === "name");
    offsets[spec.slot] = start;
    placed.push({ spec, start, count });
  }
  const bytes = new Uint8Array(align(end));
  const dv = new DataView(bytes.buffer);
  bytes.set([77, 79, 67, 51, version, 0], 0);
  for (let i = 0; i < slots; i++) dv.setUint32(HEADER_SIZE + i * 4, offsets[i], true);
  for (let i = 0; i < countEntries; i++)
    dv.setInt32(offsets[COUNT_TABLE_SLOT] + i * 4, counts[i], true);
  const c = offsets[CANVAS_SLOT];
  dv.setFloat32(c, canvas.pixelsPerUnit, true);
  dv.setFloat32(c + 4, canvas.originX, true);
  dv.setFloat32(c + 8, canvas.originY, true);
  dv.setFloat32(c + 12, canvas.width, true);
  dv.setFloat32(c + 16, canvas.height, true);
  bytes[c + 20] = canvas.flags;
  for (const { spec, start, count } of placed) {
    if (count === 0 || spec.type === "placeholder") continue;
    const value = values.get(spec.key);
    if (spec.type === "name") {
      const names = value;
      for (let i = 0; i < count; i++) writeName(bytes, start + i * 64, names[i]);
      continue;
    }
    const arr2 = value;
    const size = ELEMENT_SIZE[spec.type];
    if (hostLittleEndian || size === 1) {
      bytes.set(new Uint8Array(arr2.buffer, arr2.byteOffset, count * size), start);
      continue;
    }
    const src = new Uint8Array(arr2.buffer, arr2.byteOffset, count * size);
    for (let i = 0; i < count * size; i += size)
      for (let b = 0; b < size; b++) bytes[start + i + b] = src[i + size - 1 - b];
  }
  return bytes;
}
function writeName(bytes, at2, s) {
  let o = at2;
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (cp < 128) bytes[o++] = cp;
    else if (cp < 2048) {
      bytes[o++] = 192 | cp >> 6;
      bytes[o++] = 128 | cp & 63;
    } else if (cp < 65536) {
      bytes[o++] = 224 | cp >> 12;
      bytes[o++] = 128 | cp >> 6 & 63;
      bytes[o++] = 128 | cp & 63;
    } else {
      bytes[o++] = 240 | cp >> 18;
      bytes[o++] = 128 | cp >> 12 & 63;
      bytes[o++] = 128 | cp >> 6 & 63;
      bytes[o++] = 128 | cp & 63;
    }
  }
}

// src/core/moc/from-data.ts
var f32 = Math.fround;
function sectionsFromData(data, version) {
  const { diagnostics, encodable } = checkMocDataShape(data, version);
  if (!encodable) throw new MocWriteError(diagnostics);
  const fields = /* @__PURE__ */ new Map();
  const copy = (v) => v === void 0 ? null : v.slice();
  for (const f of FIELDS) {
    if (f.since > version) continue;
    if (f.type === "placeholder") fields.set(f.key, null);
    else fields.set(f.key, copy(encodable.values.get(f.key)));
  }
  const c = data.canvas;
  return {
    version,
    bigEndian: false,
    byteLength: 0,
    counts: encodable.counts ?? new Int32Array(countTableLength(version)),
    canvas: {
      pixelsPerUnit: f32(c.pixelsPerUnit),
      originX: f32(c.originX),
      originY: f32(c.originY),
      width: f32(c.width),
      height: f32(c.height),
      flags: c.flags
    },
    fields,
    issues: []
  };
}

// src/core/moc/validate.ts
var isBytes = (x) => x instanceof ArrayBuffer || ArrayBuffer.isView(x);
function validateMoc(input, options = {}) {
  const level = options.level ?? "strict";
  const strict = level === "strict";
  const report = new Report(strict);
  let data;
  let version;
  if (isBytes(input)) {
    try {
      const r = readMoc(input);
      data = r.data;
      version = r.version;
      for (const d of r.diagnostics) {
        if (d.code === "big-endian")
          report.error(
            "official",
            "big-endian",
            "file",
            "big-endian file: the official consistency check rejects it (Mochi2D and the official loader read it)"
          );
        else report.error("official", d.code, d.kind, d.message, d.index, d.field);
      }
    } catch (e) {
      if (!(e instanceof MocFormatError)) throw e;
      report.error("official", e.code, "file", e.message);
      const view = ArrayBuffer.isView(input) ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength) : new Uint8Array(input);
      const v = view[4];
      return {
        valid: false,
        version: v !== void 0 && v >= 1 && v <= 6 ? v : null,
        diagnostics: report.list
      };
    }
  } else {
    if (options.version === void 0) {
      report.error("official", "version", "file", "validating MocData needs options.version");
      return { valid: false, version: null, diagnostics: report.list };
    }
    version = options.version;
    const shape = checkMocDataShape(input, version);
    if (shape.diagnostics.length) return { valid: false, version, diagnostics: shape.diagnostics };
    data = input;
  }
  checkStructure(data, version, report);
  if (strict && report.errors === 0) {
    try {
      if (isBytes(input)) loadMoc(input);
      else buildModel(sectionsFromData(data, version));
    } catch (e) {
      if (!(e instanceof MocFormatError)) throw e;
      report.error("strict", "load-error", "file", `Mochi2D's loader rejects it: ${e.message}`);
    }
  }
  return { valid: report.errors === 0, version, diagnostics: report.list };
}

// src/core/eval/binding.ts
function locateKeyAt(keys, v, index, t, at2, eps = KEY_EPSILON) {
  const K = keys.length;
  const first = keys[0];
  const last = keys[K - 1];
  const outOfRange = v < fr(first - eps) || v >= fr(last + eps);
  for (let i2 = 0; i2 < K; i2++) {
    const k = keys[i2];
    if (fr(k - eps) < v && v < fr(k + eps)) {
      index[at2] = i2;
      t[at2] = 0;
      return outOfRange;
    }
  }
  if (v <= first) {
    index[at2] = 0;
    t[at2] = 0;
    return outOfRange;
  }
  if (v >= last) {
    index[at2] = K - 1;
    t[at2] = 0;
    return outOfRange;
  }
  let i = 0;
  while (i + 1 < K && !(v < keys[i + 1])) i++;
  const ki = keys[i];
  index[at2] = i;
  t[at2] = fr(fr(v - ki) / fr(keys[i + 1] - ki));
  return outOfRange;
}
function locateBlendKeyAt(keys, v, index, t, at2) {
  const K = keys.length;
  if (v <= keys[0]) {
    index[at2] = 0;
    t[at2] = 0;
    return;
  }
  if (v >= keys[K - 1]) {
    index[at2] = K - 1;
    t[at2] = 0;
    return;
  }
  let i = 0;
  while (i + 1 < K && !(v < keys[i + 1])) i++;
  const ki = keys[i];
  index[at2] = i;
  t[at2] = fr(fr(v - ki) / fr(keys[i + 1] - ki));
}
var oneIndex = new Int32Array(1);
var oneT = new Float32Array(1);
function evaluationValue(given, min, max, repeat) {
  const v = fr(given);
  if (!repeat) return v < min ? min : v > max ? max : v;
  const range = fr(max - min);
  if (!(range > 0)) return min;
  const u = fr(fr(v - min) / range);
  const w = fr(u - Math.floor(u));
  return fr(fr(w * range) + min);
}
function appliedValue(given, min, max, repeat) {
  const v = fr(given);
  if (repeat) return v;
  return v < min ? min : v > max ? max : v;
}

// src/core/math/libm32.ts
var fr2 = Math.fround;
var scratch = new DataView(new ArrayBuffer(4));
function bits(x) {
  scratch.setFloat32(0, x);
  return scratch.getUint32(0);
}
function fromBits(u) {
  scratch.setUint32(0, u >>> 0);
  return scratch.getFloat32(0);
}
var PI = fromBits(1078530011);
var PI_LO = fromBits(3015425326);
var ATANHI = [1055744824, 1061752794, 1065064542, 1070141402].map(fromBits);
var ATANLO = [833369961, 857874792, 856952756, 866263400].map(fromBits);
var AT = [
  0.33333328366,
  -0.19999158382,
  0.14253635705,
  -0.10648017377,
  0.061687607318
].map(fr2);
function atanf(x) {
  let ix = bits(x);
  const sign = ix >>> 31;
  ix &= 2147483647;
  let id;
  if (ix >= 1283457024) {
    if (Number.isNaN(x)) return x;
    const z2 = fr2(ATANHI[3] + 2 ** -120);
    return sign ? -z2 : z2;
  }
  if (ix < 1054867456) {
    if (ix < 964689920) return x;
    id = -1;
  } else {
    x = Math.abs(x);
    if (ix < 1066926080) {
      if (ix < 1060110336) {
        id = 0;
        x = fr2(fr2(fr2(2 * x) - 1) / fr2(2 + x));
      } else {
        id = 1;
        x = fr2(fr2(x - 1) / fr2(x + 1));
      }
    } else if (ix < 1075576832) {
      id = 2;
      x = fr2(fr2(x - 1.5) / fr2(1 + fr2(1.5 * x)));
    } else {
      id = 3;
      x = fr2(-1 / x);
    }
  }
  const z = fr2(x * x);
  const w = fr2(z * z);
  const s1 = fr2(z * fr2(AT[0] + fr2(w * fr2(AT[2] + fr2(w * AT[4])))));
  const s2 = fr2(w * fr2(AT[1] + fr2(w * AT[3])));
  if (id < 0) return fr2(x - fr2(x * fr2(s1 + s2)));
  const r = fr2(ATANHI[id] - fr2(fr2(fr2(x * fr2(s1 + s2)) - ATANLO[id]) - x));
  return sign ? -r : r;
}
function atan2f(y, x) {
  if (Number.isNaN(x) || Number.isNaN(y)) return fr2(x + y);
  let ix = bits(x);
  let iy = bits(y);
  if (ix === 1065353216) return atanf(y);
  const m = iy >>> 31 & 1 | ix >>> 30 & 2;
  ix &= 2147483647;
  iy &= 2147483647;
  if (iy === 0) {
    if (m === 0 || m === 1) return y;
    return m === 2 ? PI : -PI;
  }
  if (ix === 0) return m & 1 ? -fr2(PI / 2) : fr2(PI / 2);
  if (ix === 2139095040) {
    if (iy === 2139095040) {
      const q2 = fr2(PI / 4);
      const q3 = fr2(fr2(3 * PI) / 4);
      return [q2, -q2, q3, -q3][m];
    }
    return [0, -0, PI, -PI][m];
  }
  if (ix + (26 << 23) < iy || iy === 2139095040) return m & 1 ? -fr2(PI / 2) : fr2(PI / 2);
  const z = m & 2 && iy + (26 << 23) < ix ? 0 : atanf(Math.abs(fr2(y / x)));
  switch (m) {
    case 0:
      return z;
    // atan(+, +)
    case 1:
      return -z;
    // atan(−, +)
    case 2:
      return fr2(PI - fr2(z - PI_LO));
    // atan(+, −)
    default:
      return fr2(fr2(z - PI_LO) - PI);
  }
}
var S1 = -6004799494138999 * 2 ** -55;
var S2 = 4803837326982066 * 2 ** -59;
var S3 = -7319422646282100 * 2 ** -65;
var S4 = 6418431544608423 * 2 ** -71;
var C0 = -9007199205219969 * 2 ** -54;
var C1 = 6004793256786498 * 2 ** -57;
var C2 = -6404139434057255 * 2 ** -62;
var C3 = 7198789868605545 * 2 ** -68;
function sindf(x) {
  const z = x * x;
  const w = z * z;
  const r = S3 + z * S4;
  const s = z * x;
  return fr2(x + s * (S1 + z * S2) + s * w * r);
}
function cosdf(x) {
  const z = x * x;
  const w = z * z;
  const r = C2 + z * C3;
  return fr2(1 + z * C0 + w * C1 + w * z * r);
}
var PIO2_1X = 1 * (Math.PI / 2);
var PIO2_2X = 2 * (Math.PI / 2);
var PIO2_3X = 3 * (Math.PI / 2);
var PIO2_4X = 4 * (Math.PI / 2);
function sinf(x) {
  let ix = bits(x);
  const sign = ix >>> 31;
  ix &= 2147483647;
  if (ix <= 1061752794) {
    if (ix < 964689920) return x;
    return sindf(x);
  }
  if (ix <= 1081824209) {
    if (ix <= 1075235811) return sign ? -cosdf(x + PIO2_1X) : cosdf(x - PIO2_1X);
    return sindf(sign ? -(x + PIO2_2X) : -(x - PIO2_2X));
  }
  if (ix <= 1088565717) {
    if (ix <= 1085271519) return sign ? cosdf(x + PIO2_3X) : -cosdf(x - PIO2_3X);
    return sindf(sign ? x + PIO2_4X : x - PIO2_4X);
  }
  if (ix >= 2139095040) return x - x;
  const [n, y] = remPio2f(x);
  switch (n & 3) {
    case 0:
      return sindf(y);
    case 1:
      return cosdf(y);
    case 2:
      return sindf(-y);
    default:
      return -cosdf(y);
  }
}
function cosf(x) {
  let ix = bits(x);
  const sign = ix >>> 31;
  ix &= 2147483647;
  if (ix <= 1061752794) {
    if (ix < 964689920) return 1;
    return cosdf(x);
  }
  if (ix <= 1081824209) {
    if (ix > 1075235811) return -cosdf(sign ? x + PIO2_2X : x - PIO2_2X);
    return sign ? sindf(x + PIO2_1X) : sindf(PIO2_1X - x);
  }
  if (ix <= 1088565717) {
    if (ix > 1085271519) return cosdf(sign ? x + PIO2_4X : x - PIO2_4X);
    return sign ? sindf(-x - PIO2_3X) : sindf(x - PIO2_3X);
  }
  if (ix >= 2139095040) return x - x;
  const [n, y] = remPio2f(x);
  switch (n & 3) {
    case 0:
      return cosdf(y);
    case 1:
      return sindf(-y);
    case 2:
      return -cosdf(y);
    default:
      return sindf(y);
  }
}
var TOINT = 1.5 / Number.EPSILON;
var PIO4 = 26353590 * 2 ** -25;
var INVPIO2 = 0.6366197723675814;
var PIO2_1 = 1.5707963109016418;
var PIO2_1T = 15893254773528196e-24;
function remPio2f(x) {
  const u = bits(x);
  const ix = u & 2147483647;
  if (ix < 1305022427) {
    let fn = x * INVPIO2 + TOINT - TOINT;
    let n2 = fn | 0;
    let y2 = x - fn * PIO2_1 - fn * PIO2_1T;
    if (y2 < -PIO4) {
      n2--;
      fn--;
      y2 = x - fn * PIO2_1 - fn * PIO2_1T;
    } else if (y2 > PIO4) {
      n2++;
      fn++;
      y2 = x - fn * PIO2_1 - fn * PIO2_1T;
    }
    return [n2, y2];
  }
  if (ix >= 2139095040) return [0, x - x];
  const sign = u >>> 31;
  const e0 = (ix >>> 23) - (127 + 23);
  const tx = fromBits(ix - (e0 << 23));
  const [n, y] = remPio2Large(tx, e0);
  return sign ? [-n, -y] : [n, y];
}
var IPIO2 = [
  10680707,
  7228996,
  1387004,
  2578385,
  16069853,
  12639074,
  9804092,
  4427841,
  16666979,
  11263675,
  12935607,
  2387514,
  4345298,
  14681673,
  3074569,
  13734428,
  16653803,
  1880361,
  10960616,
  8533493,
  3062596,
  8710556,
  7349940,
  6258241,
  3772886,
  3769171,
  3798172,
  8675211,
  12450088,
  3874808,
  9961438,
  366607,
  15675153,
  9132554,
  7151469,
  3571407,
  2607881,
  12013382,
  4155038,
  6285869,
  7677882,
  13102053,
  15825725,
  473591,
  9065106,
  15363067,
  6271263,
  9264392,
  5636912,
  4652155,
  7056368,
  13614112,
  10155062,
  1944035,
  9527646,
  15080200,
  6658437,
  6231200,
  6832269,
  16767104,
  5075751,
  3212806,
  1398474,
  7579849,
  6349435,
  12618859
];
var PIO2 = [
  1.570796251296997,
  7549789415861596e-23,
  5390302529957765e-30,
  3282003415807913e-37,
  1270655753080676e-44,
  12293330898111133e-52,
  27337005381646456e-60,
  21674168387780482e-67
];
var scalbn = (x, n) => x * 2 ** n;
var i32 = (x) => x | 0;
function remPio2Large(x0, e0) {
  const jk = 3;
  const jp = jk;
  const jx = 0;
  let jv = i32((e0 - 3) / 24);
  if (jv < 0) jv = 0;
  let q0 = e0 - 24 * (jv + 1);
  const f = new Float64Array(20);
  const q2 = new Float64Array(20);
  const fq = new Float64Array(20);
  const iq = new Int32Array(20);
  for (let i = 0, j = jv - jx, m = jx + jk; i <= m; i++, j++) f[i] = j < 0 ? 0 : IPIO2[j];
  for (let i = 0; i <= jk; i++) q2[i] = x0 * f[jx + i];
  let jz = jk;
  let z;
  let n;
  let ih;
  let carry;
  for (; ; ) {
    z = q2[jz];
    for (let i = 0, j = jz; j > 0; i++, j--) {
      const fw2 = i32(2 ** -24 * z);
      iq[i] = i32(z - 2 ** 24 * fw2);
      z = q2[j - 1] + fw2;
    }
    z = scalbn(z, q0);
    z -= 8 * Math.floor(z * 0.125);
    n = i32(z);
    z -= n;
    ih = 0;
    if (q0 > 0) {
      const i = iq[jz - 1] >> 24 - q0;
      n += i;
      iq[jz - 1] = iq[jz - 1] - (i << 24 - q0);
      ih = iq[jz - 1] >> 23 - q0;
    } else if (q0 === 0) ih = iq[jz - 1] >> 23;
    else if (z >= 0.5) ih = 2;
    carry = 0;
    if (ih > 0) {
      n += 1;
      for (let i = 0; i < jz; i++) {
        const j = iq[i];
        if (carry === 0) {
          if (j !== 0) {
            carry = 1;
            iq[i] = 16777216 - j;
          }
        } else iq[i] = 16777215 - j;
      }
      if (q0 > 0) {
        if (q0 === 1) iq[jz - 1] = iq[jz - 1] & 8388607;
        else if (q0 === 2) iq[jz - 1] = iq[jz - 1] & 4194303;
      }
      if (ih === 2) {
        z = 1 - z;
        if (carry !== 0) z -= scalbn(1, q0);
      }
    }
    if (z === 0) {
      let j = 0;
      for (let i = jz - 1; i >= jk; i--) j |= iq[i];
      if (j === 0) {
        let k = 1;
        while (iq[jk - k] === 0) k++;
        for (let i = jz + 1; i <= jz + k; i++) {
          f[jx + i] = IPIO2[jv + i];
          q2[i] = x0 * f[jx + i];
        }
        jz += k;
        continue;
      }
    }
    break;
  }
  if (z === 0) {
    jz -= 1;
    q0 -= 24;
    while (iq[jz] === 0) {
      jz--;
      q0 -= 24;
    }
  } else {
    z = scalbn(z, -q0);
    if (z >= 2 ** 24) {
      const fw2 = i32(2 ** -24 * z);
      iq[jz] = i32(z - 2 ** 24 * fw2);
      jz += 1;
      q0 += 24;
      iq[jz] = fw2;
    } else iq[jz] = i32(z);
  }
  let fw = scalbn(1, q0);
  for (let i = jz; i >= 0; i--) {
    q2[i] = fw * iq[i];
    fw *= 2 ** -24;
  }
  for (let i = jz; i >= 0; i--) {
    let s2 = 0;
    for (let k = 0; k <= jp && k <= jz - i; k++) s2 += PIO2[k] * q2[i + k];
    fq[jz - i] = s2;
  }
  let s = 0;
  for (let i = jz; i >= 0; i--) s += fq[i];
  return [n & 7, ih === 0 ? s : -s];
}

// src/core/eval/rotation.ts
var PROBE_ROTATION = 10;
var PROBE_WARP = fr(0.1);
function probedAngle(a, base, ox, oy, qx, qy) {
  const dx = fr(qx - ox);
  const dy = fr(qy - oy);
  let q2 = fr(atan2f(dy, dx) + HALF_PI_32);
  while (q2 < -PI_32) q2 = fr(q2 + TWO_PI_32);
  while (q2 > PI_32) q2 = fr(q2 - TWO_PI_32);
  const parent = fr(fr(q2 * 180) / PI_32);
  return fr(fr(a + parent) + base);
}
function rotationCS(theta, scale) {
  const r = radians32(theta);
  return [fr(scale * cosf(r)), fr(scale * sinf(r))];
}

// src/core/eval/render-order.ts
var EXACT_LIMIT = 2 ** 53;
var RenderOrderer = class {
  groups;
  position = 0;
  constructor(model) {
    const g = model.groups;
    this.groups = g.objects.map((objects, gi) => {
      const n = objects.length;
      let scale = 1;
      while (scale < n) scale *= 2;
      return {
        kind: Uint8Array.from(objects, (o) => o.kind),
        index: Int32Array.from(objects, (o) => o.index),
        nested: Int32Array.from(objects, (o) => o.nestedGroup),
        offscreen: Int32Array.from(
          objects,
          (o) => o.kind === 1 ? model.parts.offscreen[o.index] : -1
        ),
        min: g.minDrawOrder[gi],
        scale,
        raw: new Float64Array(n),
        keys: new Float64Array(n)
      };
    });
  }
  /** Assigns drawable and offscreen render orders from the current draw orders. */
  compute(s) {
    this.position = 0;
    if (this.groups.length > 0) this.emit(s, 0);
  }
  emit(s, gi) {
    const g = this.groups[gi];
    const n = g.keys.length;
    const { kind: kind2, index, min, scale, raw, keys } = g;
    let lo = Infinity;
    let hi = -Infinity;
    for (let f = 0; f < n; f++) {
      const o = index[f];
      let key;
      if (kind2[f] === 0) key = s.drawableActive[o] ? s.drawableDrawOrder[o] : min;
      else key = s.partActive[o] ? s.partDrawOrder[o] : min;
      raw[f] = key;
      if (key < lo) lo = key;
      if (key > hi) hi = key;
    }
    if ((hi - lo + 1) * scale > EXACT_LIMIT) {
      this.emitWide(s, g);
      return;
    }
    for (let f = 0; f < n; f++) keys[f] = (raw[f] - lo) * scale + f;
    keys.sort();
    for (let j = 0; j < n; j++) {
      const f = keys[j] % scale;
      this.place(s, g, f);
    }
  }
  /** Fallback for key spreads too wide for composite keys (not seen in practice). */
  emitWide(s, g) {
    const order = Array.from({ length: g.keys.length }, (_, f) => f);
    order.sort((a, b) => g.raw[a] - g.raw[b] || a - b);
    for (const f of order) this.place(s, g, f);
  }
  place(s, g, f) {
    if (g.kind[f] === 0) {
      s.drawableRenderOrder[g.index[f]] = this.position++;
    } else {
      const off = g.offscreen[f];
      if (off >= 0) s.offscreenRenderOrder[off] = this.position++;
      this.emit(s, g.nested[f]);
    }
  }
};

// src/core/eval/plan.ts
var plans = /* @__PURE__ */ new WeakMap();
var plansWithoutBlendShapes = /* @__PURE__ */ new WeakMap();
function planFor(model, blendShapes = true) {
  const cache = blendShapes ? plans : plansWithoutBlendShapes;
  let p = cache.get(model);
  if (!p) {
    p = buildPlan(model, blendShapes);
    cache.set(model, p);
  }
  return p;
}
function blendShapeLists(m, blendShapes) {
  if (blendShapes) return m.blendShapes;
  const none2 = (lists) => lists.map(() => []);
  const b = m.blendShapes;
  return {
    warp: none2(b.warp),
    mesh: none2(b.mesh),
    part: none2(b.part),
    rotation: none2(b.rotation),
    glue: none2(b.glue),
    offscreen: none2(b.offscreen)
  };
}
function fold(values) {
  const c = values.length ? values[0] : NaN;
  for (let i = 1; i < values.length; i++) if (!Object.is(values[i], c)) return null;
  if (!Number.isFinite(c)) return null;
  if (c === 0) return { constant: 0, foldActive: Infinity };
  const e = Math.log2(Math.abs(c));
  return { constant: c, foldActive: Number.isInteger(e) && e >= 0 ? 1 : 0 };
}
function allZero(values) {
  for (let i = 0; i < values.length; i++) if (values[i] !== 0) return false;
  return true;
}
function sameArrays(a, b) {
  return a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
}
function sameProp(a, b) {
  return Object.is(a.constant, b.constant) && a.foldActive === b.foldActive && sameArrays(a.values, b.values) && a.blendSlots.length === b.blendSlots.length && a.blendSlots.every((x, i) => x === b.blendSlots[i]) && a.blendValues.every((x, i) => sameArrays(x, b.blendValues[i]));
}
function shareEqualNeighbours(props) {
  for (let ch = 1; ch < props.length; ch++)
    if (sameProp(props[ch], props[ch - 1])) props[ch] = props[ch - 1];
  return props;
}
function finiteWeights(b) {
  for (const c of b.constraints)
    for (let i = 0; i < c.weights.length; i++) if (!Number.isFinite(c.weights[i])) return false;
  return true;
}
var ValueBuilder = class {
  constructor(m, bs = m.blendShapes) {
    this.m = m;
    this.bs = bs;
    this.v = m.version;
  }
  v;
  keyformCount(band) {
    return this.m.bands[band].keyformCount;
  }
  /**
   * Scalar property from a per-keyform accessor. `withBlends` = blend shapes
   * apply to it; `drawOrder` = its interpolated value is folded whatever its
   * blend shapes (see the module comment). `blendAt` reads the blend-shape
   * keyforms when they are not in the same array as the normal ones
   * (offscreens: normal keyforms through the owner part's, blend-shape
   * keyforms straight from the offscreen keyforms).
   */
  scalar(band, first, list, withBlends, at2, drawOrder = false, blendAt = at2) {
    const n = this.keyformCount(band);
    const values = Float32Array.from({ length: n }, (_, o) => at2(first + o));
    const blend = withBlends ? list.map(
      (b) => Float32Array.from(
        { length: b.keys.length },
        (_, k) => k === b.baseKey ? 0 : blendAt(b.firstKeyform + k)
      )
    ) : [];
    const keep = blend.map((_, j) => j).filter((j) => !(allZero(blend[j]) && finiteWeights(list[j])));
    const folded = keep.length === 0 || drawOrder ? fold(values) : null;
    return {
      values,
      blendSlots: Int32Array.from(keep),
      blendValues: keep.map((j) => blend[j]),
      constant: folded ? folded.constant : NaN,
      foldActive: folded ? folded.foldActive : -1
    };
  }
  colorProps(band, first, list, withBlends, idx) {
    if (this.v < 4) return [];
    const m = this.m;
    const out = [];
    for (let ch = 0; ch < 3; ch++)
      out.push(
        this.scalar(
          band,
          first,
          list,
          withBlends,
          (k) => m.multiplyColors[idx.multiply[k] * 3 + ch]
        )
      );
    for (let ch = 0; ch < 3; ch++)
      out.push(
        this.scalar(band, first, list, withBlends, (k) => m.screenColors[idx.screen[k] * 3 + ch])
      );
    return shareEqualNeighbours(out);
  }
  /** Per normal keyform: 1 if its run of `length` floats holds no −0. */
  plainRuns(offsets, length2) {
    const positions = this.m.positions;
    return Uint8Array.from(offsets, (o) => {
      for (let i = o; i < o + length2; i++)
        if (positions[i] === 0 && 1 / positions[i] < 0) return 0;
      return 1;
    });
  }
  /** Deformer i's values: warps' −0 flags, opacity, colors, rotation values, and the props list. */
  deformer(i, positionOffsets, gridLength) {
    const m = this.m;
    const kf = m.keyforms;
    const d = m.deformers;
    const band = d.band[i];
    const k = d.kindIndex[i];
    const blend = this.v >= 5;
    let values;
    if (d.kind[i] === WARP_KIND) {
      const first = m.warps.firstKeyform[k];
      const list = this.bs.warp[k];
      values = {
        plainRun: this.plainRuns(positionOffsets, gridLength),
        opacity: this.scalar(band, first, list, blend, (x) => kf.warpOpacity[x]),
        colors: this.colorProps(band, first, list, blend, kf.warpColors),
        angle: none(),
        originX: none(),
        originY: none(),
        scale: none()
      };
    } else {
      const first = m.rotations.firstKeyform[k];
      const list = this.bs.rotation[k];
      values = {
        plainRun: new Uint8Array(0),
        opacity: this.scalar(band, first, list, blend, (x) => kf.rotationOpacity[x]),
        colors: this.colorProps(band, first, list, blend, kf.rotationColors),
        angle: this.scalar(band, first, list, blend, (x) => kf.rotationAngle[x]),
        originX: this.scalar(band, first, list, blend, (x) => kf.rotationOriginX[x]),
        originY: this.scalar(band, first, list, blend, (x) => kf.rotationOriginY[x]),
        scale: this.scalar(band, first, list, blend, (x) => kf.rotationScale[x])
      };
    }
    const rotation = d.kind[i] === WARP_KIND ? [] : [values.angle, values.originX, values.originY, values.scale];
    return {
      ...values,
      props: shareEqualNeighbours([values.opacity, ...sixColors(values.colors), ...rotation])
    };
  }
  /** Mesh i's values: −0 flags, opacity, draw order, colors, and the props list. */
  mesh(i, positionOffsets) {
    const m = this.m;
    const kf = m.keyforms;
    const me = m.meshes;
    const band = me.band[i];
    const first = me.firstKeyform[i];
    const list = this.bs.mesh[i];
    const full = this.v >= 5;
    const opacity = this.scalar(band, first, list, full, (x) => kf.meshOpacity[x]);
    const drawOrder = this.scalar(band, first, list, full, (x) => kf.meshDrawOrder[x], true);
    const colors = this.colorProps(band, first, list, full, kf.meshColors);
    return {
      plainRun: this.plainRuns(positionOffsets, 2 * me.vertexCount[i]),
      opacity,
      drawOrder,
      colors,
      props: shareEqualNeighbours([opacity, drawOrder, ...sixColors(colors)])
    };
  }
  /** Part p's draw order. */
  part(p) {
    const m = this.m;
    return this.scalar(
      m.parts.band[p],
      m.parts.firstKeyform[p],
      this.bs.part[p],
      this.v >= 5,
      (x) => m.keyforms.partDrawOrder[x],
      true
    );
  }
  /** Glue g's intensity. */
  glue(g) {
    const m = this.m;
    return this.scalar(
      m.glues.band[g],
      m.glues.firstKeyform[g],
      this.bs.glue[g],
      this.v >= 5,
      (x) => m.keyforms.glueIntensity[x]
    );
  }
  /**
   * Offscreen o's values. Its normal keyforms are its owner part's, through
   * the part→offscreen keyform map (−1: all zero); its blend shapes are its own, from the
   * offscreen targets (count 37), never the owner part's. Their
   * keyforms are offscreen keyforms, read directly. The colors of those
   * blend-shape keyforms use each keyform's own multiply and screen indices,
   * as for other targets' blend-shape keyforms. Whether the runtime reads
   * these or the first index + position is not settled: the files studied
   * do not tell them apart.
   */
  offscreen(o) {
    const m = this.m;
    const kf = m.keyforms;
    const owner = m.offscreens.part[o];
    const band = m.parts.band[owner];
    const first = m.parts.firstKeyform[owner];
    const list = this.bs.offscreen[o];
    const map = kf.partOffscreenKeyform;
    const idx = kf.offscreenColors;
    const prop = (read) => this.scalar(band, first, list, true, (k) => map[k] >= 0 ? read(map[k]) : 0, false, read);
    const colors = [];
    for (let ch = 0; ch < 3; ch++)
      colors.push(prop((ok) => m.multiplyColors[idx.multiply[ok] * 3 + ch]));
    for (let ch = 0; ch < 3; ch++)
      colors.push(prop((ok) => m.screenColors[idx.screen[ok] * 3 + ch]));
    const opacity = prop((ok) => kf.offscreenOpacity[ok]);
    return { opacity, colors, props: shareEqualNeighbours([opacity, ...colors]) };
  }
};
function fixed(value) {
  return {
    values: Float32Array.of(value),
    blendSlots: new Int32Array(0),
    blendValues: [],
    constant: value,
    foldActive: Infinity
  };
}
var none = () => fixed(0);
var sixColors = (colors) => colors.length ? colors : [fixed(1), fixed(1), fixed(1), fixed(0), fixed(0), fixed(0)];
function refreshPlan(model, kind2, index) {
  const on = plans.get(model);
  const off = plansWithoutBlendShapes.get(model);
  if (on) refreshObject(on, new ValueBuilder(model), kind2, index);
  if (off) refreshObject(off, new ValueBuilder(model, blendShapeLists(model, false)), kind2, index);
}
function refreshObject(plan, b, kind2, index) {
  switch (kind2) {
    case "deformer": {
      const d = plan.deformers[index];
      Object.assign(d, b.deformer(index, d.positionOffsets, d.gridLength));
      break;
    }
    case "mesh": {
      const me = plan.meshes[index];
      Object.assign(me, b.mesh(index, me.positionOffsets));
      break;
    }
    case "part": {
      const p = plan.parts[index];
      p.drawOrder = b.part(index);
      p.props = [p.drawOrder];
      break;
    }
    case "glue": {
      const g = plan.glues[index];
      g.intensity = b.glue(index);
      g.props = [g.intensity];
      break;
    }
    case "offscreen":
      Object.assign(plan.offscreens[index], b.offscreen(index));
      break;
  }
}
function buildPlan(m, blendShapes) {
  const kf = m.keyforms;
  const bs = blendShapeLists(m, blendShapes);
  const values = new ValueBuilder(m, bs);
  const blends = [];
  const blendIndex = /* @__PURE__ */ new Map();
  const register = (list, firstPosition) => Int32Array.from(list, (b) => {
    let i = blendIndex.get(b);
    if (i === void 0) {
      i = blends.length;
      const offsets = firstPosition ? Int32Array.from(
        { length: b.keys.length },
        (_, k) => k === b.baseKey ? -1 : firstPosition[b.firstKeyform + k]
      ) : new Int32Array(0);
      blends.push({ binding: b, positionOffsets: offsets });
      blendIndex.set(b, i);
    }
    return i;
  });
  const keyformCount = (band) => m.bands[band].keyformCount;
  const deformers = [];
  const d = m.deformers;
  for (let i = 0; i < d.ids.length; i++) {
    const band = d.band[i];
    const k = d.kindIndex[i];
    if (d.kind[i] === WARP_KIND) {
      const first = m.warps.firstKeyform[k];
      const R = m.warps.rows[k];
      const C = m.warps.columns[k];
      const positionOffsets = Int32Array.from(
        { length: keyformCount(band) },
        (_, o) => kf.warpFirstPosition[first + o]
      );
      const gridLength = 2 * (R + 1) * (C + 1);
      deformers.push({
        kind: 0,
        band,
        blends: register(bs.warp[k], kf.warpFirstPosition),
        positionOffsets,
        gridLength,
        rows: R,
        columns: C,
        bilinear: m.warps.bilinear[k] === 1,
        baseAngle: 0,
        firstKeyform: first,
        ...values.deformer(i, positionOffsets, gridLength)
      });
    } else {
      const first = m.rotations.firstKeyform[k];
      const positionOffsets = new Int32Array(0);
      deformers.push({
        kind: 1,
        band,
        blends: register(bs.rotation[k], null),
        positionOffsets,
        gridLength: 0,
        rows: 0,
        columns: 0,
        bilinear: false,
        baseAngle: m.rotations.baseAngle[k],
        firstKeyform: first,
        ...values.deformer(i, positionOffsets, 0)
      });
    }
  }
  const meshes = [];
  const me = m.meshes;
  for (let i = 0; i < me.ids.length; i++) {
    const band = me.band[i];
    const first = me.firstKeyform[i];
    const positionOffsets = Int32Array.from(
      { length: keyformCount(band) },
      (_, o) => kf.meshFirstPosition[first + o]
    );
    meshes.push({
      band,
      blends: register(bs.mesh[i], kf.meshFirstPosition),
      positionOffsets,
      ...values.mesh(i, positionOffsets)
    });
  }
  const parts = m.parts.ids.map((_, p) => {
    const drawOrder = values.part(p);
    return {
      band: m.parts.band[p],
      blends: register(bs.part[p], null),
      drawOrder,
      props: [drawOrder]
    };
  });
  const glues = m.glues.ids.map((_, g) => {
    const intensity = values.glue(g);
    return {
      band: m.glues.band[g],
      blends: register(bs.glue[g], null),
      intensity,
      props: [intensity]
    };
  });
  const offscreens = Array.from(m.offscreens.part, (owner, o) => {
    const chain = [];
    for (let p = m.parts.parent[owner]; p >= 0; p = m.parts.parent[p]) {
      if (m.parts.offscreen[p] >= 0) break;
      chain.push(p);
    }
    return {
      owner,
      band: m.parts.band[owner],
      blends: register(bs.offscreen[o], null),
      partChain: Int32Array.from(chain),
      ...values.offscreen(o)
    };
  });
  const glueMeshes = /* @__PURE__ */ new Set();
  for (let g = 0; g < m.glues.ids.length; g++) {
    glueMeshes.add(m.glues.meshA[g]);
    glueMeshes.add(m.glues.meshB[g]);
  }
  return {
    blends,
    deformers,
    meshes,
    parts,
    glues,
    offscreens,
    maxBandBindings: m.bands.reduce((a, b) => Math.max(a, b.bindings.length), 0),
    glueMeshes: Int32Array.from([...glueMeshes].sort((a, b) => a - b))
  };
}

// src/core/eval/warp-map.ts
function warpAffineSetup(p, g, R, C, coef) {
  const ib = g + 2 * C;
  const ic = g + 2 * (R * (C + 1));
  const id = g + 2 * (R * (C + 1) + C);
  for (let k = 0; k < 2; k++) {
    const a = p[g + k];
    const b = p[ib + k];
    const c = p[ic + k];
    const d = p[id + k];
    const D1 = fr(d - a);
    const D2 = fr(b - c);
    coef[2 + k] = fr(fr(D1 + D2) * 0.5);
    coef[4 + k] = fr(fr(D1 - D2) * 0.5);
    const m = fr(fr(fr(fr(a + b) + c) + d) * 0.25);
    coef[k] = fr(m - fr(D1 * 0.5));
  }
}
function affineAt(coef, U, V, out, o) {
  out[o] = fr(fr(coef[0] + fr(U * coef[2])) + fr(V * coef[4]));
  out[o + 1] = fr(fr(coef[1] + fr(U * coef[3])) + fr(V * coef[5]));
}
var ownCoef = new Float32Array(6);
var corner = new Float32Array(8);
function setCorner(p, g, C, coef, slot, gc, gr, U, V) {
  if (gc >= 0 && gr >= 0) {
    const i = g + 2 * (gr * (C + 1) + gc);
    corner[slot] = p[i];
    corner[slot + 1] = p[i + 1];
  } else {
    affineAt(coef, U, V, corner, slot);
  }
}
var axisOut = { t0: 0, t1: 0, g0: 0, g1: 0, x: 0 };
function bandAxis(t, n) {
  const a = axisOut;
  if (t <= 0) {
    a.t0 = -2;
    a.t1 = 0;
    a.g0 = -1;
    a.g1 = 0;
    a.x = fr(fr(t - a.t0) / fr(a.t1 - a.t0));
  } else if (t >= 1) {
    a.t0 = 1;
    a.t1 = 3;
    a.g0 = n;
    a.g1 = -1;
    a.x = fr(fr(t - a.t0) / fr(a.t1 - a.t0));
  } else {
    const T = fr(t * n);
    const k = Math.min(Math.floor(T), n - 1);
    a.t0 = fr(k / n);
    a.t1 = fr((k + 1) / n);
    a.g0 = k;
    a.g1 = k + 1;
    a.x = fr(T - k);
  }
}
function warpOutside(p, g, R, C, u, v, out, o, coef) {
  if (!coef) {
    warpAffineSetup(p, g, R, C, ownCoef);
    coef = ownCoef;
  }
  if (u <= -2 || u >= 3 || v <= -2 || v >= 3) {
    affineAt(coef, u, v, out, o);
    return;
  }
  bandAxis(u, C);
  const u0 = axisOut.t0;
  const u1 = axisOut.t1;
  const gc0 = axisOut.g0;
  const gc1 = axisOut.g1;
  const x = axisOut.x;
  bandAxis(v, R);
  const v0 = axisOut.t0;
  const v1 = axisOut.t1;
  const gr0 = axisOut.g0;
  const gr1 = axisOut.g1;
  const y = axisOut.x;
  setCorner(p, g, C, coef, 0, gc0, gr0, u0, v0);
  setCorner(p, g, C, coef, 2, gc1, gr0, u1, v0);
  setCorner(p, g, C, coef, 4, gc0, gr1, u0, v1);
  setCorner(p, g, C, coef, 6, gc1, gr1, u1, v1);
  if (fr(x + y) <= 1) {
    for (let k = 0; k < 2; k++) {
      const q00 = corner[k];
      out[o + k] = fr(
        fr(q00 + fr(x * fr(corner[2 + k] - q00))) + fr(y * fr(corner[4 + k] - q00))
      );
    }
  } else {
    const gx = fr(1 - x);
    const gy = fr(1 - y);
    for (let k = 0; k < 2; k++) {
      const q11 = corner[6 + k];
      out[o + k] = fr(
        fr(q11 + fr(gx * fr(corner[4 + k] - q11))) + fr(gy * fr(corner[2 + k] - q11))
      );
    }
  }
}
var single = new Float32Array(2);

// src/core/wasm/assembler.ts
var i322 = 127;
var f322 = 125;
var v128 = 123;
function uleb(n) {
  const out = [];
  let v = n >>> 0;
  do {
    let b = v & 127;
    v >>>= 7;
    if (v) b |= 128;
    out.push(b);
  } while (v);
  return out;
}
function sleb(n) {
  const out = [];
  let v = n | 0;
  for (; ; ) {
    const b = v & 127;
    v >>= 7;
    if (v === 0 && (b & 64) === 0 || v === -1 && (b & 64) !== 0) {
      out.push(b);
      return out;
    }
    out.push(b | 128);
  }
}
function f32Bytes(x) {
  return Array.from(new Uint8Array(new Float32Array([x]).buffer));
}
var mem = (align, offset) => [...uleb(align), ...uleb(offset)];
var simd = (code, ...rest) => [253, ...uleb(code), ...rest];
var op = {
  block: [2, 64],
  loop: [3, 64],
  if: [4, 64],
  else: 5,
  end: 11,
  br: (depth) => [12, ...uleb(depth)],
  brIf: (depth) => [13, ...uleb(depth)],
  call: (fn) => [16, ...uleb(fn)],
  return: 15,
  select: 27,
  get: (local) => [32, ...uleb(local)],
  set: (local) => [33, ...uleb(local)],
  tee: (local) => [34, ...uleb(local)],
  i32Load: (offset = 0) => [40, ...mem(2, offset)],
  f32Load: (offset = 0) => [42, ...mem(2, offset)],
  i32Store: (offset = 0) => [54, ...mem(2, offset)],
  f32Store: (offset = 0) => [56, ...mem(2, offset)],
  i32Const: (v) => [65, ...sleb(v)],
  f32Const: (v) => [67, ...f32Bytes(v)],
  i32Eqz: 69,
  i32LtS: 72,
  i32GtS: 74,
  i32GeS: 78,
  f32Lt: 93,
  f32Gt: 94,
  f32Le: 95,
  f32Ge: 96,
  i32Add: 106,
  i32Sub: 107,
  i32Mul: 108,
  i32And: 113,
  i32Or: 114,
  i32Shl: 116,
  f32Neg: 140,
  f32Add: 146,
  f32Sub: 147,
  f32Mul: 148,
  f32Div: 149,
  i32TruncF32S: 168,
  f32ConvertI32S: 178,
  i32TruncSatF32S: [252, ...uleb(0)],
  memoryCopy: [252, ...uleb(10), 0, 0],
  v128Load: (offset = 0) => simd(0, ...mem(2, offset)),
  v128Store: (offset = 0) => simd(11, ...mem(2, offset)),
  v128Const: (bytes) => simd(12, ...bytes),
  v128Load64Zero: (offset = 0) => simd(93, ...mem(2, offset)),
  v128Load64Lane: (offset, lane) => simd(87, ...mem(2, offset), lane),
  i8x16Shuffle: (lanes2) => simd(13, ...lanes2),
  i32x4Splat: simd(17),
  i32x4ExtractLane: (lane) => simd(27, lane),
  f32x4Lt: simd(67),
  f32x4Le: simd(69),
  f32x4Ge: simd(70),
  v128And: simd(78),
  v128Xor: simd(81),
  v128Bitselect: simd(82),
  i32x4AllTrue: simd(163),
  i32x4Bitmask: simd(164),
  f32x4ExtractLane: (lane) => simd(31, lane),
  i32x4MaxS: simd(184),
  i32x4Shl: simd(171),
  i32x4Add: simd(174),
  i32x4Mul: simd(181),
  i32x4MinS: simd(182),
  i32x4TruncSatF32x4S: simd(248),
  f32x4ConvertI32x4S: simd(250),
  f32x4Splat: simd(19),
  f32x4Add: simd(228),
  f32x4Sub: simd(229),
  f32x4Mul: simd(230)
};
function flatten(code, out) {
  if (typeof code === "number") out.push(code);
  else for (const c of code) flatten(c, out);
  return out;
}
var vec = (items) => [...uleb(items.length), ...items.flat()];
var name = (s) => {
  const bytes = Array.from(s, (ch) => ch.charCodeAt(0) & 127);
  return [...uleb(bytes.length), ...bytes];
};
var section = (id, body) => [id, ...uleb(body.length), ...body];
function localGroups(locals) {
  const groups = [];
  let i = 0;
  while (i < locals.length) {
    let j = i;
    while (j < locals.length && locals[j] === locals[i]) j++;
    groups.push([...uleb(j - i), locals[i]]);
    i = j;
  }
  return groups;
}
function assembleModule(functions, minPages = 1) {
  const types = functions.map((f) => [
    96,
    ...vec(f.params.map((p) => [p])),
    ...vec(f.results.map((r) => [r]))
  ]);
  const memoryImport = [...name("env"), ...name("memory"), 2, 0, ...uleb(minPages)];
  const bodies = functions.map((f) => {
    const body = [...vec(localGroups(f.locals)), ...flatten(f.body, []), op.end];
    return [...uleb(body.length), ...body];
  });
  return new Uint8Array([
    0,
    97,
    115,
    109,
    1,
    0,
    0,
    0,
    ...section(1, vec(types)),
    ...section(2, vec([memoryImport])),
    ...section(3, vec(functions.map((_, i) => uleb(i)))),
    ...section(7, vec(functions.map((f, i) => [...name(f.name), 0, ...uleb(i)]))),
    ...section(10, vec(bodies))
  ]);
}
function wasmFunction(fnName, params, results, locals, body) {
  const index = {};
  let n = 0;
  for (const k of Object.keys(params)) index[k] = n++;
  for (const k of Object.keys(locals)) index[k] = n++;
  return {
    name: fnName,
    params: Object.values(params),
    results,
    locals: Object.values(locals),
    body: body(index)
  };
}

// src/core/eval/kernels.ts
var affineCoef = new Float32Array(6);
function jsKernels(floats) {
  const h = new Float32Array(floats);
  return {
    kind: "js",
    heap: h,
    copy(dst, src, n) {
      h.copyWithin(dst, src, src + n);
    },
    sum1(dst, a, w, n) {
      for (let k = 0; k < n; k++) h[dst + k] = fr(0 + fr(w * h[a + k]));
    },
    sum2(dst, a, b, wa, wb, n) {
      for (let k = 0; k < n; k++) h[dst + k] = fr(fr(0 + fr(wa * h[a + k])) + fr(wb * h[b + k]));
    },
    sum4(dst, a, b, c, d, w0, w1, w2, w3, n, acc) {
      for (let k = 0; k < n; k++) {
        let r = acc ? h[dst + k] : 0;
        r = fr(r + fr(w0 * h[a + k]));
        r = fr(r + fr(w1 * h[b + k]));
        r = fr(r + fr(w2 * h[c + k]));
        h[dst + k] = fr(r + fr(w3 * h[d + k]));
      }
    },
    blend0(dst, a, w, n) {
      for (let k = 0; k < n; k++) h[dst + k] = fr(h[dst + k] + fr(w * h[a + k]));
    },
    blend1(dst, a, b, wa, wb, w, n) {
      for (let k = 0; k < n; k++) {
        const s = fr(fr(wa * h[a + k]) + fr(wb * h[b + k]));
        h[dst + k] = fr(h[dst + k] + fr(w * s));
      }
    },
    warp(grid, R, C, bilinear, src, dst, count) {
      const stride = 2 * (C + 1);
      let coefReady = false;
      for (let n = 0; n < count; n++) {
        const u = h[src + 2 * n];
        const v = h[src + 2 * n + 1];
        const o = dst + 2 * n;
        if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) {
          if (!coefReady) {
            warpAffineSetup(h, grid, R, C, affineCoef);
            coefReady = true;
          }
          warpOutside(h, grid, R, C, u, v, h, o, affineCoef);
          continue;
        }
        const X = fr(u * C);
        const Y = fr(v * R);
        let c = Math.floor(X);
        if (c > C - 1) c = C - 1;
        let r = Math.floor(Y);
        if (r > R - 1) r = R - 1;
        const x = fr(X - c);
        const y = fr(Y - r);
        const gx = fr(1 - x);
        const gy = fr(1 - y);
        const i00 = grid + r * stride + 2 * c;
        const i10 = i00 + 2;
        const i01 = i00 + stride;
        const i11 = i01 + 2;
        if (bilinear) {
          h[o] = fr(
            fr(
              fr(fr(gy * fr(gx * h[i00])) + fr(gy * fr(x * h[i10]))) + fr(y * fr(gx * h[i01]))
            ) + fr(y * fr(x * h[i11]))
          );
          h[o + 1] = fr(
            fr(
              fr(fr(gy * fr(gx * h[i00 + 1])) + fr(gy * fr(x * h[i10 + 1]))) + fr(y * fr(gx * h[i01 + 1]))
            ) + fr(y * fr(x * h[i11 + 1]))
          );
        } else if (fr(x + y) <= 1) {
          const w = fr(gx - y);
          h[o] = fr(fr(fr(w * h[i00]) + fr(x * h[i10])) + fr(y * h[i01]));
          h[o + 1] = fr(fr(fr(w * h[i00 + 1]) + fr(x * h[i10 + 1])) + fr(y * h[i01 + 1]));
        } else {
          const e = fr(y - gx);
          h[o] = fr(fr(fr(e * h[i11]) + fr(gx * h[i01])) + fr(gy * h[i10]));
          h[o + 1] = fr(fr(fr(e * h[i11 + 1]) + fr(gx * h[i01 + 1])) + fr(gy * h[i10 + 1]));
        }
      }
    },
    rotate(src, dst, count, c, sn, s, ox, oy, mirrorX, mirrorY) {
      for (let n = 0; n < count; n++) {
        const x = mirrorX ? -h[src + 2 * n] : h[src + 2 * n];
        const y = mirrorY ? -h[src + 2 * n + 1] : h[src + 2 * n + 1];
        const rx = fr(fr(c * x) - fr(sn * y));
        const ry = fr(fr(sn * x) + fr(c * y));
        h[dst + 2 * n] = fr(ox + fr(s * rx));
        h[dst + 2 * n + 1] = fr(oy + fr(s * ry));
      }
    },
    flipY(dst, src, n) {
      for (let k = 0; k < n; k += 2) {
        h[dst + k] = h[src + k];
        h[dst + k + 1] = -h[src + k + 1];
      }
    }
  };
}
var FUNCTIONS = [
  "affineSetup",
  "affine",
  "corner",
  "outside",
  "warpOne",
  "copy",
  "sum1",
  "sum2",
  "sum4",
  "blend0",
  "blend1",
  "warp",
  "rotate",
  "flipY"
];
var call = (name2) => op.call(FUNCTIONS.indexOf(name2));
var toBytes = (...locals) => locals.map((l) => [op.get(l), op.i32Const(2), op.i32Shl, op.set(l)]);
var advance = (locals, bytes) => locals.map((l) => [op.get(l), op.i32Const(bytes), op.i32Add, op.set(l)]);
var countedLoop = (n, step, body) => [
  op.block,
  op.loop,
  [op.get(n), op.i32Const(step), op.i32LtS, op.brIf(1)],
  body,
  [op.get(n), op.i32Const(step), op.i32Sub, op.set(n)],
  op.br(0),
  op.end,
  op.end
];
var load = (simd2) => simd2 ? op.v128Load() : op.f32Load();
var store = (simd2) => simd2 ? op.v128Store() : op.f32Store();
var add = (simd2) => simd2 ? op.f32x4Add : op.f32Add;
var zero = (simd2, vzero) => simd2 ? op.get(vzero) : op.f32Const(0);
var term = (w, addr, simd2) => [
  op.get(w),
  op.get(addr),
  load(simd2),
  simd2 ? op.f32x4Mul : op.f32Mul
];
var pairLanes = (a, b) => [a, a, b, b].flatMap((l) => [4 * l, 4 * l + 1, 4 * l + 2, 4 * l + 3]);
var lanes = (...ls) => ls.flatMap((l) => [4 * l, 4 * l + 1, 4 * l + 2, 4 * l + 3]);
var insideTest = (u, v) => [
  [op.get(u), op.f32Const(0), op.f32Ge, op.get(u), op.f32Const(1), op.f32Lt, op.i32And],
  [op.get(v), op.f32Const(0), op.f32Ge, op.i32And, op.get(v), op.f32Const(1), op.f32Lt, op.i32And]
];
var gridPoint = (grid, C, column, row) => [
  op.get(grid),
  row,
  op.get(C),
  op.i32Const(1),
  op.i32Add,
  op.i32Mul,
  column,
  op.i32Add,
  op.i32Const(3),
  op.i32Shl,
  op.i32Add
];
var kernelFunctions = (wide) => [
  // affineSetup(grid, R, C, coef): the affine map's coefficients (§1c.8) from the
  // grid's outer corners a = p(0, 0), b = p(C, 0), c = p(0, R), d = p(C, R): with D1 = d − a and
  // D2 = b − c, A0 = (((a + b) + c) + d)·0.25 − D1·0.5, Bu = (D1 + D2)·0.5, Bv = (D1 − D2)·0.5,
  // for x and y at coef bytes 0/4, 8/12, 16/20.
  wasmFunction(
    "affineSetup",
    { grid: i322, R: i322, C: i322, coef: i322 },
    [],
    { ib: i322, ic: i322, id: i322, a: f322, b: f322, c: f322, d: f322, D1: f322, D2: f322 },
    (v) => {
      const coord = (k) => [
        [op.get(v.grid), op.f32Load(k), op.set(v.a), op.get(v.ib), op.f32Load(k), op.set(v.b)],
        [op.get(v.ic), op.f32Load(k), op.set(v.c), op.get(v.id), op.f32Load(k), op.set(v.d)],
        [op.get(v.d), op.get(v.a), op.f32Sub, op.set(v.D1)],
        [op.get(v.b), op.get(v.c), op.f32Sub, op.set(v.D2)],
        // A0 = (((a + b) + c) + d)·0.25 − D1·0.5
        [op.get(v.coef), op.get(v.a), op.get(v.b), op.f32Add, op.get(v.c), op.f32Add],
        [op.get(v.d), op.f32Add, op.f32Const(0.25), op.f32Mul],
        [op.get(v.D1), op.f32Const(0.5), op.f32Mul, op.f32Sub, op.f32Store(k)],
        // Bu = (D1 + D2)·0.5, Bv = (D1 − D2)·0.5
        [op.get(v.coef), op.get(v.D1), op.get(v.D2), op.f32Add, op.f32Const(0.5), op.f32Mul],
        op.f32Store(8 + k),
        [op.get(v.coef), op.get(v.D1), op.get(v.D2), op.f32Sub, op.f32Const(0.5), op.f32Mul],
        op.f32Store(16 + k)
      ];
      return [
        [gridPoint(v.grid, v.C, op.get(v.C), op.i32Const(0)), op.set(v.ib)],
        [gridPoint(v.grid, v.C, op.i32Const(0), op.get(v.R)), op.set(v.ic)],
        [gridPoint(v.grid, v.C, op.get(v.C), op.get(v.R)), op.set(v.id)],
        coord(0),
        coord(4)
      ];
    }
  ),
  // affine(u, v, coef, out): Aff(u, v) = (A0 + u·Bu) + v·Bv per coordinate.
  wasmFunction(
    "affine",
    { u: f322, v: f322, coef: i322, out: i322 },
    [],
    {},
    (v) => [0, 4].map((k) => [
      [op.get(v.out), op.get(v.coef), op.f32Load(k)],
      [op.get(v.u), op.get(v.coef), op.f32Load(8 + k), op.f32Mul],
      op.f32Add,
      [op.get(v.v), op.get(v.coef), op.f32Load(16 + k), op.f32Mul],
      op.f32Add,
      op.f32Store(k)
    ])
  ),
  // corner(grid, C, gc, gr, cu, cv, coef, out): grid point (gc, gr), or A(cu, cv) if either
  // index is −1.
  wasmFunction(
    "corner",
    { grid: i322, C: i322, gc: i322, gr: i322, cu: f322, cv: f322, coef: i322, out: i322 },
    [],
    { a: i322 },
    (v) => [
      [op.get(v.gc), op.i32Const(0), op.i32GeS, op.get(v.gr), op.i32Const(0), op.i32GeS, op.i32And],
      op.if,
      [gridPoint(v.grid, v.C, op.get(v.gc), op.get(v.gr)), op.set(v.a)],
      [op.get(v.out), op.get(v.a), op.f32Load(0), op.f32Store(0)],
      [op.get(v.out), op.get(v.a), op.f32Load(4), op.f32Store(4)],
      op.else,
      [op.get(v.cu), op.get(v.cv), op.get(v.coef), op.get(v.out), call("affine")],
      op.end
    ]
  ),
  // outside(grid, R, C, u, v, dst, scratch): a point outside [0, 1)², in the far region or the
  // near band. scratch: corners P00, P10, P01, P11 at bytes 0–31, affine coefficients at 32–55.
  wasmFunction(
    "outside",
    { grid: i322, R: i322, C: i322, u: f322, v: f322, dst: i322, scratch: i322 },
    [],
    {
      gc0: i322,
      gc1: i322,
      gr0: i322,
      gr1: i322,
      c: i322,
      coef: i322,
      u0: f322,
      u1: f322,
      v0: f322,
      v1: f322,
      fx: f322,
      fy: f322,
      gx: f322,
      gy: f322,
      p: f322,
      T: f322
    },
    (v) => {
      const axis = (x, n, x0, x1, g0, g1, frac) => [
        [op.get(x), op.f32Const(0), op.f32Le],
        op.if,
        [op.f32Const(-2), op.set(x0), op.f32Const(0), op.set(x1)],
        [op.i32Const(-1), op.set(g0), op.i32Const(0), op.set(g1)],
        [op.get(x), op.get(x0), op.f32Sub, op.get(x1), op.get(x0), op.f32Sub, op.f32Div],
        op.set(frac),
        op.else,
        [op.get(x), op.f32Const(1), op.f32Ge],
        op.if,
        [op.f32Const(1), op.set(x0), op.f32Const(3), op.set(x1)],
        [op.get(n), op.set(g0), op.i32Const(-1), op.set(g1)],
        [op.get(x), op.get(x0), op.f32Sub, op.get(x1), op.get(x0), op.f32Sub, op.f32Div],
        op.set(frac),
        op.else,
        // T = x·n; c = min(floor(T), n − 1); x0 = c / n; x1 = (c + 1) / n; frac = T − c
        [op.get(n), op.i32Const(1), op.i32Sub],
        [op.get(x), op.get(n), op.f32ConvertI32S, op.f32Mul, op.tee(v.T)],
        [op.i32TruncSatF32S, op.tee(v.c)],
        [op.get(v.c), op.get(n), op.i32Const(1), op.i32Sub, op.i32GtS, op.select, op.set(v.c)],
        [op.get(v.c), op.f32ConvertI32S, op.get(n), op.f32ConvertI32S, op.f32Div, op.set(x0)],
        [op.get(v.c), op.i32Const(1), op.i32Add, op.f32ConvertI32S],
        [op.get(n), op.f32ConvertI32S, op.f32Div, op.set(x1)],
        [op.get(v.c), op.set(g0), op.get(v.c), op.i32Const(1), op.i32Add, op.set(g1)],
        [op.get(v.T), op.get(v.c), op.f32ConvertI32S, op.f32Sub, op.set(frac)],
        op.end,
        op.end
      ];
      const corner2 = (gc, gr, cu, cv, slot) => [
        [
          op.get(v.grid),
          op.get(v.C),
          op.get(gc),
          op.get(gr),
          op.get(cu),
          op.get(cv),
          op.get(v.coef)
        ],
        [op.get(v.scratch), op.i32Const(slot), op.i32Add, call("corner")]
      ];
      const tri = (k, base, wa, pa, wb, pb) => [
        op.get(v.dst),
        [op.get(v.scratch), op.f32Load(base + k), op.tee(v.p)],
        [op.get(wa), op.get(v.scratch), op.f32Load(pa + k), op.get(v.p), op.f32Sub, op.f32Mul],
        op.f32Add,
        [op.get(wb), op.get(v.scratch), op.f32Load(pb + k), op.get(v.p), op.f32Sub, op.f32Mul],
        op.f32Add,
        op.f32Store(k)
      ];
      return [
        [op.get(v.scratch), op.i32Const(32), op.i32Add, op.set(v.coef)],
        // Far region (u ≤ −2, u ≥ 3, v ≤ −2 or v ≥ 3): the affine map itself.
        [op.get(v.u), op.f32Const(-2), op.f32Le, op.get(v.u), op.f32Const(3), op.f32Ge, op.i32Or],
        [op.get(v.v), op.f32Const(-2), op.f32Le, op.i32Or, op.get(v.v), op.f32Const(3), op.f32Ge],
        op.i32Or,
        op.if,
        [op.get(v.u), op.get(v.v), op.get(v.coef), op.get(v.dst), call("affine")],
        op.return,
        op.end,
        axis(v.u, v.C, v.u0, v.u1, v.gc0, v.gc1, v.fx),
        axis(v.v, v.R, v.v0, v.v1, v.gr0, v.gr1, v.fy),
        corner2(v.gc0, v.gr0, v.u0, v.v0, 0),
        corner2(v.gc1, v.gr0, v.u1, v.v0, 8),
        corner2(v.gc0, v.gr1, v.u0, v.v1, 16),
        corner2(v.gc1, v.gr1, v.u1, v.v1, 24),
        [op.get(v.fx), op.get(v.fy), op.f32Add, op.f32Const(1), op.f32Le],
        op.if,
        tri(0, 0, v.fx, 8, v.fy, 16),
        tri(4, 0, v.fx, 8, v.fy, 16),
        op.else,
        [op.f32Const(1), op.get(v.fx), op.f32Sub, op.set(v.gx)],
        [op.f32Const(1), op.get(v.fy), op.f32Sub, op.set(v.gy)],
        tri(0, 24, v.gx, 16, v.gy, 8),
        tri(4, 24, v.gx, 16, v.gy, 8),
        op.end
      ];
    }
  ),
  // warpOne(grid, R, C, bilinear, src, dst, scratch): one point, any region (byte addresses).
  wasmFunction(
    "warpOne",
    { grid: i322, R: i322, C: i322, bilinear: i322, src: i322, dst: i322, scratch: i322 },
    [],
    {
      c: i322,
      r: i322,
      i00: i322,
      i01: i322,
      tri: i322,
      base: i322,
      pa: i322,
      pb: i322,
      u: f322,
      v: f322,
      X: f322,
      Y: f322,
      fx: f322,
      fy: f322,
      gx: f322,
      gy: f322,
      w0: f322,
      wa: f322,
      wb: f322
    },
    (v) => {
      const cell = (value, cells, scaled, local) => [
        [op.get(value), op.get(cells), op.f32ConvertI32S, op.f32Mul, op.set(scaled)],
        [
          op.get(cells),
          op.i32Const(1),
          op.i32Sub,
          op.get(scaled),
          op.i32TruncSatF32S,
          op.tee(local)
        ],
        [
          op.get(local),
          op.get(cells),
          op.i32Const(1),
          op.i32Sub,
          op.i32GtS,
          op.select,
          op.set(local)
        ]
      ];
      const quadTerm = (row, column, at2, offset) => [
        op.get(row),
        [op.get(column), op.get(at2), op.f32Load(offset), op.f32Mul],
        op.f32Mul
      ];
      const bilinearCoord = (k) => [
        op.get(v.dst),
        quadTerm(v.gy, v.gx, v.i00, k),
        quadTerm(v.gy, v.fx, v.i00, 8 + k),
        op.f32Add,
        quadTerm(v.fy, v.gx, v.i01, k),
        op.f32Add,
        quadTerm(v.fy, v.fx, v.i01, 8 + k),
        op.f32Add,
        op.f32Store(k)
      ];
      const triangleCoord = (k) => [
        op.get(v.dst),
        [op.get(v.w0), op.get(v.base), op.f32Load(k), op.f32Mul],
        [op.get(v.wa), op.get(v.pa), op.f32Load(k), op.f32Mul, op.f32Add],
        [op.get(v.wb), op.get(v.pb), op.f32Load(k), op.f32Mul, op.f32Add],
        op.f32Store(k)
      ];
      const pick = (a, b, local) => [
        a,
        b,
        op.get(v.tri),
        op.select,
        op.set(local)
      ];
      return [
        [op.get(v.src), op.f32Load(0), op.set(v.u), op.get(v.src), op.f32Load(4), op.set(v.v)],
        insideTest(v.u, v.v),
        op.if,
        cell(v.u, v.C, v.X, v.c),
        cell(v.v, v.R, v.Y, v.r),
        [op.get(v.X), op.get(v.c), op.f32ConvertI32S, op.f32Sub, op.set(v.fx)],
        [op.get(v.Y), op.get(v.r), op.f32ConvertI32S, op.f32Sub, op.set(v.fy)],
        gridPoint(v.grid, v.C, op.get(v.c), op.get(v.r)),
        [
          op.tee(v.i00),
          op.get(v.C),
          op.i32Const(1),
          op.i32Add,
          op.i32Const(3),
          op.i32Shl,
          op.i32Add,
          op.set(v.i01)
        ],
        [
          op.f32Const(1),
          op.get(v.fx),
          op.f32Sub,
          op.set(v.gx),
          op.f32Const(1),
          op.get(v.fy),
          op.f32Sub,
          op.set(v.gy)
        ],
        op.get(v.bilinear),
        op.if,
        bilinearCoord(0),
        bilinearCoord(4),
        op.else,
        // Lower triangle (fx + fy ≤ 1): ((gx − fy)·P00 + fx·P10) + fy·P01;
        // upper: ((fy − gx)·P11 + gx·P01) + gy·P10. Same operations, chosen operands.
        [op.get(v.fx), op.get(v.fy), op.f32Add, op.f32Const(1), op.f32Le, op.set(v.tri)],
        pick(op.get(v.i00), [op.get(v.i01), op.i32Const(8), op.i32Add], v.base),
        pick([op.get(v.i00), op.i32Const(8), op.i32Add], op.get(v.i01), v.pa),
        pick(op.get(v.i01), [op.get(v.i00), op.i32Const(8), op.i32Add], v.pb),
        pick(
          [op.get(v.gx), op.get(v.fy), op.f32Sub],
          [op.get(v.fy), op.get(v.gx), op.f32Sub],
          v.w0
        ),
        pick(op.get(v.fx), op.get(v.gx), v.wa),
        pick(op.get(v.fy), op.get(v.gy), v.wb),
        triangleCoord(0),
        triangleCoord(4),
        op.end,
        op.else,
        [
          op.get(v.grid),
          op.get(v.R),
          op.get(v.C),
          op.get(v.u),
          op.get(v.v),
          op.get(v.dst),
          op.get(v.scratch)
        ],
        call("outside"),
        op.end
      ];
    }
  ),
  wasmFunction("copy", { dst: i322, src: i322, n: i322 }, [], {}, (v) => [
    [op.get(v.dst), op.i32Const(2), op.i32Shl],
    [op.get(v.src), op.i32Const(2), op.i32Shl],
    [op.get(v.n), op.i32Const(2), op.i32Shl],
    op.memoryCopy
  ]),
  // Corner sums (S2): r ← f32(r + f32(w·Q)) per corner, starting from +0.
  // A v128 local starts as zeros, so `vzero` is +0 in every lane.
  wasmFunction("sum1", { dst: i322, a: i322, w: f322, n: i322 }, [], { vw: v128, vzero: v128 }, (v) => {
    const body = (simd2) => [
      [op.get(v.dst), zero(simd2, v.vzero)],
      [term(simd2 ? v.vw : v.w, v.a, simd2), add(simd2), store(simd2)],
      advance([v.dst, v.a], simd2 ? 16 : 4)
    ];
    return [
      toBytes(v.dst, v.a),
      [op.get(v.w), op.f32x4Splat, op.set(v.vw)],
      countedLoop(v.n, wide ? 4 : 1073741824, body(true)),
      countedLoop(v.n, 1, body(false))
    ];
  }),
  wasmFunction(
    "sum2",
    { dst: i322, a: i322, b: i322, wa: f322, wb: f322, n: i322 },
    [],
    { vwa: v128, vwb: v128, vzero: v128 },
    (v) => {
      const body = (simd2) => [
        [op.get(v.dst), zero(simd2, v.vzero)],
        [term(simd2 ? v.vwa : v.wa, v.a, simd2), add(simd2)],
        [term(simd2 ? v.vwb : v.wb, v.b, simd2), add(simd2), store(simd2)],
        advance([v.dst, v.a, v.b], simd2 ? 16 : 4)
      ];
      return [
        toBytes(v.dst, v.a, v.b),
        [op.get(v.wa), op.f32x4Splat, op.set(v.vwa), op.get(v.wb), op.f32x4Splat, op.set(v.vwb)],
        countedLoop(v.n, wide ? 4 : 1073741824, body(true)),
        countedLoop(v.n, 1, body(false))
      ];
    }
  ),
  wasmFunction(
    "sum4",
    {
      dst: i322,
      a: i322,
      b: i322,
      c: i322,
      d: i322,
      w0: f322,
      w1: f322,
      w2: f322,
      w3: f322,
      n: i322,
      acc: i322
    },
    [],
    { v0: v128, v1: v128, v2: v128, v3: v128, vzero: v128 },
    (v) => {
      const body = (simd2, acc) => [
        op.get(v.dst),
        acc ? [op.get(v.dst), load(simd2)] : zero(simd2, v.vzero),
        [term(simd2 ? v.v0 : v.w0, v.a, simd2), add(simd2)],
        [term(simd2 ? v.v1 : v.w1, v.b, simd2), add(simd2)],
        [term(simd2 ? v.v2 : v.w2, v.c, simd2), add(simd2)],
        [term(simd2 ? v.v3 : v.w3, v.d, simd2), add(simd2), store(simd2)],
        advance([v.dst, v.a, v.b, v.c, v.d], simd2 ? 16 : 4)
      ];
      const loops = (acc) => [
        countedLoop(v.n, wide ? 4 : 1073741824, body(true, acc)),
        countedLoop(v.n, 1, body(false, acc))
      ];
      return [
        toBytes(v.dst, v.a, v.b, v.c, v.d),
        [op.get(v.w0), op.f32x4Splat, op.set(v.v0), op.get(v.w1), op.f32x4Splat, op.set(v.v1)],
        [op.get(v.w2), op.f32x4Splat, op.set(v.v2), op.get(v.w3), op.f32x4Splat, op.set(v.v3)],
        [op.get(v.acc), op.if, loops(true), op.else, loops(false), op.end]
      ];
    }
  ),
  // Blend shapes (§1c.4 with S4): the base keyform reads as zeros, so the step is dst + w·s.
  wasmFunction("blend0", { dst: i322, a: i322, w: f322, n: i322 }, [], { vw: v128 }, (v) => {
    const body = (simd2) => [
      [op.get(v.dst), op.get(v.dst), load(simd2)],
      [term(simd2 ? v.vw : v.w, v.a, simd2), add(simd2), store(simd2)],
      advance([v.dst, v.a], simd2 ? 16 : 4)
    ];
    return [
      toBytes(v.dst, v.a),
      [op.get(v.w), op.f32x4Splat, op.set(v.vw)],
      countedLoop(v.n, wide ? 4 : 1073741824, body(true)),
      countedLoop(v.n, 1, body(false))
    ];
  }),
  // s = f32(f32(wa·a) + f32(wb·b)), then dst + f32(w·s).
  wasmFunction(
    "blend1",
    { dst: i322, a: i322, b: i322, wa: f322, wb: f322, w: f322, n: i322 },
    [],
    { vwa: v128, vwb: v128, vw: v128, vs: v128, fs: f322 },
    (v) => {
      const body = (simd2) => {
        const [wa, wb, w, s] = simd2 ? [v.vwa, v.vwb, v.vw, v.vs] : [v.wa, v.wb, v.w, v.fs];
        return [
          [term(wa, v.a, simd2), term(wb, v.b, simd2), add(simd2), op.set(s)],
          [op.get(v.dst), op.get(v.dst), load(simd2)],
          [op.get(w), op.get(s), simd2 ? op.f32x4Mul : op.f32Mul, add(simd2), store(simd2)],
          advance([v.dst, v.a, v.b], simd2 ? 16 : 4)
        ];
      };
      return [
        toBytes(v.dst, v.a, v.b),
        [op.get(v.wa), op.f32x4Splat, op.set(v.vwa), op.get(v.wb), op.f32x4Splat, op.set(v.vwb)],
        [op.get(v.w), op.f32x4Splat, op.set(v.vw)],
        countedLoop(v.n, wide ? 4 : 1073741824, body(true)),
        countedLoop(v.n, 1, body(false))
      ];
    }
  ),
  // warp: groups of 4 points run 4 lanes wide (cell indices clamped into the grid, so every
  // load stays inside it); lanes whose point is outside [0, 1)² are then redone by `outside`.
  // The last count % 4 points go through warpOne.
  wasmFunction(
    "warp",
    { grid: i322, R: i322, C: i322, bilinear: i322, src: i322, dst: i322, count: i322, scratch: i322 },
    [],
    {
      rowBytes: i322,
      a0: i322,
      a1: i322,
      mask: i322,
      INS: v128,
      vCf: v128,
      vRf: v128,
      vCm1: v128,
      vRm1: v128,
      vRow: v128,
      vGrid: v128,
      vOne: v128,
      vZero: v128,
      A: v128,
      U: v128,
      V: v128,
      X: v128,
      Y: v128,
      CI: v128,
      RI: v128,
      FX: v128,
      FY: v128,
      GX: v128,
      GY: v128,
      ADDR: v128,
      W00: v128,
      W10: v128,
      W01: v128,
      TRI: v128,
      P00: v128,
      P10: v128,
      P01: v128,
      P11: v128,
      M: v128,
      B: v128
    },
    (v) => {
      const pair = (rowOffset, offset) => {
        const at2 = (a) => rowOffset ? [op.get(a), op.get(v.rowBytes), op.i32Add] : op.get(a);
        return [at2(v.a1), at2(v.a0), op.v128Load64Zero(offset), op.v128Load64Lane(offset, 1)];
      };
      const spread = (vec2, h) => [
        op.get(vec2),
        op.get(vec2),
        op.i8x16Shuffle(pairLanes(2 * h, 2 * h + 1))
      ];
      const half = (h, bilinear) => [
        [op.get(v.ADDR), op.i32x4ExtractLane(2 * h), op.set(v.a0)],
        [op.get(v.ADDR), op.i32x4ExtractLane(2 * h + 1), op.set(v.a1)],
        [pair(false, 0), op.set(v.P00), pair(false, 8), op.set(v.P10)],
        [pair(true, 0), op.set(v.P01), pair(true, 8), op.set(v.P11)],
        op.get(v.dst),
        bilinear ? [
          // (((gy·(gx·P00) + gy·(fx·P10)) + fy·(gx·P01)) + fy·(fx·P11))
          [spread(v.GY, h), spread(v.GX, h), op.get(v.P00), op.f32x4Mul, op.f32x4Mul],
          [spread(v.GY, h), spread(v.FX, h), op.get(v.P10), op.f32x4Mul, op.f32x4Mul],
          op.f32x4Add,
          [spread(v.FY, h), spread(v.GX, h), op.get(v.P01), op.f32x4Mul, op.f32x4Mul],
          op.f32x4Add,
          [spread(v.FY, h), spread(v.FX, h), op.get(v.P11), op.f32x4Mul, op.f32x4Mul],
          op.f32x4Add
        ] : [
          // Lower triangle: ((gx − fy)·P00 + fx·P10) + fy·P01;
          // upper: ((fy − gx)·P11 + gx·P01) + gy·P10. W00, W10, W01 hold the chosen weights.
          [spread(v.TRI, h), op.set(v.M)],
          [spread(v.W00, h), op.get(v.P00), op.get(v.P11), op.get(v.M), op.v128Bitselect],
          op.f32x4Mul,
          [spread(v.W10, h), op.get(v.P10), op.get(v.P01), op.get(v.M), op.v128Bitselect],
          [op.f32x4Mul, op.f32x4Add],
          [spread(v.W01, h), op.get(v.P01), op.get(v.P10), op.get(v.M), op.v128Bitselect],
          [op.f32x4Mul, op.f32x4Add]
        ],
        op.v128Store(16 * h)
      ];
      const group = (bilinear) => [
        // X = U·C, Y = V·R; cell (c, r) = min(trunc, n − 1), and ≥ 0 so that lanes of
        // outside points (redone later) still read inside the grid. Fractions, complements.
        [op.get(v.U), op.get(v.vCf), op.f32x4Mul, op.tee(v.X), op.i32x4TruncSatF32x4S],
        [op.get(v.vCm1), op.i32x4MinS, op.get(v.vZero), op.i32x4MaxS, op.set(v.CI)],
        [op.get(v.V), op.get(v.vRf), op.f32x4Mul, op.tee(v.Y), op.i32x4TruncSatF32x4S],
        [op.get(v.vRm1), op.i32x4MinS, op.get(v.vZero), op.i32x4MaxS, op.set(v.RI)],
        [op.get(v.X), op.get(v.CI), op.f32x4ConvertI32x4S, op.f32x4Sub, op.set(v.FX)],
        [op.get(v.Y), op.get(v.RI), op.f32x4ConvertI32x4S, op.f32x4Sub, op.set(v.FY)],
        [op.get(v.vOne), op.get(v.FX), op.f32x4Sub, op.set(v.GX)],
        [op.get(v.vOne), op.get(v.FY), op.f32x4Sub, op.set(v.GY)],
        // Byte address of P00: grid + r·rowBytes + 8c.
        [op.get(v.vGrid), op.get(v.RI), op.get(v.vRow), op.i32x4Mul, op.i32x4Add],
        [op.get(v.CI), op.i32Const(3), op.i32x4Shl, op.i32x4Add, op.set(v.ADDR)],
        bilinear ? [] : [
          // TRI: lower triangle (fx + fy ≤ 1). Weights of the base corner (W00), the
          // second (W10) and the third (W01).
          [op.get(v.FX), op.get(v.FY), op.f32x4Add, op.get(v.vOne), op.f32x4Le, op.set(v.TRI)],
          [op.get(v.GX), op.get(v.FY), op.f32x4Sub, op.get(v.FY), op.get(v.GX), op.f32x4Sub],
          [op.get(v.TRI), op.v128Bitselect, op.set(v.W00)],
          [op.get(v.FX), op.get(v.GX), op.get(v.TRI), op.v128Bitselect, op.set(v.W10)],
          [op.get(v.FY), op.get(v.GY), op.get(v.TRI), op.v128Bitselect, op.set(v.W01)]
        ],
        half(0, bilinear),
        half(1, bilinear)
      ];
      const loop = (bilinear) => countedLoop(v.count, wide ? 4 : 1073741824, [
        [op.get(v.src), op.v128Load(0), op.set(v.A), op.get(v.src), op.v128Load(16), op.set(v.B)],
        [op.get(v.A), op.get(v.B), op.i8x16Shuffle(lanes(0, 2, 4, 6)), op.set(v.U)],
        [op.get(v.A), op.get(v.B), op.i8x16Shuffle(lanes(1, 3, 5, 7)), op.set(v.V)],
        [
          op.get(v.U),
          op.get(v.vZero),
          op.f32x4Ge,
          op.get(v.U),
          op.get(v.vOne),
          op.f32x4Lt,
          op.v128And
        ],
        [
          op.get(v.V),
          op.get(v.vZero),
          op.f32x4Ge,
          op.v128And,
          op.get(v.V),
          op.get(v.vOne),
          op.f32x4Lt,
          op.v128And
        ],
        op.set(v.INS),
        group(bilinear),
        // Redo the lanes whose point is outside the grid (inputs taken from U, V: the
        // stores above may have overwritten src when mapping in place).
        [op.get(v.INS), op.i32x4Bitmask, op.tee(v.mask), op.i32Const(15), op.i32LtS],
        op.if,
        [0, 1, 2, 3].map((j) => [
          [op.get(v.mask), op.i32Const(1 << j), op.i32And, op.i32Eqz],
          op.if,
          [op.get(v.grid), op.get(v.R), op.get(v.C)],
          [op.get(v.U), op.f32x4ExtractLane(j), op.get(v.V), op.f32x4ExtractLane(j)],
          [op.get(v.dst), op.i32Const(8 * j), op.i32Add, op.get(v.scratch), call("outside")],
          op.end
        ]),
        op.end,
        advance([v.src, v.dst], 32)
      ]);
      return [
        toBytes(v.grid, v.src, v.dst, v.scratch),
        [op.get(v.C), op.i32Const(1), op.i32Add, op.i32Const(3), op.i32Shl, op.set(v.rowBytes)],
        [op.get(v.C), op.f32ConvertI32S, op.f32x4Splat, op.set(v.vCf)],
        [op.get(v.R), op.f32ConvertI32S, op.f32x4Splat, op.set(v.vRf)],
        [op.get(v.C), op.i32Const(1), op.i32Sub, op.i32x4Splat, op.set(v.vCm1)],
        [op.get(v.R), op.i32Const(1), op.i32Sub, op.i32x4Splat, op.set(v.vRm1)],
        [op.get(v.rowBytes), op.i32x4Splat, op.set(v.vRow)],
        [op.get(v.grid), op.i32x4Splat, op.set(v.vGrid)],
        [op.f32Const(1), op.f32x4Splat, op.set(v.vOne)],
        [op.get(v.grid), op.get(v.R), op.get(v.C), op.get(v.scratch), op.i32Const(32), op.i32Add],
        call("affineSetup"),
        op.get(v.bilinear),
        op.if,
        loop(true),
        op.else,
        loop(false),
        op.end,
        countedLoop(v.count, 1, [
          [
            op.get(v.grid),
            op.get(v.R),
            op.get(v.C),
            op.get(v.bilinear),
            op.get(v.src),
            op.get(v.dst)
          ],
          [op.get(v.scratch), call("warpOne")],
          advance([v.src, v.dst], 8)
        ])
      ];
    }
  ),
  wasmFunction(
    "rotate",
    {
      src: i322,
      dst: i322,
      count: i322,
      c: f322,
      s: f322,
      scale: f322,
      ox: f322,
      oy: f322,
      mirrorX: i322,
      mirrorY: i322
    },
    [],
    { x: f322, y: f322, rx: f322, ry: f322 },
    (v) => [
      toBytes(v.src, v.dst),
      countedLoop(v.count, 1, [
        [op.get(v.src), op.f32Load(0), op.set(v.x), op.get(v.src), op.f32Load(4), op.set(v.y)],
        [op.get(v.x), op.f32Neg, op.get(v.x), op.get(v.mirrorX), op.select, op.set(v.x)],
        [op.get(v.y), op.f32Neg, op.get(v.y), op.get(v.mirrorY), op.select, op.set(v.y)],
        [
          op.get(v.c),
          op.get(v.x),
          op.f32Mul,
          op.get(v.s),
          op.get(v.y),
          op.f32Mul,
          op.f32Sub,
          op.set(v.rx)
        ],
        [
          op.get(v.s),
          op.get(v.x),
          op.f32Mul,
          op.get(v.c),
          op.get(v.y),
          op.f32Mul,
          op.f32Add,
          op.set(v.ry)
        ],
        [
          op.get(v.dst),
          op.get(v.ox),
          op.get(v.scale),
          op.get(v.rx),
          op.f32Mul,
          op.f32Add,
          op.f32Store(0)
        ],
        [
          op.get(v.dst),
          op.get(v.oy),
          op.get(v.scale),
          op.get(v.ry),
          op.f32Mul,
          op.f32Add,
          op.f32Store(4)
        ],
        advance([v.src, v.dst], 8)
      ])
    ]
  ),
  wasmFunction("flipY", { dst: i322, src: i322, n: i322 }, [], { mask: v128 }, (v) => [
    toBytes(v.dst, v.src),
    // Sign bit of lanes 1 and 3 (the y of each pair).
    [op.v128Const([0, 0, 0, 0, 0, 0, 0, 128, 0, 0, 0, 0, 0, 0, 0, 128]), op.set(v.mask)],
    countedLoop(v.n, wide ? 4 : 1073741824, [
      [op.get(v.dst), op.get(v.src), op.v128Load(), op.get(v.mask), op.v128Xor, op.v128Store()],
      advance([v.dst, v.src], 16)
    ]),
    countedLoop(v.n, 2, [
      [op.get(v.dst), op.get(v.src), op.f32Load(0), op.f32Store(0)],
      [op.get(v.dst), op.get(v.src), op.f32Load(4), op.f32Neg, op.f32Store(4)],
      advance([v.dst, v.src], 8)
    ])
  ])
];
var KERNELS = kernelFunctions(true);
if (KERNELS.some((f, i) => f.name !== FUNCTIONS[i])) throw new Error("kernel order mismatch");
var KERNEL_MODULE_BYTES = assembleModule(KERNELS);
var KERNEL_SCALAR_MODULE_BYTES = assembleModule(kernelFunctions(false));
var compiled = {};
function kernelModule(scalar = false) {
  const key = scalar ? "scalar" : "wide";
  if (compiled[key] === void 0) {
    compiled[key] = null;
    const bytes = scalar ? KERNEL_SCALAR_MODULE_BYTES : KERNEL_MODULE_BYTES;
    try {
      const api = globalThis.WebAssembly;
      if (api && api.validate(bytes)) compiled[key] = new api.Module(bytes);
    } catch {
      compiled[key] = null;
    }
  }
  return compiled[key];
}
function wasmKernels(module, floats, scalar = false) {
  const api = globalThis.WebAssembly;
  const memory = new api.Memory({ initial: Math.max(1, Math.ceil(floats * 4 / 65536)) });
  const ex = new api.Instance(module, { env: { memory } }).exports;
  return {
    kind: scalar ? "wasm-scalar" : "wasm",
    heap: new Float32Array(memory.buffer, 0, floats),
    copy: ex.copy,
    sum1: ex.sum1,
    sum2: ex.sum2,
    sum4: ex.sum4,
    blend0: ex.blend0,
    blend1: ex.blend1,
    warp: ex.warp,
    rotate: ex.rotate,
    flipY: ex.flipY
  };
}
function createKernels(floats, choice = "auto") {
  if (choice !== "js") {
    const scalar = choice === "wasm-scalar";
    const module = kernelModule(scalar);
    if (module) return wasmKernels(module, floats, scalar);
    if (choice !== "auto") throw new Error("WebAssembly kernels are not available here");
  }
  return jsKernels(floats);
}

// src/core/eval/jacobian.ts
var at = (g, C, c, r) => g + 2 * (r * (C + 1) + c);
function affineAxes(p, g, R, C, out) {
  const i00 = g;
  const i10 = at(g, C, C, 0);
  const i01 = at(g, C, 0, R);
  const i11 = at(g, C, C, R);
  for (let k = 0; k < 2; k++) {
    out[k] = (p[i10 + k] + p[i11 + k] - (p[i00 + k] + p[i01 + k])) / 2;
    out[2 + k] = (p[i01 + k] + p[i11 + k] - (p[i00 + k] + p[i10 + k])) / 2;
  }
}
function affinePoint(p, g, R, C, u, v, out, o) {
  const i00 = g;
  const i10 = at(g, C, C, 0);
  const i01 = at(g, C, 0, R);
  const i11 = at(g, C, C, R);
  for (let k = 0; k < 2; k++) {
    const z = (p[i00 + k] + p[i10 + k] + p[i01 + k] + p[i11 + k]) / 4;
    const du = (p[i10 + k] + p[i11 + k] - (p[i00 + k] + p[i01 + k])) / 2;
    const dv = (p[i01 + k] + p[i11 + k] - (p[i00 + k] + p[i10 + k])) / 2;
    out[o + k] = z + (u - 0.5) * du + (v - 0.5) * dv;
  }
}
var axes = new Float64Array(4);
var q = new Float64Array(8);
function warpJacobian(p, g, R, C, bilinear, u, v, out, o) {
  u = fr(u);
  v = fr(v);
  if (u >= 0 && u < 1 && v >= 0 && v < 1) {
    const X = fr(u * C);
    const Y = fr(v * R);
    const c = Math.min(Math.floor(X), C - 1);
    const r = Math.min(Math.floor(Y), R - 1);
    const fx2 = fr(X - c);
    const fy2 = fr(Y - r);
    const i00 = at(g, C, c, r);
    const i10 = at(g, C, c + 1, r);
    const i01 = at(g, C, c, r + 1);
    const i11 = at(g, C, c + 1, r + 1);
    for (let k = 0; k < 2; k++) {
      const p00 = p[i00 + k];
      const p10 = p[i10 + k];
      const p01 = p[i01 + k];
      const p11 = p[i11 + k];
      let du, dv;
      if (bilinear) {
        du = (1 - fy2) * (p10 - p00) + fy2 * (p11 - p01);
        dv = (1 - fx2) * (p01 - p00) + fx2 * (p11 - p10);
      } else if (fr(fx2 + fy2) <= 1) {
        du = p10 - p00;
        dv = p01 - p00;
      } else {
        du = p11 - p01;
        dv = p11 - p10;
      }
      out[o + 2 * k] = du * C;
      out[o + 2 * k + 1] = dv * R;
    }
    return;
  }
  if (u < -2 || u > 3 || v < -2 || v > 3) {
    affineAxes(p, g, R, C, axes);
    out[o] = axes[0];
    out[o + 1] = axes[2];
    out[o + 2] = axes[1];
    out[o + 3] = axes[3];
    return;
  }
  let u0, u1, gc0, gc1;
  if (u < 0) [u0, u1, gc0, gc1] = [-2, 0, -1, 0];
  else if (u > 1) [u0, u1, gc0, gc1] = [1, 3, C, -1];
  else {
    const c = Math.min(Math.floor(fr(u * C)), C - 1);
    [u0, u1, gc0, gc1] = [fr(c / C), fr((c + 1) / C), c, c + 1];
  }
  let v0, v1, gr0, gr1;
  if (v < 0) [v0, v1, gr0, gr1] = [-2, 0, -1, 0];
  else if (v > 1) [v0, v1, gr0, gr1] = [1, 3, R, -1];
  else {
    const r = Math.min(Math.floor(fr(v * R)), R - 1);
    [v0, v1, gr0, gr1] = [fr(r / R), fr((r + 1) / R), r, r + 1];
  }
  const corner2 = (slot, gc, gr, cu, cv) => {
    if (gc >= 0 && gr >= 0) {
      const i = at(g, C, gc, gr);
      q[slot] = p[i];
      q[slot + 1] = p[i + 1];
    } else affinePoint(p, g, R, C, cu, cv, q, slot);
  };
  corner2(0, gc0, gr0, u0, v0);
  corner2(2, gc1, gr0, u1, v0);
  corner2(4, gc0, gr1, u0, v1);
  corner2(6, gc1, gr1, u1, v1);
  const fx = fr(fr(u - u0) / fr(u1 - u0));
  const fy = fr(fr(v - v0) / fr(v1 - v0));
  const lower = fr(fx + fy) <= 1;
  for (let k = 0; k < 2; k++) {
    const q00 = q[k];
    const q10 = q[2 + k];
    const q01 = q[4 + k];
    const q11 = q[6 + k];
    const du = lower ? q10 - q00 : q11 - q01;
    const dv = lower ? q01 - q00 : q11 - q10;
    out[o + 2 * k] = du / (u1 - u0);
    out[o + 2 * k + 1] = dv / (v1 - v0);
  }
}
function rotationJacobian(cos, sin, scale, mirrorX, mirrorY, out, o) {
  const mx = mirrorX ? -1 : 1;
  const my = mirrorY ? -1 : 1;
  out[o] = scale * cos * mx;
  out[o + 1] = -scale * sin * my;
  out[o + 2] = scale * sin * mx;
  out[o + 3] = scale * cos * my;
}

// src/core/eval/patch.ts
var PATCHABLE_FIELDS = {
  keyformPositions: [],
  artMeshKeyforms: ["opacity", "drawOrder"],
  warpKeyforms: ["opacity"],
  rotationKeyforms: ["opacity", "angle", "originX", "originY", "scale"],
  partKeyforms: ["drawOrder"],
  offscreenKeyforms: ["opacity"],
  glueKeyforms: ["intensity"],
  glueInfo: ["weight"],
  multiplyColors: ["r", "g", "b"],
  screenColors: ["r", "g", "b"]
};
var revisions = /* @__PURE__ */ new WeakMap();
function dataRevision(model) {
  return revisions.get(model) ?? 0;
}
var MESH = 0;
var DEFORMER = 1;
var PART = 2;
var GLUE = 3;
var OFFSCREEN = 4;
var KINDS = ["mesh", "deformer", "part", "glue", "offscreen"];
var pack = (kind2, index) => kind2 * 2 ** 24 + index;
var kindOf = (packed) => Math.floor(packed / 2 ** 24);
var indexOf = (packed) => packed % 2 ** 24;
var Owners = class {
  first;
  more = /* @__PURE__ */ new Map();
  constructor(size) {
    this.first = new Int32Array(size).fill(-1);
  }
  add(at2, owner) {
    if (at2 < 0 || at2 >= this.first.length) return;
    const f = this.first[at2];
    if (f === -1) this.first[at2] = owner;
    else if (f !== owner) {
      const list = this.more.get(at2) ?? [];
      if (!list.includes(owner)) list.push(owner);
      this.more.set(at2, list);
    }
  }
  forEach(at2, fn) {
    const f = this.first[at2];
    if (f === void 0 || f < 0) return;
    fn(f);
    for (const o of this.more.get(at2) ?? []) fn(o);
  }
};
var indexes = /* @__PURE__ */ new WeakMap();
function patchIndex(m) {
  let ix = indexes.get(m);
  if (ix) return ix;
  const kf = m.keyforms;
  const count = (band) => m.bands[band].keyformCount;
  const meshKeyforms = new Owners(kf.meshOpacity.length);
  const warpKeyforms = new Owners(kf.warpOpacity.length);
  const rotationKeyforms = new Owners(kf.rotationAngle.length);
  const partKeyforms = new Owners(kf.partDrawOrder.length);
  const offscreenKeyforms = new Owners(kf.offscreenOpacity.length);
  const glueKeyforms = new Owners(kf.glueIntensity.length);
  const glueInfo = new Owners(
    m.glues.firstInfo.reduce(
      (n, first, g) => Math.max(n, first + 2 * m.glues.weightA[g].length),
      0
    )
  );
  const multiply = new Owners(m.multiplyColors.length / 3);
  const screen = new Owners(m.screenColors.length / 3);
  const runs = [];
  const keyforms = (first, band, list, fn) => {
    for (let o = 0; o < count(band); o++) fn(first + o);
    for (const b of list) for (let k = 0; k < b.keys.length; k++) fn(b.firstKeyform + k);
  };
  const colors = (idx, k, owner) => {
    multiply.add(idx.multiply[k], owner);
    screen.add(idx.screen[k], owner);
  };
  const me = m.meshes;
  for (let i = 0; i < me.ids.length; i++) {
    const owner = pack(MESH, i);
    keyforms(me.firstKeyform[i], me.band[i], m.blendShapes.mesh[i], (k) => {
      meshKeyforms.add(k, owner);
      colors(kf.meshColors, k, owner);
      runs.push([kf.meshFirstPosition[k], 2 * me.vertexCount[i], owner]);
    });
  }
  const d = m.deformers;
  for (let i = 0; i < d.ids.length; i++) {
    const owner = pack(DEFORMER, i);
    const k = d.kindIndex[i];
    if (d.kind[i] === WARP_KIND) {
      const length2 = 2 * (m.warps.rows[k] + 1) * (m.warps.columns[k] + 1);
      keyforms(m.warps.firstKeyform[k], d.band[i], m.blendShapes.warp[k], (x) => {
        warpKeyforms.add(x, owner);
        colors(kf.warpColors, x, owner);
        runs.push([kf.warpFirstPosition[x], length2, owner]);
      });
    } else {
      keyforms(m.rotations.firstKeyform[k], d.band[i], m.blendShapes.rotation[k], (x) => {
        rotationKeyforms.add(x, owner);
        colors(kf.rotationColors, x, owner);
      });
    }
  }
  for (let p = 0; p < m.parts.ids.length; p++)
    keyforms(
      m.parts.firstKeyform[p],
      m.parts.band[p],
      m.blendShapes.part[p],
      (k) => partKeyforms.add(k, pack(PART, p))
    );
  for (let o = 0; o < m.offscreens.part.length; o++) {
    const owner = pack(OFFSCREEN, o);
    const p = m.offscreens.part[o];
    const first = m.parts.firstKeyform[p];
    for (let j = 0; j < count(m.parts.band[p]); j++) {
      const ok = kf.partOffscreenKeyform[first + j];
      offscreenKeyforms.add(ok, owner);
      if (ok >= 0) colors(kf.offscreenColors, ok, owner);
    }
    for (const b of m.blendShapes.offscreen[o])
      for (let k = 0; k < b.keys.length; k++) {
        offscreenKeyforms.add(b.firstKeyform + k, owner);
        colors(kf.offscreenColors, b.firstKeyform + k, owner);
      }
  }
  for (let g = 0; g < m.glues.ids.length; g++) {
    keyforms(
      m.glues.firstKeyform[g],
      m.glues.band[g],
      m.blendShapes.glue[g],
      (k) => glueKeyforms.add(k, pack(GLUE, g))
    );
    const first = m.glues.firstInfo[g];
    for (let j = 0; j < 2 * m.glues.weightA[g].length; j++) glueInfo.add(first + j, pack(GLUE, g));
  }
  runs.sort((a, b) => a[0] - b[0]);
  ix = {
    meshKeyforms,
    warpKeyforms,
    rotationKeyforms,
    partKeyforms,
    offscreenKeyforms,
    glueKeyforms,
    glueInfo,
    multiply,
    screen,
    runStart: Int32Array.from(runs, (r) => r[0]),
    runLength: Int32Array.from(runs, (r) => r[1]),
    runOwner: Int32Array.from(runs, (r) => r[2]),
    maxRun: runs.reduce((n, r) => Math.max(n, r[1]), 0)
  };
  indexes.set(m, ix);
  return ix;
}
function runsOverlapping(ix, a, b, fn) {
  const starts = ix.runStart;
  let lo = 0;
  let hi = starts.length;
  while (lo < hi) {
    const mid = lo + hi >> 1;
    if (starts[mid] <= a - ix.maxRun) lo = mid + 1;
    else hi = mid;
  }
  for (let r = lo; r < starts.length && starts[r] < b; r++)
    if (starts[r] + ix.runLength[r] > a) fn(ix.runOwner[r]);
}
function target(m, p) {
  const kf = m.keyforms;
  const f = p.field;
  switch (p.group) {
    case "keyformPositions":
      return { array: m.positions, stride: 1, channel: 0 };
    case "artMeshKeyforms":
      return { array: f === "opacity" ? kf.meshOpacity : kf.meshDrawOrder, stride: 1, channel: 0 };
    case "warpKeyforms":
      return { array: kf.warpOpacity, stride: 1, channel: 0 };
    case "rotationKeyforms": {
      const array = {
        opacity: kf.rotationOpacity,
        angle: kf.rotationAngle,
        originX: kf.rotationOriginX,
        originY: kf.rotationOriginY,
        scale: kf.rotationScale
      }[f];
      return { array, stride: 1, channel: 0 };
    }
    case "partKeyforms":
      return { array: kf.partDrawOrder, stride: 1, channel: 0 };
    case "offscreenKeyforms":
      return { array: kf.offscreenOpacity, stride: 1, channel: 0 };
    case "glueKeyforms":
      return { array: kf.glueIntensity, stride: 1, channel: 0 };
    case "multiplyColors":
    case "screenColors":
      return {
        array: p.group === "multiplyColors" ? m.multiplyColors : m.screenColors,
        stride: 3,
        channel: "rgb".indexOf(f)
      };
    case "glueInfo":
      return null;
  }
}
function length(m, p) {
  if (p.group === "glueInfo") return patchIndex(m).glueInfo.first.length;
  const t = target(m, p);
  return t.array.length / t.stride;
}
function check(m, p) {
  const where = `${p.group}${p.field ? `.${p.field}` : ""}`;
  const fields = PATCHABLE_FIELDS[p.group];
  if (!fields)
    throw new TypeError(
      `${p.group} cannot be patched (patchable: ${Object.keys(PATCHABLE_FIELDS).join(", ")})`
    );
  if (fields.length === 0 ? p.field !== void 0 : !fields.includes(p.field ?? ""))
    throw new TypeError(
      fields.length === 0 ? `${p.group} has no fields` : `${where} cannot be patched (fields of ${p.group}: ${fields.join(", ")})`
    );
  const n = length(m, p);
  if (!(Number.isInteger(p.start) && p.start >= 0 && p.start + p.values.length <= n))
    throw new RangeError(
      `${where}: [${p.start}, ${p.start + p.values.length}) is outside its ${n} elements`
    );
  const opacity = p.field === "opacity";
  for (let i = 0; i < p.values.length; i++) {
    const v = p.values[i];
    if (typeof v !== "number") throw new TypeError(`${where}: value ${i} is not a number`);
    if (opacity && !Number.isFinite(v))
      throw new RangeError(`${where}: value ${i} is ${v}; keyform opacities must be finite`);
  }
}
function applyPatches(m, patches) {
  for (const p of patches) check(m, p);
  const ix = patchIndex(m);
  const effect = {
    positions: [],
    deformers: /* @__PURE__ */ new Set(),
    meshVertices: /* @__PURE__ */ new Set(),
    glue: false
  };
  const refresh = /* @__PURE__ */ new Set();
  const touch = (owner) => {
    refresh.add(owner);
    if (kindOf(owner) === DEFORMER) effect.deformers.add(indexOf(owner));
    if (kindOf(owner) === GLUE) effect.glue = true;
  };
  for (const p of patches) {
    const n = p.values.length;
    if (n === 0) continue;
    if (p.group === "glueInfo") {
      for (let i = 0; i < n; i++) {
        const j = p.start + i;
        ix.glueInfo.forEach(j, (owner) => {
          const g = indexOf(owner);
          const e = j - m.glues.firstInfo[g];
          (e % 2 === 0 ? m.glues.weightA : m.glues.weightB)[g][e >> 1] = p.values[i];
        });
      }
      effect.glue = true;
      continue;
    }
    const t = target(m, p);
    for (let i = 0; i < n; i++) t.array[t.stride * (p.start + i) + t.channel] = p.values[i];
    const owners = {
      artMeshKeyforms: ix.meshKeyforms,
      warpKeyforms: ix.warpKeyforms,
      rotationKeyforms: ix.rotationKeyforms,
      partKeyforms: ix.partKeyforms,
      offscreenKeyforms: ix.offscreenKeyforms,
      glueKeyforms: ix.glueKeyforms,
      multiplyColors: ix.multiply,
      screenColors: ix.screen,
      keyformPositions: null
    }[p.group];
    if (owners) {
      for (let i = 0; i < n; i++) owners.forEach(p.start + i, touch);
      continue;
    }
    effect.positions.push([p.start, p.start + n]);
    runsOverlapping(ix, p.start, p.start + n, (owner) => {
      touch(owner);
      if (kindOf(owner) === MESH) effect.meshVertices.add(indexOf(owner));
    });
  }
  for (const owner of refresh) refreshPlan(m, KINDS[kindOf(owner)], indexOf(owner));
  revisions.set(m, dataRevision(m) + 1);
  return effect;
}

// src/core/eval/instance.ts
var MAP_CHUNK = 512;
var ModelInstance = class {
  constructor(model, options = {}) {
    this.model = model;
    const m = model;
    const plan = this.plan = planFor(m, options.evaluation?.blendShapes ?? true);
    this.glueOn = options.evaluation?.glue ?? true;
    const P = m.parameters.ids.length;
    this.parameterValues = Float32Array.from(m.parameters.defaults);
    this.evalValues = new Float32Array(P);
    this.partOpacities = Float32Array.from(m.parts.initialOpacity);
    m.parameters.ids.forEach(
      (id, i) => this.paramIndexById.has(id) || this.paramIndexById.set(id, i)
    );
    m.parts.ids.forEach((id, i) => this.partIndexById.has(id) || this.partIndexById.set(id, i));
    const nb = m.bindings.keys.length;
    this.segIndex = new Int32Array(nb);
    this.segT = new Float32Array(nb);
    this.segOutOfRange = new Uint8Array(nb);
    this.segChanged = new Uint8Array(nb);
    const NB = m.bands.length;
    const K = this.K = Math.max(1, plan.maxBandBindings);
    this.bandBase = new Int32Array(NB);
    this.bandActive = new Int32Array(NB);
    this.bandStride = new Int32Array(NB * K);
    this.bandT = new Float32Array(NB * K);
    this.bandW = new Float32Array(NB * 16);
    this.bandO = new Int32Array(NB * 16);
    this.bandOutOfRange = new Uint8Array(NB);
    this.bandChanged = new Uint8Array(NB);
    const NBL = plan.blends.length;
    this.blendIndex = new Int32Array(NBL);
    this.blendT = new Float32Array(NBL);
    this.blendWa = new Float32Array(NBL);
    this.blendWb = new Float32Array(NBL);
    this.blendWeight = new Float32Array(NBL);
    this.blendChanged = new Uint8Array(NBL);
    const D = m.deformers.ids.length;
    this.deformerActive = new Uint8Array(D);
    this.deformerDirty = new Uint8Array(D);
    this.deformerOpacity = new Float32Array(D);
    this.deformerColors = new Float32Array(D * 6);
    this.sigma = new Float32Array(D);
    this.rotOx = new Float32Array(D);
    this.rotOy = new Float32Array(D);
    this.rotAngle = new Float32Array(D);
    this.rotScale = new Float32Array(D);
    this.rotC = new Float32Array(D);
    this.rotS = new Float32Array(D);
    this.rotMirrorX = new Uint8Array(D);
    this.rotMirrorY = new Uint8Array(D);
    const N = m.meshes.ids.length;
    this.drawableActive = new Uint8Array(N);
    this.drawableVisible = new Uint8Array(N);
    this.drawableOpacity = new Float32Array(N);
    this.drawableDrawOrder = new Int32Array(N);
    this.drawableRenderOrder = new Int32Array(N);
    this.drawableMultiply = new Float32Array(N * 3);
    this.drawableScreen = new Float32Array(N * 3);
    this.meshEvaluated = new Uint8Array(N);
    this.meshStale = new Uint8Array(N).fill(1);
    this.wasActive = new Uint8Array(N);
    this.meshPartChain = Array.from(m.meshes.part, (part) => {
      const chain = [];
      for (let p = part; p >= 0; p = m.parts.parent[p]) {
        if (m.parts.offscreen[p] >= 0) break;
        chain.push(p);
      }
      return Int32Array.from(chain);
    });
    const O = m.offscreens.part.length;
    this.offscreenOpacity = new Float32Array(O);
    this.offscreenRenderOrder = new Int32Array(O);
    this.offscreenMultiply = new Float32Array(O * 3);
    this.offscreenScreen = new Float32Array(O * 3);
    this.partActive = new Uint8Array(m.parts.ids.length);
    this.partDrawOrder = new Int32Array(m.parts.ids.length);
    this.hasColors = m.version >= 4;
    this.clampTargets = m.version >= 5;
    if (!this.hasColors) this.drawableMultiply.fill(1);
    this.flipOutput = (m.canvas.flags & 1) === 0;
    this.orderer = new RenderOrderer(m);
    const align = (n) => n + 3 & ~3;
    let top = align(m.positions.length);
    const alloc = (n) => {
      const at2 = top;
      top += align(n);
      return at2;
    };
    const vertexCount = Array.from(m.meshes.vertexCount);
    this.gridOffset = Int32Array.from(
      plan.deformers,
      (d) => d.kind === 0 ? alloc(d.gridLength) : -1
    );
    this.localOffset = Int32Array.from(vertexCount, (V) => alloc(2 * V));
    this.isGlued = new Uint8Array(N);
    if (this.glueOn) for (const d of plan.glueMeshes) this.isGlued[d] = 1;
    this.outOffset = Int32Array.from(vertexCount, (V) => alloc(2 * V));
    let maxRun = 4;
    for (const d of plan.deformers) maxRun = Math.max(maxRun, d.gridLength);
    for (const V of vertexCount) maxRun = Math.max(maxRun, 2 * V);
    this.maxRun = maxRun;
    this.zeroOffset = alloc(maxRun);
    this.scratchOffset = alloc(16);
    this.mapOffset = alloc(2 * MAP_CHUNK);
    this.probeOffset = alloc(8);
    this.k = createKernels(top, options.kernels);
    this.backend = this.k.kind;
    const heap = this.heap = this.k.heap;
    heap.set(m.positions, 0);
    this.drawableVertices = vertexCount.map(
      (V, i) => heap.subarray(this.outOffset[i], this.outOffset[i] + 2 * V)
    );
    this.drawableVertexVersion = new Uint32Array(vertexCount.length);
    this.meshPatched = new Uint8Array(N);
    this.deformerPatched = new Uint8Array(D);
    this.revision = dataRevision(m);
    this.incremental = options.incremental ?? true;
    this.evaluate();
  }
  // ---- inputs (as applied) ----
  /** Parameter values as applied/reported (§1c.1). */
  parameterValues;
  /** Part opacities as applied (clamped to [0, 1]). */
  partOpacities;
  // ---- outputs ----
  drawableActive;
  drawableVisible;
  drawableOpacity;
  drawableDrawOrder;
  drawableRenderOrder;
  /**
   * RGB per drawable: clamped to [0, 1] when combined with a parent
   * deformer's colors or when the mesh is a blend-shape target (version 5
   * and later), otherwise as interpolated.
   */
  drawableMultiply;
  drawableScreen;
  /** Output-space vertices per drawable (y up unless canvas flag bit 0). */
  drawableVertices;
  /**
   * Per drawable, a counter that changes whenever an evaluation may have
   * written its vertex array. Equal counters mean equal vertices, so renderers
   * can skip re-uploading them.
   */
  drawableVertexVersion;
  /** How many times {@link evaluate} ran (the creation-time evaluation included). */
  evaluations = 0;
  offscreenOpacity;
  offscreenRenderOrder;
  /** RGB per offscreen: clamped to [0, 1] only for offscreen targets. */
  offscreenMultiply;
  offscreenScreen;
  partActive;
  partDrawOrder;
  deformerActive;
  /** The kernel implementation in use. */
  backend;
  // ---- static ----
  plan;
  hasColors;
  /** Whether the glue pass runs (`evaluation.glue`). */
  glueOn;
  /** Blend-shape targets' own values are clamped (version 5 and later). */
  clampTargets;
  flipOutput;
  paramIndexById = /* @__PURE__ */ new Map();
  partIndexById = /* @__PURE__ */ new Map();
  /** Parts whose opacity multiplies into each mesh (parent chain, stopping at offscreen owners). */
  meshPartChain;
  // ---- per-frame binding state ----
  evalValues;
  segIndex;
  segT;
  segOutOfRange;
  segChanged;
  bandBase;
  bandActive;
  /** Active (t ≠ 0) strides and t values, K per band, innermost first. */
  bandStride;
  bandT;
  /** Corner weights and keyform offsets (from the band base), 16 per band, for up to 4 active bindings. */
  bandW;
  bandO;
  /** Corner tables of one band with more than 4 active bindings, computed on demand. */
  bigW = new Float32Array(0);
  bigO = new Int32Array(0);
  bigBand = -1;
  bigFrame = -1;
  frame = 0;
  bandOutOfRange;
  bandChanged;
  blendIndex;
  blendT;
  /** The weights of a blend shape's two keyforms in its segment (see blendStep). */
  blendWa;
  blendWb;
  blendWeight;
  blendChanged;
  /** Result slot of locateKeyAt. */
  locIndex = new Int32Array(1);
  locT = new Float32Array(1);
  /** Slots per band in bandStride / bandT. */
  K;
  firstEvaluation = true;
  incremental;
  // ---- heap (float indices) ----
  k;
  heap;
  /** Warp grid per deformer (-1 for rotations). Keyform positions sit at the start of the heap. */
  gridOffset;
  /** Model-space vertices per mesh before glue. */
  localOffset;
  /**
   * Each drawable's persistent vertex array, viewed by drawableVertices (C4):
   * refreshed only while the drawable is active, zeros until it
   * first is, and modified in place by glue on every evaluation.
   */
  outOffset;
  /** Whether each mesh takes part in a glue. */
  isGlued;
  /** Activity of each mesh in the previous evaluation. */
  wasActive;
  /** Longest float run of any warp grid or mesh. */
  maxRun;
  /** maxRun zeros, never written: what a blend shape's base keyform reads (S4). */
  zeroOffset;
  /** Working space for the warp kernel (16 floats). */
  scratchOffset;
  /** Heap scratch for {@link mapPoints}: MAP_CHUNK points. */
  mapOffset;
  /** Objects a patch touched, recomputed at the next evaluation (see {@link patch}). */
  meshPatched;
  deformerPatched;
  gluePatched = false;
  patched = false;
  /** The model's data revision this instance's heap and state hold; a newer one forces a full pass. */
  revision;
  fullPass = false;
  /** Two input and two output points for a rotation origin inside a warp. */
  probeOffset;
  // ---- deformer world forms ----
  deformerDirty;
  deformerOpacity;
  /** Accumulated multiply (3) and screen (3) per deformer. */
  deformerColors;
  sigma;
  rotOx;
  rotOy;
  rotAngle;
  rotScale;
  /** C = f32(s_w·cos r) and S = f32(s_w·sin r): the rotation with its world scale. */
  rotC;
  rotS;
  rotMirrorX;
  rotMirrorY;
  // ---- meshes ----
  /** Local vertices recomputed in this evaluation. */
  meshEvaluated;
  /** Inputs changed while the mesh was inactive: recompute when it is active again. */
  meshStale;
  /** Property values of the object being evaluated (see ObjectPlan.props). */
  pv = new Float32Array(16);
  /** Single-value result slot. */
  gv = new Float64Array(1);
  colors = new Float32Array(6);
  orderer;
  // ---------------------------------------------------------------- inputs
  /** Index of the first parameter with this ID, or -1. */
  parameterIndex(id) {
    return this.paramIndexById.get(id) ?? -1;
  }
  /** Index of the first part with this ID, or -1. */
  partIndex(id) {
    return this.partIndexById.get(id) ?? -1;
  }
  /** Sets a parameter; the stored value is clamped unless the parameter repeats (§1c.1). */
  setParameter(index, value) {
    const p = this.model.parameters;
    this.parameterValues[index] = appliedValue(
      value,
      p.min[index],
      p.max[index],
      p.repeat[index] === 1
    );
  }
  /** Sets a part opacity, clamped to [0, 1]. */
  setPartOpacity(index, value) {
    const v = fr(value);
    this.partOpacities[index] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
  // ------------------------------------------------------------ mapping
  /**
   * The forward mapping: maps points from deformer `deformer`'s input space
   * through its world form at the latest evaluation (§1c.7, §1c.8, the
   * outside regions of warps included), with the evaluator's own float32
   * operations, so a mesh vertex maps exactly as the evaluator maps it.
   * `points` holds x, y pairs; −1 stands for no deformer (the identity).
   * Space "model" (default) is that of `drawableVertices`: y is negated
   * unless canvas flag bit 0 is set (§1c.11). "keyform" is the space of
   * keyform positions, y down. Writes to `out` when given.
   */
  mapPoints(deformer, points, space = "model", out) {
    const n = this.mapCount(deformer, points);
    const result = out ?? new Float32Array(2 * n);
    if (result.length < 2 * n)
      throw new RangeError(`out holds ${result.length} floats, not ${2 * n}`);
    const h = this.heap;
    const at2 = this.mapOffset;
    const flip = space === "model" && this.flipOutput;
    for (let start = 0; start < n; start += MAP_CHUNK) {
      const count = Math.min(MAP_CHUNK, n - start);
      for (let i = 0; i < 2 * count; i++) h[at2 + i] = points[2 * start + i];
      if (deformer >= 0) this.mapThrough(deformer, at2, at2, count);
      for (let i = 0; i < count; i++) {
        result[2 * (start + i)] = h[at2 + 2 * i];
        const y = h[at2 + 2 * i + 1];
        result[2 * (start + i) + 1] = flip ? -y : y;
      }
    }
    return result;
  }
  /**
   * The 2×2 Jacobian of {@link mapPoints} at each point, analytic per region
   * (see `jacobian.ts`): ∂x/∂px, ∂x/∂py, ∂y/∂px, ∂y/∂py per point, in the
   * same space (in "model", the y row is negated with y).
   */
  mapJacobians(deformer, points, space = "model", out) {
    const n = this.mapCount(deformer, points);
    const result = out ?? new Float64Array(4 * n);
    if (result.length < 4 * n)
      throw new RangeError(`out holds ${result.length} values, not ${4 * n}`);
    const plan = deformer >= 0 ? this.plan.deformers[deformer] : null;
    const flip = space === "model" && this.flipOutput;
    for (let i = 0; i < n; i++) {
      const o = 4 * i;
      if (!plan) {
        result[o] = 1;
        result[o + 1] = 0;
        result[o + 2] = 0;
        result[o + 3] = 1;
      } else if (plan.kind === 1)
        rotationJacobian(
          this.rotC[deformer],
          this.rotS[deformer],
          1,
          this.rotMirrorX[deformer] === 1,
          this.rotMirrorY[deformer] === 1,
          result,
          o
        );
      else
        warpJacobian(
          this.heap,
          this.gridOffset[deformer],
          plan.rows,
          plan.columns,
          plan.bilinear,
          points[2 * i],
          points[2 * i + 1],
          result,
          o
        );
      if (flip) {
        result[o + 2] = -result[o + 2];
        result[o + 3] = -result[o + 3];
      }
    }
    return result;
  }
  /** Checks a mapping's arguments; returns the number of points. */
  mapCount(deformer, points) {
    if (!(Number.isInteger(deformer) && deformer >= -1 && deformer < this.plan.deformers.length))
      throw new RangeError(`no deformer ${deformer}`);
    if (points.length % 2 !== 0) throw new RangeError("points must hold x, y pairs");
    return points.length / 2;
  }
  // ------------------------------------------------------------ patches
  /**
   * In-place value patches: new values for elements of the model's keyform
   * positions, opacities, draw orders, colors, rotation values, and glue
   * intensities and weights (blend-shape keyforms included), named by their
   * {@link MocData} array and index (see {@link ValuePatch}). The model's
   * arrays change, so every instance of it sees them at its next evaluation;
   * this one recomputes only the objects they touch, as if it had been built
   * from the patched data. Inactive meshes keep their last vertices until
   * they are active again (C4), as for any change. Throws, and applies
   * nothing, if a patch names an array that cannot be patched or elements
   * outside it.
   */
  patch(patches) {
    const list = "group" in patches ? [patches] : patches;
    const current = this.revision === dataRevision(this.model);
    const e = applyPatches(this.model, list);
    const positions = this.model.positions;
    for (const [a, b] of e.positions) this.heap.set(positions.subarray(a, b), a);
    for (const d of e.deformers) this.deformerPatched[d] = 1;
    for (const i of e.meshVertices) this.meshPatched[i] = 1;
    if (e.glue) this.gluePatched = true;
    this.patched = true;
    if (current) this.revision = dataRevision(this.model);
  }
  // ------------------------------------------------------------ evaluation
  /** Runs the whole pipeline for the current inputs. */
  evaluate() {
    const revision = dataRevision(this.model);
    if (revision !== this.revision) {
      this.heap.set(this.model.positions, 0);
      this.revision = revision;
      this.fullPass = true;
    }
    this.locateBindings();
    this.evaluateParts();
    this.evaluateDeformers();
    this.evaluateMeshes();
    this.applyGlue();
    this.convertOutput();
    this.evaluateOffscreens();
    this.computeRenderOrder();
    this.firstEvaluation = false;
    this.fullPass = false;
    this.evaluations++;
    if (this.patched) {
      this.meshPatched.fill(0);
      this.deformerPatched.fill(0);
      this.gluePatched = false;
      this.patched = false;
    }
  }
  /** §1c.13. */
  computeRenderOrder() {
    this.orderer.compute(this);
  }
  /** §1c.1 + §1c.2 for every parameter binding, then per-band corners and blend-shape locations. */
  locateBindings() {
    const m = this.model;
    const p = m.parameters;
    const ev = this.evalValues;
    for (let i = 0; i < ev.length; i++) {
      ev[i] = evaluationValue(this.parameterValues[i], p.min[i], p.max[i], p.repeat[i] === 1);
    }
    const li = this.locIndex;
    const lt = this.locT;
    const keys = m.bindings.keys;
    const owner = m.bindings.parameter;
    const eps = m.bindings.epsilon;
    for (let b = 0; b < keys.length; b++) {
      const oor = locateKeyAt(keys[b], ev[owner[b]], li, lt, 0, eps[b]);
      const index = li[0];
      const t = lt[0];
      this.segChanged[b] = index !== this.segIndex[b] || t !== this.segT[b] ? 1 : 0;
      this.segIndex[b] = index;
      this.segT[b] = t;
      this.segOutOfRange[b] = oor ? 1 : 0;
    }
    const K = this.K;
    for (let bi = 0; bi < m.bands.length; bi++) {
      const band = m.bands[bi];
      let base = 0;
      let active = 0;
      let oor = 0;
      let changed = 0;
      for (let j = 0; j < band.bindings.length; j++) {
        const b = band.bindings[j];
        const s = band.strides[j];
        base += this.segIndex[b] * s;
        const t = this.segT[b];
        if (t !== 0) {
          this.bandStride[bi * K + active] = s;
          this.bandT[bi * K + active] = t;
          active++;
        }
        oor |= this.segOutOfRange[b];
        changed |= this.segChanged[b];
      }
      this.bandBase[bi] = base;
      this.bandActive[bi] = active;
      this.bandOutOfRange[bi] = oor;
      this.bandChanged[bi] = changed;
      if (active <= 4 && (changed || this.firstEvaluation || !this.incremental))
        this.cornerTables(bi, active, this.bandW, this.bandO, bi * 16);
    }
    this.frame++;
    const blends = this.plan.blends;
    for (let g = 0; g < blends.length; g++) {
      const bs = blends[g].binding;
      locateBlendKeyAt(bs.keys, ev[bs.parameter], li, lt, 0);
      const index = li[0];
      const t = lt[0];
      this.blendShapeWeight(g);
      const w = this.gv[0];
      const old = this.blendWeight[g];
      const sameWeight = w === old && (w !== 0 || 1 / w === 1 / old);
      this.blendChanged[g] = index !== this.blendIndex[g] || t !== this.blendT[g] || !sameWeight ? 1 : 0;
      this.blendIndex[g] = index;
      this.blendT[g] = t;
      this.blendWeight[g] = w;
      const u = fr(1 - t);
      this.blendWa[g] = u;
      this.blendWb[g] = index === bs.baseKey ? fr(1 - u) : t;
    }
  }
  /**
   * S2's corner weights and keyform offsets of a band into W[at…], O[at…]:
   * for corner c (bit L = the L-th active binding at its upper key), the
   * float32 running product over the active bindings in band order of t or
   * f32(1 − t), starting from 1, and the sum of the strides of the bits set.
   */
  cornerTables(band, active, W, O, at2) {
    const row = band * this.K;
    const n = 1 << active;
    for (let c = 0; c < n; c++) {
      let w = 1;
      let o = 0;
      for (let L = 0; L < active; L++) {
        const t = this.bandT[row + L];
        if (c & 1 << L) {
          w = fr(w * t);
          o += this.bandStride[row + L];
        } else w = fr(w * fr(1 - t));
      }
      W[at2 + c] = w;
      O[at2 + c] = o;
    }
  }
  /** The corner tables of a band with more than 4 active bindings (bigW, bigO), cached per frame. */
  bigTables(band) {
    if (this.bigBand === band && this.bigFrame === this.frame) return;
    const n = 1 << this.bandActive[band];
    if (this.bigW.length < n) {
      this.bigW = new Float32Array(n);
      this.bigO = new Int32Array(n);
    }
    this.cornerTables(band, this.bandActive[band], this.bigW, this.bigO, 0);
    this.bigBand = band;
    this.bigFrame = this.frame;
  }
  /**
   * Weight of a blend-shape binding into gv[0]: min(1, c₁, …, c_m) over its
   * constraints' values, so 1 without constraints; a weight above 1 does not
   * amplify, and a negative one is used as stored (§1c.4 step 3). (Results
   * go to slots rather than return values, which V8 would box
   * when the call is not inlined.)
   */
  blendShapeWeight(g) {
    const constraints = this.plan.blends[g].binding.constraints;
    if (constraints.length === 0) {
      this.gv[0] = 1;
      return;
    }
    let w = 1;
    for (let c = 0; c < constraints.length; c++) {
      const con = constraints[c];
      const u = this.evalValues[con.parameter];
      const ks = con.keys;
      const ws = con.weights;
      let cv;
      if (u <= ks[0]) cv = ws[0];
      else if (u >= ks[ks.length - 1]) cv = ws[ws.length - 1];
      else {
        let i = 0;
        while (i + 1 < ks.length && !(u < ks[i + 1])) i++;
        const t = fr(fr(u - ks[i]) / fr(ks[i + 1] - ks[i]));
        cv = fr(fr(fr(1 - t) * ws[i]) + fr(t * ws[i + 1]));
      }
      if (cv < w) w = cv;
    }
    this.gv[0] = w;
  }
  blendsChanged(list) {
    for (let j = 0; j < list.length; j++) if (this.blendChanged[list[j]]) return true;
    return false;
  }
  /**
   * Evaluates the first `count` scalar properties of an object into pv[0…]
   * (§1c.3 interpolation as S2's weighted sum, then §1c.4 blend shapes with
   * S4). Folded properties are copied while exact; a property shared with its
   * predecessor is evaluated once. Property `drawOrderAt` is the object's draw
   * order, which gets the formula of {@link drawOrder}; `target` = the object
   * is the target of at least one blend-shape keyform binding.
   */
  evalProps(props, count, band, blends, drawOrderAt = -1, target2 = false) {
    const pv = this.pv;
    const active = this.bandActive[band];
    for (let p = 0; p < count; p++) {
      const prop = props[p];
      if (p === drawOrderAt) {
        pv[p] = this.drawOrder(prop, band, blends, target2);
        continue;
      }
      if (p > 0 && prop === props[p - 1] && p - 1 !== drawOrderAt) {
        pv[p] = pv[p - 1];
        continue;
      }
      if (prop.constant === prop.constant && active <= prop.foldActive) {
        pv[p] = prop.constant;
        continue;
      }
      this.sumInterp(prop.values, band);
      let r = this.gv[0];
      const slots = prop.blendSlots;
      for (let j = 0; j < slots.length; j++) {
        this.blendStep(blends[slots[j]], prop.blendValues[j]);
        r = fr(r + this.gv[0]);
      }
      pv[p] = r;
    }
  }
  /**
   * One blend-shape contribution f32(w·s) of binding g into gv[0] (§1c.4,
   * S4): s = Q(i) on a key, otherwise f32(f32(wa·Q(i)) + f32(wb·Q(i+1)))
   * (wa = 1 − t and wb = t, but wb = f32(1 − f32(1 − t)) in the segment that
   * starts at the base key, whose value is 0).
   */
  blendStep(g, vals) {
    const i = this.blendIndex[g];
    const s = this.blendT[g] === 0 ? vals[i] : fr(fr(this.blendWa[g] * vals[i]) + fr(this.blendWb[g] * vals[i + 1]));
    this.gv[0] = fr(this.blendWeight[g] * s);
  }
  /**
   * The draw order of an art mesh (§1c.9) or a part (§1c.6):
   * n = trunc(f32(D + 0.001)), D being the weighted sum of its normal
   * keyforms (S2) and trunc toward zero; any object that is not a version-5
   * blend-shape target gets n, which can be negative (version-4 targets are
   * not clamped). A version-5 target adds its blend-shape
   * contributions w·s to n one at a time in binding order,
   * r ← f32(r + f32(w·s)), and gets min(1000, max(0, trunc(f32(r + 0.001)))),
   * even when they are all zero. Assumed, as not settled: the one-at-a-time
   * order for draw orders, and the interpolation rule at the bit level. This value is also the object's key
   * in its draw-order group (§1c.13).
   */
  drawOrder(prop, band, blends, target2) {
    let D;
    if (prop.constant === prop.constant && this.bandActive[band] <= prop.foldActive)
      D = prop.constant;
    else {
      this.sumInterp(prop.values, band);
      D = this.gv[0];
    }
    const n = Math.trunc(fr(D + DRAW_ORDER_TOLERANCE));
    if (!target2 || !this.clampTargets) return n;
    let r = n;
    const slots = prop.blendSlots;
    for (let j = 0; j < slots.length; j++) {
      this.blendStep(blends[slots[j]], prop.blendValues[j]);
      r = fr(r + this.gv[0]);
    }
    return Math.min(TARGET_DRAW_ORDER_MAX, Math.max(0, Math.trunc(fr(r + DRAW_ORDER_TOLERANCE))));
  }
  /**
   * A version-5 blend-shape target's own opacity and colors, pv[at…at+6]
   * (opacity, then multiply and screen r g b when there are colors), clamped
   * to [0, 1] once, after its blend shapes and before anything from a parent
   * NaN stays NaN.
   */
  clampTargetColors(at2, colors) {
    const pv = this.pv;
    pv[at2] = clampTarget(pv[at2], 0, 1);
    if (colors) for (let ch = 1; ch <= 6; ch++) pv[at2 + ch] = clampTarget(pv[at2 + ch], 0, 1);
  }
  /** S2's weighted sum of a scalar property into gv[0]. */
  sumInterp(values, band) {
    const active = this.bandActive[band];
    const base = this.bandBase[band];
    if (active === 0) {
      this.gv[0] = 0 + values[base];
      return;
    }
    let W = this.bandW;
    let O = this.bandO;
    let at2 = band * 16;
    if (active > 4) {
      this.bigTables(band);
      W = this.bigW;
      O = this.bigO;
      at2 = 0;
    }
    if (active === 1) {
      const r2 = fr(0 + fr(W[at2] * values[base]));
      this.gv[0] = fr(r2 + fr(W[at2 + 1] * values[base + O[at2 + 1]]));
      return;
    }
    const n = 1 << active;
    let r = 0;
    for (let c = 0; c < n; c++) r = fr(r + fr(W[at2 + c] * values[base + O[at2 + c]]));
    this.gv[0] = r;
  }
  /**
   * §1c.3 with S2 for a run of `length` floats of keyform positions into
   * heap[dst…]: the weighted sum over the band's corners, four per kernel
   * pass. With every binding on a key it is 0 + Q, a plain copy unless the
   * run holds −0.
   */
  interpPositions(offsets, plain, band, dst, length2) {
    const k = this.k;
    const active = this.bandActive[band];
    const base = this.bandBase[band];
    if (active === 0) {
      if (plain[base]) k.copy(dst, offsets[base], length2);
      else k.sum1(dst, offsets[base], 1, length2);
      return;
    }
    let W = this.bandW;
    let O = this.bandO;
    let at2 = band * 16;
    if (active > 4) {
      this.bigTables(band);
      W = this.bigW;
      O = this.bigO;
      at2 = 0;
    }
    if (active === 1) {
      k.sum2(dst, offsets[base], offsets[base + O[at2 + 1]], W[at2], W[at2 + 1], length2);
      return;
    }
    const n = 1 << active;
    for (let c = 0; c < n; c += 4) {
      const i = at2 + c;
      k.sum4(
        dst,
        offsets[base + O[i]],
        offsets[base + O[i + 1]],
        offsets[base + O[i + 2]],
        offsets[base + O[i + 3]],
        W[i],
        W[i + 1],
        W[i + 2],
        W[i + 3],
        length2,
        c > 0 ? 1 : 0
      );
    }
  }
  /** Adds positional blend shapes to heap[dst…] (§1c.4, S4: the base keyform reads as zeros). */
  blendPositions(dst, length2, blends) {
    const zero2 = this.zeroOffset;
    for (let j = 0; j < blends.length; j++) {
      const g = blends[j];
      const offsets = this.plan.blends[g].positionOffsets;
      const i = this.blendIndex[g];
      const t = this.blendT[g];
      const w = this.blendWeight[g];
      const a = offsets[i] < 0 ? zero2 : offsets[i];
      if (t === 0) this.k.blend0(dst, a, w, length2);
      else {
        const b = offsets[i + 1] < 0 ? zero2 : offsets[i + 1];
        this.k.blend1(dst, a, b, this.blendWa[g], this.blendWb[g], w, length2);
      }
    }
  }
  // ---------------------------------------------------------------- parts
  /** §1c.5 (parts) and §1c.6. */
  evaluateParts() {
    const parts = this.model.parts;
    const plans2 = this.plan.parts;
    for (let p = 0; p < plans2.length; p++) {
      const plan = plans2[p];
      const parent = parts.parent[p];
      this.partActive[p] = parts.enabled[p] && !this.bandOutOfRange[plan.band] && (parent < 0 || this.partActive[parent]) ? 1 : 0;
      this.evalProps(plan.props, 1, plan.band, plan.blends, 0, plan.blends.length > 0);
      this.partDrawOrder[p] = this.pv[0];
    }
  }
  // ------------------------------------------------------------ deformers
  /** §1c.5 (deformers) and §1c.7, skipping deformers whose inputs did not change. */
  evaluateDeformers() {
    const d = this.model.deformers;
    const plans2 = this.plan.deformers;
    const first = this.firstEvaluation || !this.incremental || this.fullPass;
    for (let i = 0; i < plans2.length; i++) {
      const plan = plans2[i];
      const parent = d.parent[i];
      const part = d.part[i];
      const band = plan.band;
      this.deformerActive[i] = d.enabled[i] && !this.bandOutOfRange[band] && (part < 0 || this.partActive[part]) && (parent < 0 || this.deformerActive[parent]) ? 1 : 0;
      const dirty = first || this.deformerPatched[i] === 1 || this.bandChanged[band] === 1 || this.blendsChanged(plan.blends) || parent >= 0 && this.deformerDirty[parent] === 1;
      this.deformerDirty[i] = dirty ? 1 : 0;
      if (!dirty) continue;
      const pv = this.pv;
      this.evalProps(plan.props, plan.kind === 1 ? 11 : 7, band, plan.blends);
      if (this.clampTargets && plan.blends.length > 0) {
        this.clampTargetColors(0, this.hasColors);
        if (plan.kind === 1) {
          pv[7] = clampTarget(pv[7], -TARGET_ANGLE_LIMIT, TARGET_ANGLE_LIMIT);
          pv[10] = clampTarget(pv[10], TARGET_SCALE_MIN, TARGET_SCALE_MAX);
        }
      }
      if (plan.kind === 0) this.evaluateWarp(i, parent);
      else this.evaluateRotation(i, parent);
      const opacity = pv[0];
      this.deformerOpacity[i] = parent >= 0 ? fr(opacity * this.deformerOpacity[parent]) : opacity;
      const base = i * 6;
      const acc = this.deformerColors;
      if (this.hasColors) {
        for (let ch = 0; ch < 6; ch++) acc[base + ch] = pv[1 + ch];
        if (parent >= 0) combineColors(acc, base, acc, parent * 6);
      } else {
        acc[base] = 1;
        acc[base + 1] = 1;
        acc[base + 2] = 1;
        acc[base + 3] = 0;
        acc[base + 4] = 0;
        acc[base + 5] = 0;
      }
    }
  }
  evaluateWarp(i, parent) {
    const plan = this.plan.deformers[i];
    const band = plan.band;
    const grid = this.gridOffset[i];
    const length2 = plan.gridLength;
    const base = this.bandBase[band];
    if (parent >= 0 && this.bandActive[band] === 0 && plan.blends.length === 0 && plan.plainRun[base]) {
      this.mapThrough(parent, plan.positionOffsets[base], grid, length2 / 2);
    } else {
      this.interpPositions(plan.positionOffsets, plan.plainRun, band, grid, length2);
      if (plan.blends.length) this.blendPositions(grid, length2, plan.blends);
      if (parent >= 0) this.mapThrough(parent, grid, grid, length2 / 2);
    }
    this.sigma[i] = parent < 0 ? 1 : this.plan.deformers[parent].kind === 1 ? this.rotScale[parent] : this.sigma[parent];
  }
  evaluateRotation(i, parent) {
    const plan = this.plan.deformers[i];
    const band = plan.band;
    const kf = this.model.keyforms;
    const a = this.pv[7];
    const x = this.pv[8];
    const y = this.pv[9];
    const s = this.pv[10];
    const cornerKeyform = plan.firstKeyform + this.bandBase[band];
    this.rotMirrorX[i] = kf.rotationMirrorX[cornerKeyform] === 1 ? 1 : 0;
    this.rotMirrorY[i] = kf.rotationMirrorY[cornerKeyform] === 1 ? 1 : 0;
    const base = plan.baseAngle;
    let ox, oy, angle, scale;
    if (parent < 0) {
      ox = x;
      oy = y;
      angle = fr(a + base);
      scale = s;
    } else {
      const rotationParent = this.plan.deformers[parent].kind === 1;
      const h = this.heap;
      const pr = this.probeOffset;
      h[pr] = x;
      h[pr + 1] = y;
      h[pr + 2] = x;
      h[pr + 3] = fr(y - (rotationParent ? PROBE_ROTATION : PROBE_WARP));
      this.mapThrough(parent, pr, pr + 4, 2);
      ox = h[pr + 4];
      oy = h[pr + 5];
      angle = probedAngle(a, base, ox, oy, h[pr + 6], h[pr + 7]);
      scale = fr(s * (rotationParent ? this.rotScale[parent] : this.sigma[parent]));
    }
    const [c, sn] = rotationCS(angle, scale);
    this.rotOx[i] = ox;
    this.rotOy[i] = oy;
    this.rotAngle[i] = angle;
    this.rotScale[i] = scale;
    this.rotC[i] = c;
    this.rotS[i] = sn;
  }
  /** Maps `count` points heap[src…] → heap[dst…] (src = dst allowed) through deformer `def`'s world form. */
  mapThrough(def, src, dst, count) {
    const plan = this.plan.deformers[def];
    if (plan.kind === 1) {
      this.k.rotate(
        src,
        dst,
        count,
        this.rotC[def],
        this.rotS[def],
        1,
        this.rotOx[def],
        this.rotOy[def],
        this.rotMirrorX[def],
        this.rotMirrorY[def]
      );
      return;
    }
    this.k.warp(
      this.gridOffset[def],
      plan.rows,
      plan.columns,
      plan.bilinear ? 1 : 0,
      src,
      dst,
      count,
      this.scratchOffset
    );
  }
  // --------------------------------------------------------------- meshes
  /**
   * §1c.5 (art meshes) and §1c.9. Vertices only for active meshes whose inputs
   * changed (or changed while they were inactive); inactive meshes keep their
   * arrays (C4).
   */
  evaluateMeshes() {
    const me = this.model.meshes;
    const plans2 = this.plan.meshes;
    const first = this.firstEvaluation || !this.incremental || this.fullPass;
    const colors = this.colors;
    for (let i = 0; i < plans2.length; i++) {
      const plan = plans2[i];
      const band = plan.band;
      const part = me.part[i];
      const def = me.deformer[i];
      this.drawableActive[i] = me.enabled[i] && !this.bandOutOfRange[band] && (part < 0 || this.partActive[part]) && (def < 0 || this.deformerActive[def]) ? 1 : 0;
      const dirty = first || this.meshPatched[i] === 1 || this.bandChanged[band] === 1 || this.blendsChanged(plan.blends) || def >= 0 && this.deformerDirty[def] === 1;
      const evaluate = this.drawableActive[i] === 1 && (dirty || this.meshStale[i] === 1);
      if (!this.drawableActive[i] && dirty) this.meshStale[i] = 1;
      this.meshEvaluated[i] = evaluate ? 1 : 0;
      if (evaluate) {
        this.meshStale[i] = 0;
        const V = me.vertexCount[i];
        const local = this.localOffset[i];
        const base2 = this.bandBase[band];
        if (def >= 0 && this.bandActive[band] === 0 && plan.blends.length === 0 && plan.plainRun[base2]) {
          this.mapThrough(def, plan.positionOffsets[base2], local, V);
        } else {
          this.interpPositions(plan.positionOffsets, plan.plainRun, band, local, 2 * V);
          if (plan.blends.length) this.blendPositions(local, 2 * V, plan.blends);
          if (def >= 0) this.mapThrough(def, local, local, V);
        }
      }
      if (this.drawableActive[i] === 0) {
        if (plan.blends.length) {
          this.blendPositions(this.outOffset[i], 2 * me.vertexCount[i], plan.blends);
          this.drawableVertexVersion[i]++;
          this.meshStale[i] = 1;
        }
        this.drawableVisible[i] = 0;
        continue;
      }
      const pv = this.pv;
      this.evalProps(plan.props, 8, band, plan.blends, 1, plan.blends.length > 0);
      if (this.clampTargets && plan.blends.length > 0) {
        pv[0] = clampTarget(pv[0], 0, 1);
        if (this.hasColors) for (let ch = 2; ch < 8; ch++) pv[ch] = clampTarget(pv[ch], 0, 1);
      }
      let op2 = pv[0];
      if (def >= 0) op2 = fr(op2 * this.deformerOpacity[def]);
      const chain = this.meshPartChain[i];
      if (chain.length) {
        let acc = this.partOpacities[chain[chain.length - 1]];
        for (let c = chain.length - 2; c >= 0; c--) acc = fr(acc * this.partOpacities[chain[c]]);
        op2 = fr(op2 * acc);
      }
      this.drawableOpacity[i] = op2;
      this.drawableDrawOrder[i] = pv[1];
      const base = i * 3;
      if (this.hasColors) {
        if (def >= 0) {
          for (let ch = 0; ch < 6; ch++) colors[ch] = pv[2 + ch];
          combineColors(colors, 0, this.deformerColors, def * 6);
          for (let ch = 0; ch < 3; ch++) {
            this.drawableMultiply[base + ch] = clamp01(colors[ch]);
            this.drawableScreen[base + ch] = clamp01(colors[3 + ch]);
          }
        } else
          for (let ch = 0; ch < 3; ch++) {
            this.drawableMultiply[base + ch] = pv[2 + ch];
            this.drawableScreen[base + ch] = pv[5 + ch];
          }
      } else {
        this.drawableMultiply[base] = 1;
        this.drawableMultiply[base + 1] = 1;
        this.drawableMultiply[base + 2] = 1;
        this.drawableScreen[base] = 0;
        this.drawableScreen[base + 1] = 0;
        this.drawableScreen[base + 2] = 0;
      }
      this.drawableVisible[i] = op2 !== 0 ? 1 : 0;
    }
  }
  /**
   * §1c.10 with C4: glues in file order, pairs applied
   * sequentially, in place on the persistent arrays of all glued meshes,
   * active or not. Active glued meshes start from their fresh positions and
   * are converted to output space afterwards; inactive ones keep their array
   * as it stands (so their glue changes accumulate from call to call).
   */
  applyGlue() {
    const g = this.model.glues;
    const plans2 = this.plan.glues;
    const meshes = this.plan.glueMeshes;
    if (plans2.length === 0 || !this.glueOn) return;
    let run = this.firstEvaluation || !this.incremental || this.fullPass || this.gluePatched;
    for (let k = 0; !run && k < meshes.length; k++) {
      const d = meshes[k];
      if (!this.drawableActive[d] || !this.wasActive[d] || this.meshEvaluated[d]) run = true;
    }
    for (let k = 0; !run && k < plans2.length; k++) {
      if (this.bandChanged[plans2[k].band] || this.blendsChanged(plans2[k].blends)) run = true;
    }
    if (!run) return;
    const vertexCount = this.model.meshes.vertexCount;
    for (let k = 0; k < meshes.length; k++) {
      const d = meshes[k];
      this.drawableVertexVersion[d]++;
      if (this.drawableActive[d])
        this.k.copy(this.outOffset[d], this.localOffset[d], 2 * vertexCount[d]);
    }
    const h = this.heap;
    for (let i = 0; i < plans2.length; i++) {
      const plan = plans2[i];
      this.evalProps(plan.props, 1, plan.band, plan.blends);
      const intensity = this.clampTargets && plan.blends.length > 0 ? clampTarget(this.pv[0], 0, 1) : this.pv[0];
      const A = this.outOffset[g.meshA[i]];
      const B = this.outOffset[g.meshB[i]];
      const va = g.vertexA[i];
      const vb = g.vertexB[i];
      const wa = g.weightA[i];
      const wb = g.weightB[i];
      for (let p = 0; p < va.length; p++) {
        const ia = A + 2 * va[p];
        const ib = B + 2 * vb[p];
        const fa = wa[p];
        const fb = wb[p];
        const ax = h[ia];
        const ay = h[ia + 1];
        const bx = h[ib];
        const by = h[ib + 1];
        h[ia] = fr(ax + fr(fr(fr(bx - ax) * fa) * intensity));
        h[ia + 1] = fr(ay + fr(fr(fr(by - ay) * fa) * intensity));
        h[ib] = fr(bx + fr(fr(fr(ax - bx) * fb) * intensity));
        h[ib + 1] = fr(by + fr(fr(fr(ay - by) * fb) * intensity));
      }
    }
    if (!this.flipOutput) return;
    for (let k = 0; k < meshes.length; k++) {
      const d = meshes[k];
      if (this.drawableActive[d])
        this.k.flipY(this.outOffset[d], this.outOffset[d], 2 * vertexCount[d]);
    }
  }
  /**
   * §1c.11 for the meshes without glue that were evaluated in this call:
   * negate y unless canvas flag bit 0 is set. Arrays of meshes that were not
   * evaluated keep their contents (C4).
   */
  convertOutput() {
    const vertexCount = this.model.meshes.vertexCount;
    for (let i = 0; i < vertexCount.length; i++) {
      if (this.isGlued[i] || !this.meshEvaluated[i]) continue;
      this.drawableVertexVersion[i]++;
      const n = 2 * vertexCount[i];
      if (this.flipOutput) this.k.flipY(this.outOffset[i], this.localOffset[i], n);
      else this.k.copy(this.outOffset[i], this.localOffset[i], n);
    }
    this.wasActive.set(this.drawableActive);
  }
  /** §1c.14 (opacity and colors; render order is assigned with drawables). */
  evaluateOffscreens() {
    const plans2 = this.plan.offscreens;
    for (let o = 0; o < plans2.length; o++) {
      const plan = plans2[o];
      const pv = this.pv;
      this.evalProps(plan.props, 7, plan.band, plan.blends);
      if (this.clampTargets && plan.blends.length > 0) this.clampTargetColors(0, true);
      let op2 = fr(pv[0] * this.partOpacities[plan.owner]);
      const chain = plan.partChain;
      for (let c = 0; c < chain.length; c++) op2 = fr(op2 * this.partOpacities[chain[c]]);
      this.offscreenOpacity[o] = op2;
      for (let ch = 0; ch < 3; ch++) {
        this.offscreenMultiply[o * 3 + ch] = pv[1 + ch];
        this.offscreenScreen[o * 3 + ch] = pv[4 + ch];
      }
    }
  }
};
function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function combineColors(colors, cBase, acc, pBase) {
  for (let ch = 0; ch < 3; ch++) {
    colors[cBase + ch] = fr(colors[cBase + ch] * acc[pBase + ch]);
    const s = colors[cBase + 3 + ch];
    const ps = acc[pBase + 3 + ch];
    colors[cBase + 3 + ch] = fr(fr(s + ps) - fr(s * ps));
  }
}

// src/anim/json.ts
var AnimationFormatError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "AnimationFormatError";
  }
};
function parseJson(input, label) {
  let text = typeof input === "string" ? input : decodeUtf8(input);
  if (text.charCodeAt(0) === 65279) text = text.slice(1);
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new AnimationFormatError(`${label}: invalid JSON (${e.message})`);
  }
}
var isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var obj = (v) => isObject(v) ? v : {};
var arr = (v) => Array.isArray(v) ? v : [];
var num = (v, fallback) => typeof v === "number" ? v : fallback;
var optNum = (v) => typeof v === "number" ? v : void 0;
var str = (v, fallback = "") => typeof v === "string" ? v : fallback;
var bool = (v, fallback = false) => typeof v === "boolean" ? v : fallback;

// src/anim/motion.ts
var LINEAR = 0;
var BEZIER = 1;
var STEPPED = 2;
var INVERSE_STEPPED = 3;
var RANK = { Model: 0, Parameter: 1, PartOpacity: 2 };
function parseMotion(input, label = "motion") {
  const json = typeof input === "string" || input instanceof Uint8Array ? parseJson(input, label) : input;
  if (!isObject(json)) throw new AnimationFormatError(`${label}: not a JSON object`);
  const meta = obj(json.Meta);
  const fade = (v) => {
    const x = optNum(v);
    return x === void 0 || x < 0 ? 1 : x;
  };
  const rawCurves = arr(json.Curves);
  const writtenCurves = rawCurves.map((c) => {
    const cc = obj(c);
    return {
      ..."FadeInTime" in cc ? { fadeIn: cc.FadeInTime } : {},
      ..."FadeOutTime" in cc ? { fadeOut: cc.FadeOutTime } : {}
    };
  });
  let segments = 0;
  let pointCount = 0;
  const parsed = [];
  rawCurves.forEach((c, k) => {
    const cc = obj(c);
    const s = arr(cc.Segments);
    const values = [];
    const kinds = [];
    const starts = [];
    for (const v of s) {
      if (typeof v !== "number")
        throw new AnimationFormatError(`${label}: curve ${k}: non-numeric segment data`);
    }
    const n = s;
    if (n.length < 2) throw new AnimationFormatError(`${label}: curve ${k}: no first point`);
    values.push(n[0], n[1]);
    let i = 2;
    while (i < n.length) {
      const code = n[i];
      const first = values.length / 2 - 1;
      const need = code === BEZIER ? 6 : 2;
      if (code !== LINEAR && code !== BEZIER && code !== STEPPED && code !== INVERSE_STEPPED)
        throw new AnimationFormatError(`${label}: curve ${k}: unknown segment code ${code}`);
      if (i + need > n.length - 1)
        throw new AnimationFormatError(`${label}: curve ${k}: truncated segment`);
      for (let j = 1; j <= need; j++) values.push(n[i + j]);
      kinds.push(code);
      starts.push(first);
      i += need + 1;
    }
    segments += kinds.length;
    pointCount += values.length / 2;
    const fadeIn = optNum(cc.FadeInTime);
    const fadeOut = optNum(cc.FadeOutTime);
    parsed.push({
      target: str(cc.Target),
      id: str(cc.Id),
      fadeIn,
      fadeOut,
      points: Float64Array.from(values),
      kinds: Uint8Array.from(kinds),
      starts: Uint32Array.from(starts)
    });
  });
  const check2 = (key, actual) => {
    const declared = num(meta[key], 0);
    if (declared !== actual)
      throw new AnimationFormatError(
        `${label}: Meta.${key} is ${declared}, but the file has ${actual}`
      );
  };
  check2("CurveCount", rawCurves.length);
  check2("TotalSegmentCount", segments);
  check2("TotalPointCount", pointCount);
  const curves = [];
  let rank = 0;
  for (const c of parsed) {
    const r = RANK[c.target];
    if (r === void 0 || r < rank) break;
    rank = r;
    curves.push(c);
  }
  const events = arr(json.UserData).map((e) => {
    const ee = obj(e);
    return { time: num(ee.Time, 0), value: str(ee.Value) };
  });
  return {
    label,
    duration: num(meta.Duration, 0),
    fps: num(meta.Fps, 0),
    restricted: bool(meta.AreBeziersRestricted),
    loop: bool(meta.Loop),
    fadeIn: fade(meta.FadeInTime),
    fadeOut: fade(meta.FadeOutTime),
    written: {
      meta: JSON.parse(JSON.stringify(meta)),
      curves: writtenCurves
    },
    curves,
    ignoredCurves: parsed.length - curves.length,
    events
  };
}
var EPS = 1e-5;
function solveBezierParameter(t0, t1, t2, t3, tau) {
  const a3 = t3 - 3 * t2 + 3 * t1 - t0;
  const a2 = 3 * t2 - 6 * t1 + 3 * t0;
  const a1 = 3 * t1 - 3 * t0;
  const a0 = t0 - tau;
  let s;
  if (Math.abs(a3) < EPS) {
    if (Math.abs(a2) < EPS) s = Math.abs(a1) < EPS ? -a0 : -a0 / a1;
    else s = -(a1 + Math.sqrt(a1 * a1 - 4 * a2 * a0)) / (2 * a2);
  } else {
    const b = a2 / a3;
    const c = a1 / a3;
    const d = a0 / a3;
    const p = (3 * c - b * b) / 3;
    const q2 = (2 * b * b * b - 9 * b * c + 27 * d) / 27;
    const D = q2 / 2 * (q2 / 2) + p / 3 * (p / 3) * (p / 3);
    const near = (x) => Math.abs(x - 0.5) < 0.51;
    if (D < 0) {
      const m = -p / 3;
      const r = Math.sqrt(m * m * m);
      const phi = Math.acos(Math.min(Math.max(-q2 / (2 * r), -1), 1));
      const k = 2 * Math.cbrt(r);
      const cand = (j) => k * Math.cos((phi + 2 * Math.PI * j) / 3) - b / 3;
      const s0 = cand(0);
      if (near(s0)) s = s0;
      else {
        const s1 = cand(1);
        s = near(s1) ? s1 : cand(2);
      }
    } else if (D === 0) {
      const u = Math.cbrt(-q2 / 2);
      const first = 2 * u - b / 3;
      s = near(first) ? first : -u - b / 3;
    } else {
      const root = Math.sqrt(D);
      s = Math.cbrt(root - q2 / 2) - Math.cbrt(root + q2 / 2) - b / 3;
    }
  }
  return Math.min(Math.max(s, 0), 1);
}
function evaluateCurve(curve, tau, restricted, loopLength) {
  const p = curve.points;
  const kinds = curve.kinds;
  const starts = curve.starts;
  for (let k = 0; k < kinds.length; k++) {
    const kind2 = kinds[k];
    const i = starts[k];
    const end = kind2 === BEZIER ? i + 3 : i + 1;
    if (!(p[2 * end] > tau)) continue;
    const t0 = p[2 * i];
    const v0 = p[2 * i + 1];
    switch (kind2) {
      case LINEAR: {
        const t1 = p[2 * end];
        const v1 = p[2 * end + 1];
        const s = Math.max(0, (tau - t0) / (t1 - t0));
        return v0 + (v1 - v0) * s;
      }
      case STEPPED:
        return v0;
      case INVERSE_STEPPED:
        return p[2 * end + 1];
      default: {
        const t1 = p[2 * i + 2];
        const v1 = p[2 * i + 3];
        const t2 = p[2 * i + 4];
        const v2 = p[2 * i + 5];
        const t3 = p[2 * i + 6];
        const v3 = p[2 * i + 7];
        const s = restricted ? Math.max(0, (tau - t0) / (t3 - t0)) : solveBezierParameter(t0, t1, t2, t3, tau);
        const lerp = (a, b) => a + (b - a) * s;
        const q1 = lerp(v0, v1);
        const q2 = lerp(v1, v2);
        const q3 = lerp(v2, v3);
        const r1 = lerp(q1, q2);
        const r2 = lerp(q2, q3);
        return lerp(r1, r2);
      }
    }
  }
  const last = p.length / 2 - 1;
  const tLast = p[2 * last];
  const vLast = p[2 * last + 1];
  if (loopLength !== void 0 && kinds.length > 0 && tau < loopLength) {
    const vFirst = p[1];
    const kind2 = kinds[kinds.length - 1];
    if (kind2 === STEPPED) return vLast;
    if (kind2 === INVERSE_STEPPED) return vFirst;
    const s = Math.max(0, (tau - tLast) / (loopLength - tLast));
    return vLast + (vFirst - vLast) * s;
  }
  return vLast;
}

// src/anim/physics.ts
var kind = (v) => v === "X" || v === "Y" ? v : v === "Angle" ? "Angle" : "X";
function parsePhysics(input, label = "physics") {
  const json = typeof input === "string" || input instanceof Uint8Array ? parseJson(input, label) : input;
  if (!isObject(json)) throw new AnimationFormatError(`${label}: not a JSON object`);
  const meta = obj(json.Meta);
  const norm = (v) => {
    const o = obj(v);
    return { minimum: num(o.Minimum, 0), default: num(o.Default, 0), maximum: num(o.Maximum, 0) };
  };
  const settings = arr(json.PhysicsSettings).map((s) => {
    const ss = obj(s);
    const n = obj(ss.Normalization);
    return {
      id: str(ss.Id),
      inputs: arr(ss.Input).map((i) => {
        const ii = obj(i);
        return {
          source: str(obj(ii.Source).Id),
          weight: num(ii.Weight, 0),
          type: kind(ii.Type),
          reflect: bool(ii.Reflect)
        };
      }),
      outputs: arr(ss.Output).map((o) => {
        const oo = obj(o);
        return {
          destination: str(obj(oo.Destination).Id),
          vertexIndex: num(oo.VertexIndex, 0),
          scale: num(oo.Scale, 0),
          weight: num(oo.Weight, 0),
          type: kind(oo.Type),
          reflect: bool(oo.Reflect)
        };
      }),
      particles: arr(ss.Vertices).map((v) => {
        const vv = obj(v);
        const p = obj(vv.Position);
        return {
          x: num(p.X, 0),
          y: num(p.Y, 0),
          mobility: num(vv.Mobility, 0),
          delay: num(vv.Delay, 0),
          acceleration: num(vv.Acceleration, 0),
          radius: num(vv.Radius, 0)
        };
      }),
      position: norm(n.Position),
      angle: norm(n.Angle)
    };
  });
  const totals = [
    ["PhysicsSettingCount", settings.length],
    ["TotalInputCount", settings.reduce((a, s) => a + s.inputs.length, 0)],
    ["TotalOutputCount", settings.reduce((a, s) => a + s.outputs.length, 0)],
    ["VertexCount", settings.reduce((a, s) => a + s.particles.length, 0)]
  ];
  for (const [key, actual] of totals) {
    const declared = num(meta[key], NaN);
    if (declared !== actual)
      throw new AnimationFormatError(
        `${label}: Meta.${key} is ${meta[key]}, but the file has ${actual}`
      );
  }
  const forces = isObject(meta.EffectiveForces) ? meta.EffectiveForces : null;
  const vec2 = (v) => {
    const o = obj(v);
    return { x: num(o.X, 0), y: num(o.Y, 0) };
  };
  return {
    label,
    fps: num(meta.Fps, 0),
    settings,
    names: arr(meta.PhysicsDictionary).map((d) => ({ id: str(obj(d).Id), name: str(obj(d).Name) })),
    effectiveForces: forces ? { gravity: vec2(forces.Gravity), wind: vec2(forces.Wind) } : null
  };
}
function writePhysics(file, options = {}) {
  const n = (v, where) => {
    if (typeof v !== "number" || !Number.isFinite(v))
      throw new RangeError(`writePhysics: ${where} is ${v}, not a finite number`);
    return v;
  };
  const t = (v, where) => {
    if (v !== "X" && v !== "Y" && v !== "Angle")
      throw new RangeError(`writePhysics: ${where} is ${JSON.stringify(v)}, not X, Y or Angle`);
    return v;
  };
  const xy = (v, where) => ({
    X: n(v.x, `${where}.x`),
    Y: n(v.y, `${where}.y`)
  });
  const range = (v, where) => ({
    Minimum: n(v.minimum, `${where}.minimum`),
    Default: n(v.default, `${where}.default`),
    Maximum: n(v.maximum, `${where}.maximum`)
  });
  const forces = file.effectiveForces ?? { gravity: { x: 0, y: -1 }, wind: { x: 0, y: 0 } };
  const json = {
    Version: 3,
    Meta: {
      PhysicsSettingCount: file.settings.length,
      TotalInputCount: file.settings.reduce((a, s) => a + s.inputs.length, 0),
      TotalOutputCount: file.settings.reduce((a, s) => a + s.outputs.length, 0),
      VertexCount: file.settings.reduce((a, s) => a + s.particles.length, 0),
      Fps: n(file.fps, "fps"),
      EffectiveForces: {
        Gravity: xy(forces.gravity, "effectiveForces.gravity"),
        Wind: xy(forces.wind, "effectiveForces.wind")
      },
      PhysicsDictionary: file.names.map((d) => ({ Id: d.id, Name: d.name }))
    },
    PhysicsSettings: file.settings.map((s, i) => {
      const at2 = `settings[${i}]`;
      return {
        Id: s.id,
        Input: s.inputs.map((x, k) => ({
          Source: { Target: "Parameter", Id: x.source },
          Weight: n(x.weight, `${at2}.inputs[${k}].weight`),
          Type: t(x.type, `${at2}.inputs[${k}].type`),
          Reflect: x.reflect === true
        })),
        Output: s.outputs.map((o, k) => ({
          Destination: { Target: "Parameter", Id: o.destination },
          VertexIndex: n(o.vertexIndex, `${at2}.outputs[${k}].vertexIndex`),
          Scale: n(o.scale, `${at2}.outputs[${k}].scale`),
          Weight: n(o.weight, `${at2}.outputs[${k}].weight`),
          Type: t(o.type, `${at2}.outputs[${k}].type`),
          Reflect: o.reflect === true
        })),
        Vertices: s.particles.map((p, k) => ({
          Position: xy(p, `${at2}.particles[${k}]`),
          Mobility: n(p.mobility, `${at2}.particles[${k}].mobility`),
          Delay: n(p.delay, `${at2}.particles[${k}].delay`),
          Acceleration: n(p.acceleration, `${at2}.particles[${k}].acceleration`),
          Radius: n(p.radius, `${at2}.particles[${k}].radius`)
        })),
        Normalization: {
          Position: range(s.position, `${at2}.position`),
          Angle: range(s.angle, `${at2}.angle`)
        }
      };
    })
  };
  return JSON.stringify(json, null, options.indent ?? "	");
}
function angleBetween(ux, uy, wx, wy) {
  let r = Math.atan2(wy, wx) - Math.atan2(uy, ux);
  if (r > Math.PI) r -= 2 * Math.PI;
  else if (r < -Math.PI) r += 2 * Math.PI;
  return r;
}
function normalize(v, pmin, pmax, n, reflect) {
  const lo = Math.min(pmin, pmax);
  const hi = Math.max(pmin, pmax);
  const x = Math.min(Math.max(v, lo), hi);
  const mid = lo + Math.abs(hi - lo) / 2;
  const nLo = Math.min(n.minimum, n.maximum);
  const nHi = Math.max(n.minimum, n.maximum);
  const nDef = n.default;
  const d = x - mid;
  let r;
  if (d > 0) r = hi === mid ? 0 : d * ((nHi - nDef) / (hi - mid)) + nDef;
  else if (d < 0) r = lo === mid ? 0 : d * ((nLo - nDef) / (lo - mid)) + nDef;
  else r = nDef;
  return reflect ? r : -r;
}
var STATE_FORMAT = "mochi2d-physics-state/1";
var MAX_STEPS_PER_FRAME = 1e4;
var PhysicsRig = class {
  constructor(file, values) {
    this.file = file;
    this.values = values;
    this.work = new Float32Array(values.values.length);
    this.settingStrengths = new Float64Array(file.settings.length).fill(1);
    this.settingWinds = new Float64Array(file.settings.length).fill(1);
    this.states = file.settings.map((s) => {
      let sum = 0;
      return {
        setting: s,
        // 3n.1: the root at its file position; particle i at (0, R₁ + … + Rᵢ).
        particles: s.particles.map((p, i) => {
          if (i > 0) sum += p.radius;
          return { x: i === 0 ? p.x : 0, y: i === 0 ? p.y : sum, vx: 0, vy: 0, gx: 0, gy: 1 };
        }),
        outputs: s.outputs.map((o) => ({ cur: 0, prev: 0, target: values.index(o.destination) })),
        sources: s.inputs.map((i) => values.index(i.source))
      };
    });
  }
  /** Gravity G and wind V (3n.2): application options, read at every step. */
  gravity = [0, -1];
  wind = [0, 0];
  /**
   * Strength (not reference behavior): how far the physics moves its
   * parameters, for the whole rig, times each setting's own (file order). The
   * product k applies to every output of the setting (see `written`); 1, the
   * default, is the reference.
   */
  strength = 1;
  settingStrengths;
  /**
   * Wind multipliers per setting (not reference behavior, file order): a
   * setting's pendulums feel the wind V times its multiplier. 1, the
   * default, is the reference, bit for bit; 0 shields the setting from the
   * wind.
   */
  settingWinds;
  /**
   * In a frame with Δ ≤ 0, write the last outputs again (not reference
   * behavior: the reference writes none, 3n.3). Views turn it on, so a paused
   * view keeps its physics pose.
   */
  holdOnZeroSteps = false;
  /**
   * The internal step rate, steps per second (not reference behavior),
   * instead of the file's `Fps`: 0 steps once per frame (3n.3). Null, the
   * default: the file's.
   */
  rate = null;
  states;
  /** The interpolation factor of the last outputs written. */
  lambda = 0;
  rho = 0;
  input = null;
  work;
  stepped = false;
  /**
   * Destination parameter IDs written with weight ≥ 100 %, with the inputs
   * of the setting that writes them (for viewers). Settings write in file
   * order, so when several settings overwrite one parameter, the last one's
   * value shows: its inputs are given.
   */
  overwrittenParameters() {
    const out = /* @__PURE__ */ new Map();
    for (const s of this.file.settings)
      for (const o of s.outputs)
        if (o.weight >= 100 && this.values.index(o.destination) >= 0)
          out.set(o.destination, s.inputs);
    return out;
  }
  /** The step rate in use: {@link rate}, or the file's `Fps` (0: one step per frame). */
  get stepRate() {
    return this.rate ?? this.file.fps;
  }
  /** The rig's shape, which a saved state must match. */
  shape() {
    const out = [this.states.length];
    for (const s of this.states) out.push(s.particles.length, s.outputs.length);
    out.push(this.work.length);
    return out;
  }
  /** A copy of the simulation's state now (see {@link PhysicsState}). */
  saveState() {
    const shape = this.shape();
    let n = 4 + this.work.length;
    for (const s of this.states) n += 6 * s.particles.length + 2 * s.outputs.length;
    const d = new Float64Array(n);
    d[0] = this.rho;
    d[1] = this.lambda;
    d[2] = this.stepped ? 1 : 0;
    d[3] = this.input ? 1 : 0;
    let k = 4;
    for (const s of this.states) {
      for (const p of s.particles) {
        d[k++] = p.x;
        d[k++] = p.y;
        d[k++] = p.vx;
        d[k++] = p.vy;
        d[k++] = p.gx;
        d[k++] = p.gy;
      }
      for (const o of s.outputs) {
        d[k++] = o.cur;
        d[k++] = o.prev;
      }
    }
    if (this.input) d.set(this.input, k);
    return { format: STATE_FORMAT, shape, data: d };
  }
  /**
   * Puts the simulation back in a saved state: the next frame continues
   * exactly as it did after the save, given the same parameter values, step
   * lengths and options. RangeError when the state comes from another
   * physics file (its shape differs).
   */
  restoreState(state) {
    const shape = this.shape();
    const same = state?.format === STATE_FORMAT && state.shape.length === shape.length && state.shape.every((v, i) => v === shape[i]) && state.data instanceof Float64Array;
    let n = 4 + this.work.length;
    for (const s of this.states) n += 6 * s.particles.length + 2 * s.outputs.length;
    if (!same || state.data.length !== n)
      throw new RangeError("this physics state was saved from other physics settings");
    const d = state.data;
    this.rho = d[0];
    this.lambda = d[1];
    this.stepped = d[2] === 1;
    let k = 4;
    for (const s of this.states) {
      for (const p of s.particles) {
        p.x = d[k++];
        p.y = d[k++];
        p.vx = d[k++];
        p.vy = d[k++];
        p.gx = d[k++];
        p.gy = d[k++];
      }
      for (const o of s.outputs) {
        o.cur = d[k++];
        o.prev = d[k++];
      }
    }
    this.input = d[3] === 1 ? Float32Array.from(d.subarray(k, k + this.work.length)) : null;
  }
  /** 3n.3: one frame of length Δ. Writes the interpolated outputs into the parameters. */
  frame(dt) {
    if (dt <= 0) {
      if (this.holdOnZeroSteps && this.stepped) this.writeOutputs(this.lambda);
      return;
    }
    this.rho += dt;
    if (this.rho > 5) this.rho = 0;
    const values = this.values;
    if (!this.input) this.input = Float32Array.from(values.values);
    const fps = this.stepRate;
    const h = fps > 0 && fps < Infinity ? 1 / fps : dt;
    let steps = 0;
    while (this.rho >= h) {
      if (steps++ === MAX_STEPS_PER_FRAME) {
        this.rho %= h;
        break;
      }
      this.step(h);
      this.rho -= h;
    }
    if (!this.stepped) return;
    this.lambda = this.rho / h;
    this.writeOutputs(this.lambda);
  }
  /** The outputs at interpolation factor λ between the last two steps, into the parameters. */
  writeOutputs(lambda) {
    const values = this.values;
    this.states.forEach((s, i) => {
      const strength = this.strengthOf(i);
      s.setting.outputs.forEach((o, k) => {
        const st = s.outputs[k];
        if (st.target < 0) return;
        const v = st.prev * (1 - lambda) + st.cur * lambda;
        values.values[st.target] = this.written(
          o,
          st.target,
          v,
          values.values[st.target],
          strength
        );
      });
    });
  }
  /** The strength k of setting i: the rig's times the setting's. */
  strengthOf(i) {
    return this.strength * this.settingStrengths[i];
  }
  /**
   * The write rule of 3n.7: scale, limit to the destination's range, blend by
   * the weight, giving r from the current value c. With a strength k ≠ 1 (not
   * reference behavior) the parameter becomes c + (r − c)·k instead: k = 0
   * leaves it at c exactly, and above 1 the result is limited to the
   * destination's range again. k = 1 is the reference rule, bit for bit.
   */
  written(o, target2, value, current, strength = 1) {
    const sigma = o.type === "Angle" ? o.scale : 0;
    const lo = this.values.min[target2];
    const hi = this.values.max[target2];
    const z = Math.min(Math.max(value * sigma, lo), hi);
    const w = o.weight / 100;
    const r = w >= 1 ? z : current * (1 - w) + z * w;
    if (strength === 1) return r;
    if (strength === 0) return current;
    const e = current + (r - current) * strength;
    return strength > 1 ? Math.min(Math.max(e, lo), hi) : e;
  }
  /** 3n.4: one internal step of length h. */
  step(h) {
    const values = this.values;
    for (const s of this.states) for (const o of s.outputs) o.prev = o.cur;
    const u = h / this.rho;
    const I = this.input;
    const C = this.work;
    const v = values.values;
    for (let j = 0; j < C.length; j++) {
      C[j] = I[j] * (1 - u) + v[j] * u;
      I[j] = C[j];
    }
    for (let i = 0; i < this.states.length; i++) {
      const s = this.states[i];
      const strength = this.strengthOf(i);
      const set = s.setting;
      let x = 0;
      let y = 0;
      let a = 0;
      set.inputs.forEach((inp, k) => {
        const w = inp.weight / 100;
        const src = s.sources[k];
        const n = inp.type === "Angle" ? set.angle : set.position;
        const value = src >= 0 ? normalize(C[src], values.min[src], values.max[src], n, inp.reflect) : inp.reflect ? n.default : -n.default;
        if (inp.type === "X") x += value * w;
        else if (inp.type === "Y") y += value * w;
        else a += value * w;
      });
      const theta = -a / 180 * Math.PI;
      const xr = x * Math.cos(theta) - y * Math.sin(theta);
      const yr = xr * Math.sin(theta) + y * Math.cos(theta);
      this.pendulum(s, xr, yr, a, h, this.settingWinds[i]);
      set.outputs.forEach((o, k) => {
        const st = s.outputs[k];
        const value = this.outputValue(s, o);
        if (value === null) return;
        st.cur = value;
        if (st.target >= 0)
          C[st.target] = this.written(o, st.target, value, C[st.target], strength);
      });
    }
    this.stepped = true;
  }
  /** 3n.6. */
  pendulum(s, rx, ry, a, h, windScale) {
    const p = s.particles;
    const set = s.setting;
    p[0].x = rx;
    p[0].y = ry;
    let gx = Math.sin(a / 180 * Math.PI);
    let gy = Math.cos(a / 180 * Math.PI);
    const gl = Math.sqrt(gx * gx + gy * gy);
    gx /= gl;
    gy /= gl;
    const Vx = this.wind[0] * windScale;
    const Vy = this.wind[1] * windScale;
    const M = set.position.maximum;
    for (let i = 1; i < p.length; i++) {
      const cfg = set.particles[i];
      const q2 = p[i];
      const prev = p[i - 1];
      const Fx = gx * cfg.acceleration + Vx;
      const Fy = gy * cfg.acceleration + Vy;
      const lastX = q2.x;
      const lastY = q2.y;
      const k = cfg.delay * h * 30;
      const rX = q2.x - prev.x;
      const rY = q2.y - prev.y;
      const psi = angleBetween(q2.gx, q2.gy, gx, gy) / 5;
      const rpx = Math.cos(psi) * rX - rY * Math.sin(psi);
      const rpy = Math.sin(psi) * rpx + rY * Math.cos(psi);
      q2.x = prev.x + rpx;
      q2.y = prev.y + rpy;
      q2.x = q2.x + q2.vx * k + Fx * k * k;
      q2.y = q2.y + q2.vy * k + Fy * k * k;
      const dx = q2.x - prev.x;
      const dy = q2.y - prev.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      q2.x = prev.x + dx / len * cfg.radius;
      q2.y = prev.y + dy / len * cfg.radius;
      if (Math.abs(q2.x) < 1e-3 * M) q2.x = 0;
      if (k !== 0) {
        q2.vx = (q2.x - lastX) / k * cfg.mobility;
        q2.vy = (q2.y - lastY) / k * cfg.mobility;
      }
      q2.gx = gx;
      q2.gy = gy;
    }
  }
  /** 3n.7: an output's value, or null for an invalid vertex index. */
  outputValue(s, o) {
    const p = s.particles;
    const j = o.vertexIndex;
    if (j < 1 || j >= p.length) return null;
    const dx = p[j].x - p[j - 1].x;
    const dy = p[j].y - p[j - 1].y;
    let value;
    if (o.type === "X") value = dx;
    else if (o.type === "Y") value = dy;
    else {
      const gx = j >= 2 ? p[j - 1].x - p[j - 2].x : -this.gravity[0];
      const gy = j >= 2 ? p[j - 1].y - p[j - 2].y : -this.gravity[1];
      value = angleBetween(gx, gy, dx, dy);
    }
    return o.reflect ? -value : value;
  }
  /** 3n.8: the optional settle procedure, run once after load. */
  settle() {
    const values = this.values;
    const v = values.values;
    this.work.set(v);
    this.input = Float32Array.from(v);
    const C = this.work;
    for (let i = 0; i < this.states.length; i++) {
      const s = this.states[i];
      const strength = this.strengthOf(i);
      const Vx = this.wind[0] * this.settingWinds[i];
      const Vy = this.wind[1] * this.settingWinds[i];
      const set = s.setting;
      let x = 0;
      let y = 0;
      let a = 0;
      set.inputs.forEach((inp, k) => {
        const w = inp.weight / 100;
        const src = s.sources[k];
        const n = inp.type === "Angle" ? set.angle : set.position;
        const value = src >= 0 ? normalize(v[src], values.min[src], values.max[src], n, inp.reflect) : inp.reflect ? n.default : -n.default;
        if (inp.type === "X") x += value * w;
        else if (inp.type === "Y") y += value * w;
        else a += value * w;
      });
      const theta = -a / 180 * Math.PI;
      const xr = x * Math.cos(theta) - y * Math.sin(theta);
      const yr = xr * Math.sin(theta) + y * Math.cos(theta);
      const p = s.particles;
      p[0].x = xr;
      p[0].y = yr;
      let gx = Math.sin(a / 180 * Math.PI);
      let gy = Math.cos(a / 180 * Math.PI);
      const gl = Math.sqrt(gx * gx + gy * gy);
      gx /= gl;
      gy /= gl;
      const M = set.position.maximum;
      for (let i2 = 1; i2 < p.length; i2++) {
        const cfg = set.particles[i2];
        const q2 = p[i2];
        const prev = p[i2 - 1];
        const Fx = gx * cfg.acceleration + Vx;
        const Fy = gy * cfg.acceleration + Vy;
        const fl = Math.sqrt(Fx * Fx + Fy * Fy);
        q2.vx = 0;
        q2.vy = 0;
        q2.x = prev.x + Fx / fl * cfg.radius;
        q2.y = prev.y + Fy / fl * cfg.radius;
        if (Math.abs(q2.x) < 1e-3 * M) q2.x = 0;
        q2.gx = gx;
        q2.gy = gy;
      }
      set.outputs.forEach((o, k) => {
        const st = s.outputs[k];
        const value = this.outputValue(s, o);
        if (value === null) return;
        st.cur = value;
        st.prev = value;
        if (st.target >= 0) {
          v[st.target] = this.written(o, st.target, value, v[st.target], strength);
          C[st.target] = this.written(o, st.target, value, C[st.target], strength);
        }
      });
    }
    this.lambda = 0;
    this.stepped = true;
  }
};

// src/anim/values.ts
function wrapValue(x, lo, hi) {
  const L = hi - lo;
  const m = (d) => d - Math.floor(d / L) * L;
  if (x > hi) {
    const d = x - hi;
    return !Number.isFinite(d) || L === 0 ? hi : lo + m(d);
  }
  if (x < lo) {
    const d = lo - x;
    return !Number.isFinite(d) || L === 0 ? lo : hi - m(d);
  }
  return x;
}
var AnimationValues = class {
  ids;
  /** Current parameter values (float32). */
  values;
  /** Saved parameter values (3j steps 1 and 3). */
  saved;
  min;
  max;
  repeat;
  /** Free values (3g.3). */
  free = /* @__PURE__ */ new Map();
  /** Wrap mode (3g.2), off by default. */
  wrap = false;
  partIds;
  partOpacities;
  /** Opacities of part IDs that are not in the model (used only by poses). */
  freePartOpacities = /* @__PURE__ */ new Map();
  /** Model opacity (3g.5). */
  modelOpacity = 1;
  indexById = /* @__PURE__ */ new Map();
  partIndexById = /* @__PURE__ */ new Map();
  constructor(model) {
    const p = model.parameters;
    this.ids = p.ids;
    this.values = Float32Array.from(p.defaults);
    this.saved = Float32Array.from(p.defaults);
    this.min = Float32Array.from(p.min);
    this.max = Float32Array.from(p.max);
    this.repeat = Uint8Array.from(p.repeat);
    p.ids.forEach((id, i) => this.indexById.has(id) || this.indexById.set(id, i));
    this.partIds = model.parts.ids;
    this.partOpacities = Float32Array.from(model.parts.initialOpacity);
    model.parts.ids.forEach((id, i) => this.partIndexById.has(id) || this.partIndexById.set(id, i));
  }
  /** Index of the parameter with this ID, or −1. */
  index(id) {
    return this.indexById.get(id) ?? -1;
  }
  partIndex(id) {
    return this.partIndexById.get(id) ?? -1;
  }
  /** The value of an ID: its parameter value, or its free value (0 if never written). */
  get(id) {
    const i = this.indexById.get(id);
    return i === void 0 ? this.free.get(id) ?? 0 : this.values[i];
  }
  /** Limits (or, in wrap mode for repeating parameters, wraps) x to parameter i's range. */
  limit(i, x) {
    const lo = this.min[i];
    const hi = this.max[i];
    if (this.wrap && this.repeat[i]) return wrapValue(x, lo, hi);
    return Math.min(Math.max(x, lo), hi);
  }
  /** 3g.1: set parameter i to x with weight w. */
  setAt(i, x, w = 1) {
    const lim = this.limit(i, x);
    this.values[i] = w === 1 ? lim : this.values[i] * (1 - w) + lim * w;
  }
  /** Sets an ID: a parameter by 3g.1, otherwise its free value (no limit, double). */
  set(id, x, w = 1) {
    const i = this.indexById.get(id);
    if (i !== void 0) {
      this.setAt(i, x, w);
      return;
    }
    const c = this.free.get(id) ?? 0;
    this.free.set(id, w === 1 ? x : c * (1 - w) + x * w);
  }
  /** Adds x with weight w: sets v + x·w. */
  add(id, x, w = 1) {
    this.set(id, this.get(id) + x * w);
  }
  addAt(i, x, w = 1) {
    this.setAt(i, this.values[i] + x * w);
  }
  /** Multiplies by x with weight w: sets v·(1 + (x − 1)·w). */
  multiply(id, x, w = 1) {
    this.set(id, this.get(id) * (1 + (x - 1) * w));
  }
  /** 3j step 1: every model parameter takes its saved value. */
  restore() {
    this.values.set(this.saved);
  }
  /** 3j step 3: the saved values become the current ones. */
  save() {
    this.saved.set(this.values);
  }
  /** The opacity of a part, or of a free part entry (1 if never written). */
  partOpacity(id) {
    const i = this.partIndexById.get(id);
    return i === void 0 ? this.freePartOpacities.get(id) ?? 1 : this.partOpacities[i];
  }
  setPartOpacity(id, v) {
    const i = this.partIndexById.get(id);
    if (i === void 0) this.freePartOpacities.set(id, Math.fround(v));
    else this.partOpacities[i] = v;
  }
};

// src/anim/expression.ts
function parseExpression(input, label = "expression") {
  const json = typeof input === "string" || input instanceof Uint8Array ? parseJson(input, label) : input;
  if (!isObject(json)) throw new AnimationFormatError(`${label}: not a JSON object`);
  return {
    label,
    // Any number is accepted, a negative fade-in included (3d).
    fadeIn: optNum(json.FadeInTime) ?? 1,
    fadeOut: optNum(json.FadeOutTime) ?? 1,
    parameters: arr(json.Parameters).map((p) => {
      const pp = obj(p);
      const blend = str(pp.Blend);
      return {
        id: str(pp.Id),
        value: num(pp.Value, 0),
        blend: blend === "Multiply" || blend === "Overwrite" ? blend : "Add"
      };
    })
  };
}
export {
  AnimationValues,
  ModelInstance,
  PhysicsRig,
  evaluateCurve,
  loadMoc,
  parseExpression,
  parseMotion,
  parsePhysics,
  readMoc,
  validateMoc,
  writeMoc,
  writePhysics
};
