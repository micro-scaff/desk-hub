/** 核对宠物独立文案、宿主语言同步和未初始化时的默认行为。 */
import assert from "node:assert/strict";
import test from "node:test";

import t from "@/modules/pets/i18";
import language from "@/modules/pets/i18/language";

test("宠物文案可独立切换语言，保留名字原文和未提供的参数", () => {
  assert.equal(t("pets:desktopPets"), "桌面宠物");
  assert.equal(t("pets:desktopSize", {
    name: "奶糖 & <伙伴> $&"
  }), "奶糖 & <伙伴> $&的桌面大小");
  assert.equal(t("pets:dailyCount", {
    value1: 0
  }), "今日使用 0 / {{target}} 次");
  assert.equal(t("common:save"), "common:save");
  assert.equal(t("pets:unknown"), "pets:unknown");
  assert.equal(t("pets:constructor"), "pets:constructor");

  try {
    language.set("en-US");
    assert.equal(t("pets:desktopPets"), "Desktop Pets");
    language.set("zh_HK");
    assert.equal(t("pets:openGarden"), "打开庭院");
    language.set("fr-FR");
    assert.equal(t("pets:openGarden"), "Garden");
  } finally {
    language.set("zh-CN");
  }
});

test("应用启动和后续语言切换均会同步宠物与托盘文案", async () => {
  await import("@/app/petLanguage");
  const {
    default: initialize
  } = await import("@/i18/initialize");

  const {
    default: host
  } = await import("@/i18");

  try {
    await initialize("en-US");
    assert.equal(t("pets:openGarden"), "Garden");
    assert.equal(t("pets:openGarden"), host("pets:openGarden"));
    await initialize("zh-Hant-TW");
    assert.equal(t("pets:openGarden"), "打开庭院");
    assert.equal(t("pets:openGarden"), host("pets:openGarden"));
  } finally {
    await initialize("zh-CN");
  }
});
