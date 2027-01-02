/**
 * 验证各宠物独立存档、成长门槛、离线消耗与互动边界。
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  adoptedPets,
  careLimits,
  carePet,
  createPet,
  getGrowth,
  mergeHome,
  parseHome,
  settleHome,
  settlePet,
  validName
} from "@/modules/pets/domain";

import petAvatar from "./helpers/petAvatar.mjs";

const now = Date.UTC(2026, 11, 15);

const quarter = 15 * 60 * 1000;

test("初次照顾猫咪后，狗狗仍保留独立的名称、经验与桌面偏好", () => {
  const home = parseHome(null, now);

  assert.equal(home.version, 2);
  assert.equal(home.cat.name, "奶糖");
  assert.equal(getGrowth(home.cat, home.usage).stage, 0);
  assert.equal(getGrowth(home.dog, home.usage).stage, 0);
  assert.equal(home.dog.name, "布丁");
  assert.equal(home.cat.roaming, false);

  const fed = carePet(Object.freeze(home.cat), "feed", now);

  const named = carePet(fed, "rename", now, "  小橘  ");

  const saved = parseHome({
    ...home,
    cat: carePet(named, "toggle", now),
    dog: home.dog
  }, now);

  assert.equal(saved.cat.name, "小橘");
  assert.equal(saved.cat.xp, 8);
  assert.equal(saved.cat.roaming, true);
  assert.equal(carePet(saved.cat, "toggle", now).roaming, false);
  assert.deepEqual(saved.dog, parseHome(null, now).dog);
  assert.equal(home.cat.xp, 0);
});

test("领养前不扣状态，合并同版备份保留新宠物，重复导入按各自成长值取高", () => {
  const old = parseHome(null, now);

  const created = now + 8 * quarter;

  const home = {
    ...old,
    rabbit: createPet("rabbit", created),
    turtle: createPet("turtle", now)
  };

  const next = settleHome(home, created + quarter);

  assert.equal(next.rabbit.fullness, home.rabbit.fullness - 1);
  assert.equal(next.turtle.fullness, home.turtle.fullness - 9);
  assert.deepEqual(adoptedPets(next).map(([
    kind
  ]) => {
    return kind;
  }), [
    "cat",
    "dog",
    "rabbit",
    "turtle"
  ]);
  assert.deepEqual(mergeHome(home, old, now), home);
  const imported = {
    ...old,
    rabbit: createPet("rabbit", now),
    parrot: createPet("parrot", now)
  };

  imported.rabbit.name = "雪球";
  home.rabbit.xp = 42;
  const merged = mergeHome(home, imported, created);

  assert.equal(merged.rabbit.xp, 42);
  assert.equal(merged.rabbit.name, "雪球");
  assert.deepEqual(merged.parrot, imported.parrot);
  assert.deepEqual(merged.turtle, home.turtle);
  assert.deepEqual(mergeHome(merged, imported, created), merged);

  for (const hamster of [
    null,
    {},
    {
      ...home.rabbit,
      xp: -1
    }
  ]) {
    assert.throws(() => {
      return parseHome({
        ...old,
        hamster
      }, now);
    }, /格式有误/u);
  }
});

test("连续读取和改名不会丢失不足一刻钟的时间，时钟回拨不重复扣减", () => {
  const home = parseHome(null, now);

  const first = parseHome(home, now + quarter * 1.5).cat;

  const named = carePet(first, "rename", now + quarter * 1.75, "雪球");

  const next = settlePet(named, now + quarter * 2);

  assert.equal(first.updatedAt, now + quarter);
  assert.equal(next.fullness, home.cat.fullness - 2);
  assert.equal(next.energy, home.cat.energy - 2);
  assert.equal(next.mood, home.cat.mood - 2);
  assert.deepEqual(settlePet(next, now), next);

  const absent = settlePet(next, now + quarter * 500);

  assert.equal(absent.energy + absent.fullness + absent.mood, 0);
  assert.equal(absent.name, "雪球");
  assert.equal(absent.createdAt, now);
});

test("临界状态可以玩耍，离线消耗后重新计算可用动作，休息和喂食可以恢复", () => {
  const puppy = {
    ...parseHome(null, now).dog,
    fullness: 12,
    energy: 18
  };

  assert.equal(careLimits(puppy, "play"), "");
  assert.throws(() => {
    return carePet(puppy, "play", now + quarter);
  }, /饿/);

  const tired = carePet(puppy, "play", now);

  assert.equal(tired.mood, 100);
  assert.equal(tired.fullness + tired.energy, 0);
  assert.equal(tired.xp, 12);

  const fed = carePet(tired, "feed", now);

  assert.equal(fed.fullness, 28);
  assert.equal(fed.mood, 100);
  assert.throws(() => {
    return carePet(fed, "play", now);
  }, /休息/);

  const rested = carePet(fed, "rest", now);

  assert.equal(rested.energy, 35);
  assert.equal(rested.xp, 26);
  assert.equal(careLimits(rested, "play"), "");
});

test("已满的状态无法重复刷经验，成长进度准确跨越阶段并在成年时封顶", () => {
  const pet = {
    ...parseHome(null, now).dog,
    xp: 32
  };

  const full = carePet(pet, "feed", now);

  const rested = carePet(full, "rest", now);

  assert.equal(full.fullness, 100);
  assert.equal(rested.energy, 100);
  assert.throws(() => {
    return carePet(full, "feed", now);
  }, /吃饱/);
  assert.throws(() => {
    return carePet(rested, "rest", now);
  }, /精力/);
  assert.equal(getGrowth({
    ...pet,
    xp: 39
  }, {
    days: []
  }).stage, 0);
  assert.deepEqual(getGrowth(full, {
    days: []
  }), {
    stage: 1,
    label: "成长期",
    current: 0,
    target: 120
  });

  const adult = carePet({
    ...rested,
    xp: 159
  }, "play", now);

  assert.equal(adult.xp, 160);
  assert.equal(getGrowth(adult, {
    days: []
  }).stage, 1);
  const days = Array.from({
    length: 90
  }, (_value, index) => {
    return new Date(now - index * 86_400_000).toISOString().slice(0, 10);
  });

  assert.deepEqual(getGrowth(adult, {
    days
  }), {
    stage: 2,
    label: "成年期",
    current: 120,
    target: 120
  });
});

test("改名框与主进程按相同的字符数接收中文和表情", () => {
  const name = `${"小橘".repeat(4)}🐱🐾`;

  const pet = parseHome(null, now).cat;

  assert.ok(validName(name));
  assert.equal(carePet(pet, "rename", now, name).name, name);
  assert.equal(validName(`${name}🐾`), false);
  assert.equal(validName("小\n橘"), false);
});

test("拒绝未知操作、非法名称与部分损坏的宠物档案", () => {
  const home = parseHome(null, now);

  assert.throws(() => {
    return carePet(home.cat, "remove", now);
  }, /未知/);
  assert.throws(() => {
    return carePet(home.cat, "rename", now, "  ");
  }, /名字/);
  assert.throws(() => {
    return carePet(home.cat, "rename", now, "猫".repeat(11));
  }, /名字/);
  assert.throws(() => {
    return parseHome({
      cat: home.cat
    }, now);
  }, /存档/);

  for (const patch of [
    {
      xp: -1
    },
    {
      mood: 101
    },
    {
      fullness: NaN
    },
    {
      energy: "60"
    },
    {
      updatedAt: now - 1
    },
    {
      roaming: 1
    },
    {
      legacyAdult: true
    }
  ]) {
    assert.throws(() => {
      return parseHome({
        ...home,
        dog: {
          ...home.dog,
          ...patch
        }
      }, now);
    }, /存档/);
  }
});

test("新档初始漫游模式可留空，切换模式独立保存并保留形象和成长", () => {
  const home = parseHome(null, now);

  home.cat.avatar = petAvatar("cat", {
    seed: 72
  });
  home.cat.xp = 88;
  const cat = carePet(home.cat, "active", now);

  const saved = parseHome({
    ...home,
    cat
  }, now);

  assert.deepEqual(saved.cat, {
    ...home.cat,
    roamingMode: "active"
  });
  assert.deepEqual(saved.dog, home.dog);
  assert.equal(carePet(cat, "quiet", now).roamingMode, "quiet");
});
