/**
 * 生成插值轴，让使用同一组有序参数的骨骼和网格共用绑定表。
 * @param {object} parameters 关键点及参数默认值。
 * @returns {object} 模型的轴、绑定表及关键帧写入方法。
 */
export default function bindings(parameters) {
  const keys = [];

  const ids = Object.keys(parameters);

  const axes = ids.map((id, index) => {
    const axis = parameters[id];

    const values = axis.keys;

    if (values.length === 0 || values.some(value => {
      return !Number.isFinite(value);
    })) {
      throw new Error(`参数 ${id} 缺少有效关键点`);
    }

    const firstKey = keys.length;

    keys.push(...values);

    return {
      id,
      min: values[0],
      max: values.at(-1),
      defaultValue: axis.default ?? 0,
      repeat: 0,
      decimals: 3,
      firstBinding: index,
      bindingCount: 1,
      firstKey,
      keyCount: values.length
    };
  });

  const bands = [];

  const bindingIndices = [];

  const groups = new Map();

  function bind({
    id, params = [], form
  }, output, convert) {
    const indices = params.map(name => {
      return ids.indexOf(name);
    });

    if (indices.includes(-1) || new Set(indices).size !== indices.length) {
      throw new Error(`${id} 引用了未知或重复的参数 ${params.join(", ")}`);
    }

    const key = indices.join(",");

    if (!groups.has(key)) {
      groups.set(key, bands.length);
      bands.push({
        firstEntry: bindingIndices.length,
        entryCount: indices.length
      });
      bindingIndices.push(...indices);
    }

    // MOC3 将第一个参数作为变化最快的轴，无轴时仍需写入一帧。
    const firstKeyform = output.length;

    const values = {};

    function visit(depth) {
      if (depth === 0) {
        output.push(convert(form(values)));

        return;
      }

      const name = params[depth - 1];

      const keysForAxis = parameters[name].keys;

      for (const value of keysForAxis) {
        values[name] = value;
        visit(depth - 1);
      }
    }

    visit(params.length);

    return {
      band: groups.get(key),
      firstKeyform,
      keyformCount: output.length - firstKeyform
    };
  }

  return {
    axes,
    keys,
    bands,
    bindingIndices,
    bind
  };
}
