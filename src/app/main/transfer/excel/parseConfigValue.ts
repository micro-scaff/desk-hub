/**
 * 按配置行的显式类型还原值，容器仅创建空节点，再由路径填充。
 * @param type 配置值类型。
 * @param value 单元格中的文本值。
 * @param path 用于定位错误的配置路径。
 * @returns 对应的配置值或空容器。
 */
export default function parseConfigValue(type: string, value: string, path: string): unknown {
  if ([
    "object",
    "array",
    "null"
  ].includes(type) && value !== "") {
    throw new Error(`配置 ${path} 的容器或空值节点不能附带值。`);
  }

  switch (type) {
    case "object": { return {};
    }
    case "array": { return [];
    }
    case "null": { return null;
    }
    case "string": { return value;
    }
    case "boolean": {
      if (value !== "true" && value !== "false") {
        throw new Error(`配置 ${path} 必须是 true 或 false。`);
      }

      return value === "true";
    }
    case "number": {
      const number = Number(value);

      if (!value || !Number.isFinite(number)) {
        throw new Error(`配置 ${path} 必须是有限数字。`);
      }

      return number;
    }
    default: { throw new Error(`配置 ${path} 的值类型无效。`);
    }
  }
}
