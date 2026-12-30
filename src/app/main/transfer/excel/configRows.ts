import parseConfigValue from "./parseConfigValue";

interface IEntry {
  path: string;
  type: string;
  value: string;
}

/**
 * 设置及宠物按 JSON Pointer 展开，数组和对象也保留节点，空容器不会丢失。
 */
const configRows = {

  /**
   * 按 JSON Pointer 路径展开设置或宠物存档。
   * @param value 要写入工作表的存档内容。
   * @returns 包含路径、类型和值的配置行。
   */
  encode(value: unknown): IEntry[] {
    const rows: IEntry[] = [];

    function visit(input: unknown, path: string): void {
      if (input === undefined) {
        return;
      }

      const type = input === null ? "null" : (Array.isArray(input) ? "array" : typeof input);

      rows.push({
        path,
        type,
        value: input !== null && typeof input !== "object" ? String(input) : ""
      });

      if (input && typeof input === "object") {
        for (const [
          key,
          child
        ] of Object.entries(input)) {
          visit(child, `${path}/${key.replaceAll("~", "~0").replaceAll("/", "~1")}`);
        }
      }
    }

    visit(value, "");

    return rows;
  },

  /**
   * 根据配置行重建嵌套对象和数组，拒绝冲突的路径。
   * @param rows 从工作表解析出的配置行。
   * @returns 还原后的存档内容。
   */
  decode(rows: Record<string, unknown>[]): unknown {
    const nodes = new Map<string, unknown>();

    const sorted = rows.toSorted((a, b) => {
      return String(a.path).split("/").length - String(b.path).split("/").length;
    });

    for (const row of sorted) {
      const {
        path, type, value
      } = row as unknown as IEntry;

      if (nodes.has(path) || (path !== "" && !path.startsWith("/"))) {
        throw new Error(`配置路径重复或无效：${path}`);
      }

      const parsed = parseConfigValue(type, value, path);

      if (path !== "") {
        const separator = path.lastIndexOf("/");

        const parent = nodes.get(path.slice(0, separator));

        const encoded = path.slice(separator + 1);

        const key = encoded.replaceAll("~1", "/").replaceAll("~0", "~");

        if ((/~(?![01])/u).test(encoded) || [
          "__proto__",
          "prototype",
          "constructor"
        ].includes(key)
          || !parent || typeof parent !== "object" || Object.hasOwn(parent, key)) {
          throw new Error(`配置路径无效或缺少父节点：${path}`);
        }

        if (Array.isArray(parent) && key !== String(parent.length)) {
          throw new Error(`配置数组下标不连续：${path}`);
        }

        Object.defineProperty(parent, key, {
          value: parsed,
          enumerable: true,
          writable: true,
          configurable: true
        });
      }

      nodes.set(path, parsed);
    }

    if (!nodes.has("")) {
      throw new Error("配置缺少根节点。");
    }

    return nodes.get("");
  }
};

export default configRows;
