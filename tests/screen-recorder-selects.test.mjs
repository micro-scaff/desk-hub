import ts from "typescript";

import assert from "node:assert/strict";
import {
  readdirSync,
  readFileSync
} from "node:fs";
import {
  join
} from "node:path";
import test from "node:test";

test("录屏和编辑器使用有名称的全局下拉框，不混入原生选择器", () => {
  const root = "src/modules/screen-recorder";

  const components = readdirSync(root, {
    recursive: true
  }).filter(file => {
    return file.endsWith(".tsx");
  });

  const controls = new Set();

  for (const file of components) {
    const path = join(root, file);

    const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);

    const shared = source.statements.some(statement => {
      if (!ts.isImportDeclaration(statement) || statement.moduleSpecifier.text !== "@/shared/components") {
        return false;
      }

      const names = statement.importClause?.namedBindings;

      return names && ts.isNamedImports(names) && names.elements.some(element => {
        return element.name.text === "Select";
      });
    });

    function visit(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const name = node.tagName.getText(source);

        assert.ok(name !== "select" && name !== "datalist", `${path} 需使用全局 Select`);

        if (name === "Select") {
          controls.add(path);
          assert.ok(shared, `${path} 需从公共组件库导入 Select`);
          const named = node.attributes.properties.some(prop => {
            return ts.isJsxAttribute(prop) && prop.name.getText(source) === "label";
          });

          assert.ok(named, `${path} 的下拉框缺少无障碍名称`);
        }
      }

      ts.forEachChild(node, visit);
    }

    visit(source);
  }

  assert.ok(controls.size > 0);
});
