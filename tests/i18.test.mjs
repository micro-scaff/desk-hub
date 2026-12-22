import ts from "typescript";

import assert from "node:assert/strict";
import test from "node:test";
import {
  readdirSync,
  readFileSync
} from "node:fs";
import {
  join
} from "node:path";

import initialize from "@/i18/initialize";
import resolveLanguage from "@/i18/resolveLanguage";
import t from "@/i18";
import resources from "@/i18/resources";
import taskFilterLabel from "@/modules/tasks/utils/taskFilterLabel";
import cleanText from "@/modules/text-clean/services/cleanText";

const parameters = text => {
  return [
    ...text.matchAll(/\{\{(\w+)\}\}/g)
  ].map(match => {
    return match[1];
  }).toSorted((a, b) => {
    return a.localeCompare(b);
  });
};

test("中文地区统一使用简体中文，其他系统语言统一使用英文", () => {
  for (const language of [
    "zh",
    "zh-CN",
    "zh-Hant-TW",
    "zh_HK"
  ]) {
    assert.equal(resolveLanguage(language), "zh-CN");
  }

  for (const language of [
    "en-US",
    "ja-JP",
    "fr",
    "",
    "zho"
  ]) {
    assert.equal(resolveLanguage(language), "en-US");
  }
});

test("所有模块的中英文翻译键、非空内容与插值参数一致", () => {
  assert.deepEqual(Object.keys(resources.zh).toSorted((a, b) => {
    return a.localeCompare(b);
  }), Object.keys(resources.en).toSorted((a, b) => {
    return a.localeCompare(b);
  }));

  for (const [
    namespace,
    messages
  ] of Object.entries(resources.zh)) {
    const english = resources.en[namespace];

    assert.deepEqual(Object.keys(messages).toSorted((a, b) => {
      return a.localeCompare(b);
    }), Object.keys(english).toSorted((a, b) => {
      return a.localeCompare(b);
    }), namespace);

    for (const [
      key,
      value
    ] of Object.entries(messages)) {
      assert.ok(value.trim(), `${namespace}:${key}`);
      assert.ok(english[key]?.trim(), `${namespace}:${key}`);
      assert.deepEqual(parameters(value), parameters(english[key]), `${namespace}:${key}`);
    }
  }
});

test("切换语言后公共与模块翻译生效，用户插值保留原文", async () => {
  try {
    await initialize("ja-JP");
    assert.equal(t("common:save"), "Save");
    assert.equal(t("tools:calendar"), "Calendar");
    assert.equal(t("calendar:yearSelector"), "Year");
    assert.equal(taskFilterLabel("全部"), "All");
    assert.equal(taskFilterLabel("待完成"), "Pending");
    assert.equal(taskFilterLabel("已完成"), "Completed");
    const cleaned = cleanText("  Hello  ", new Set([
      "trim"
    ]));

    assert.equal(cleaned.output, "Hello");
    assert.equal(cleaned.summary, "Cleaned · 5 characters");
    assert.equal(t("common:toolsFound", {
      value1: 2
    }), "2 tools found");
    await initialize("zh-Hant-TW");
    assert.equal(t("common:save"), "保存");
    assert.equal(t("calendar:yearSelector"), "年份");
  } finally {
    await initialize("zh-CN");
  }
});

test("所有静态翻译调用都具有已注册的中英文资源", () => {
  function visitDirectory(directory) {
    const entries = readdirSync(directory, {
      withFileTypes: true
    });

    for (const entry of entries) {
      const path = join(directory, entry.name);

      if (entry.isDirectory()) {
        visitDirectory(path);

        continue;
      }

      if (!(/\.tsx?$/u).test(entry.name)) {
        continue;
      }

      const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);

      function checkKey(node) {
        if (ts.isStringLiteral(node) && node.text.includes(":")) {
          const [
            namespace,
            key
          ] = node.text.split(":");

          assert.ok(resources.zh[namespace]?.[key], `${path}: ${node.text}`);
          assert.ok(resources.en[namespace]?.[key], `${path}: ${node.text}`);
        }

        ts.forEachChild(node, checkKey);
      }

      function visit(node) {
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "t" && node.arguments[0]) {
          checkKey(node.arguments[0]);
        }

        ts.forEachChild(node, visit);
      }

      visit(source);
    }
  }

  visitDirectory("src");
});
