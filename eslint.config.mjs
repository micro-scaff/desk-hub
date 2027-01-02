import {
  REACT
} from "@mt-kit/eslint-config";

import {
  basename,
  dirname,
  relative,
  resolve
} from "node:path";

/** 先解析相对路径和 @ 别名，避免同一模块因导入写法不同而绕过边界检查。 */
const boundaries = {
  create(context) {
    const from = relative(resolve("src"), context.filename).split(/[\\/]/);

    /**
     * 校验静态导入、动态导入和转出声明的模块边界。
     * @param node 包含模块路径的语法节点。
     * @returns {void} 无返回值。
     */
    function check(node) {
      const specifier = node.source?.value ?? node.argument?.value;

      if (!specifier || !(/^(?:@\/|\.)/).test(specifier)) {
        return;
      }

      const path = specifier.startsWith("@/")
        ? resolve("src", specifier.slice(2))
        : resolve(dirname(context.filename), specifier);

      const [
        layer,
        name
      ] = relative(resolve("src"), path).split(/[\\/]/);

      if (from[0] === "modules" && from[1] === "pets") {
        if (!specifier.startsWith(".") || layer !== "modules" || name !== "pets") {
          context.report({
            node,
            message: "宠物模块只能用相对路径引用自身源码，宿主能力由应用入口注入。"
          });
        }

        return;
      }

      if (from[0] === "app") {
        return;
      }

      // 多语言目录只允许汇总工具的标准翻译 JSON，业务代码仍遵循模块边界。
      if (from[0] === "i18" && node.type === "ImportDeclaration" &&
        (/^modules\/[^/]+\/i18\/(?:zh-CN|en-US)\/index\.json$/u).test(relative(resolve("src"), path).replaceAll("\\", "/"))) {
        return;
      }

      if (layer === "app" || (layer === "modules" && (from[0] !== "modules" || from[1] !== name))) {
        context.report({
          node,
          message: "模块间操作由 app 组合，公共层不能反向依赖具体工具或应用。"
        });
      }
    }

    return {
      ImportDeclaration: check,
      ImportExpression: check,
      TSImportType: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check
    };
  }
};

// 实现文件只暴露一个成员。目录入口负责转出多个成员，类型声明沿用第三方接口。
const singleExport = {
  create(context) {
    if (context.filename.endsWith(".d.ts")) {
      return {};
    }

    const entry = basename(context.filename) === "index.ts";

    let count = 0;

    function check(node) {
      if (node.parent.type !== "Program" || (entry && node.source)) {
        return;
      }

      // 同一行也可能导出多个变量、解构绑定或类型，按实际成员数统计。
      if (node.declaration?.type === "VariableDeclaration") {
        count += context.sourceCode.getDeclaredVariables(node.declaration).length;
      } else if (node.type === "ExportNamedDeclaration" && !node.declaration) {
        count += node.specifiers.length;
      } else {
        count++;
      }

      if (count > 1 || (node.type === "ExportAllDeclaration" && !node.exported)) {
        context.report({
          node,
          message: "请按职责拆分导出项，每个实现文件只导出一个成员，由目录下的 index.ts 统一转出。"
        });
      }
    }

    return {
      ExportDefaultDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check
    };
  }
};

/**
 * 组合 React 代码规范与项目的模块依赖、导出数量检查规则。
 */
export default [
  ...REACT,
  {
    ignores: [
      "out/**",
      ".agents",
      "release/**",
      "release-archive/**"
    ]
  },
  {

    // 渲染入口和工具注册表负责组装懒加载组件。
    files: [
      "src/app/renderer/index.tsx",
      "src/app/registry/tools.tsx"
    ],
    rules: {
      "react-refresh/only-export-components": "off"
    }
  },
  {
    files: [
      "src/**/*.{ts,tsx,mts}"
    ],
    plugins: {
      deskhub: {
        rules: {
          boundaries,
          singleExport
        }
      }
    },
    rules: {
      "deskhub/boundaries": "error",
      "deskhub/singleExport": "error",

      // 预设要求类型导入与运行时导入分开书写。
      "no-duplicate-imports": [
        "error",
        {
          includeExports: true,
          allowSeparateTypeImports: true
        }
      ]
    }
  }
];
