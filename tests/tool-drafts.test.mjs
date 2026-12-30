import assert from "node:assert/strict";
import test from "node:test";

import {
  defaultSettings
} from "@/settings/schema";
import drafts from "@/shared/utils/toolDrafts";

test("待办的新建与编辑草稿分别保护，清除一份不影响另一份", t => {
  const create = drafts.track("tasks");

  const edit = drafts.track("tasks");

  t.after(create);
  t.after(edit);
  create();
  assert.equal(drafts.affected([
    "tasks"
  ]), "tasks");
  assert.equal(drafts.affected([
    "calendar"
  ]), undefined);
  edit();
  assert.equal(drafts.affected([
    "tasks"
  ]), undefined);
});

test("仅在重载日历、停用日历或导入会停用日历的设置时拦截草稿丢失", t => {
  t.after(drafts.track("calendar"));
  const {
    enabled
  } = defaultSettings(true);

  assert.equal(drafts.disabledBy(enabled), undefined);
  assert.equal(drafts.affected([
    "settings"
  ], [
    "tasks"
  ]), undefined);
  assert.equal(drafts.affected([
    "settings"
  ], [
    "calendar"
  ]), "calendar");
  assert.equal(drafts.affected([
    "calendar"
  ]), "calendar");
  enabled.calendar = false;
  assert.equal(drafts.disabledBy(enabled), "calendar");
});
