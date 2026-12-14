import {
  REACT
} from "@mt-kit/eslint-config";

import {
  dirname,
  relative,
  resolve
} from "node:path";

// Resolve both relative paths and @ aliases before checking module boundaries.
const boundaries = {
  create(context) {
    const from = relative(resolve("src"), context.filename).split(/[\\/]/);

    function check(node) {
      const specifier = node.source?.value;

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

      if (from[0] === "app") {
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
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check
    };
  }
};

export default [
  ...REACT,
  {
    ignores: [
      "out/**",
      "release/**"
    ]
  },
  {

    // The renderer entry and tool registry wire up lazy components.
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
      "src/**/*.{ts,tsx}"
    ],
    plugins: {
      deskhub: {
        rules: {
          boundaries
        }
      }
    },
    rules: {
      "deskhub/boundaries": "error",

      // The preset separates type-only imports from runtime imports.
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
