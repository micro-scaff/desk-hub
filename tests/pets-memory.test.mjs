/**
 * 验证桌面互动仅持久化摘要，并覆盖同版档案合并和集合边界。
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  createPet,
  mergeHome,
  parseHome
} from "@/modules/pets/domain";
import {
  favorite,
  gifts,
  personality
} from "@/modules/pets/interaction/memory";
import recordMemory from "@/modules/pets/interaction/memory/recordMemory";
import giftArt from "@/modules/pets/interaction/memory/giftArt";
import kinds from "@/modules/pets/species/kinds";

import zh from "../src/modules/pets/i18/zh-CN/index.json" with { type: "json" };
import en from "../src/modules/pets/i18/en-US/index.json" with { type: "json" };

/**
 * 准备两个已领养、在桌面开启互动的宠物。
 * @returns 互不共享引用的测试档案。
 */
function setup() {
  const home = parseHome(null, 123);

  for (const pet of [
    home.cat,
    home.dog
  ]) {
    pet.roaming = true;
    pet.interaction = true;
  }

  return home;
}

test("每种宠物都有两种独立的礼物图案和双语名称，性格随领养记录稳定", () => {
  const ids = new Set();

  const traits = new Set();

  for (const kind of kinds) {
    const pet = createPet(kind, 123);

    const trait = personality(kind, pet);

    assert.equal(personality(kind, {
      ...pet,
      name: "改过名字"
    }), trait);
    const pair = gifts[kind];

    assert.equal(pair.length, 2);
    traits.add(trait);

    for (const gift of pair) {
      assert.ok(giftArt[gift].body);
      assert.ok(zh[`gift_${gift}`]);
      assert.ok(en[`gift_${gift}`]);
      ids.add(gift);
    }
  }

  assert.equal(ids.size, kinds.length * 2);
  assert.equal(traits.size, 7);
});

test("摸摸、好友、礼物和游戏只影响统计，窝点重复后才稳定，主动互动不增加养成次数", () => {
  const home = setup();

  const original = structuredClone(home);

  recordMemory(home, "cat", {
    type: "touch",
    xp: 100,
    path: [
      1,
      2
    ]
  }, 200);
  recordMemory(home, "cat", {
    type: "friend",
    friend: "dog"
  }, 200);
  recordMemory(home, "cat", {
    type: "gift",
    gift: "yarn"
  }, 200);
  recordMemory(home, "cat", {
    type: "nest",
    x: 0.2,
    y: 0.8
  }, 200);
  recordMemory(home, "cat", {
    type: "nest",
    x: 0.22,
    y: 0.82
  }, 200);
  recordMemory(home, "cat", {
    type: "visit",
    last: 500
  }, 200);

  for (const game of [
    "guess",
    "tug",
    "tug"
  ]) {
    recordMemory(home, "cat", {
      type: "game",
      game
    }, 200);
  }

  assert.equal(favorite(home.cat.memory.games), "tug");
  assert.equal(favorite(home.dog.memory.friends), "cat");
  assert.equal(favorite(home.dog.memory.games), undefined);
  assert.deepEqual(home.cat.memory, {
    touches: 1,
    friends: {
      dog: 1
    },
    gifts: {
      yarn: 1
    },
    games: {
      guess: 1,
      tug: 2
    },
    nest: {
      x: 0.22,
      y: 0.82,
      count: 2
    },
    last: 200
  });
  assert.deepEqual(home.dog.memory, {
    friends: {
      cat: 1
    }
  });
  assert.deepEqual(parseHome(home, 200), home);
  assert.deepEqual(home.usage, original.usage);
  assert.equal(home.cat.xp, original.cat.xp);
  recordMemory(home, "cat", {
    type: "nest",
    x: 0.95,
    y: 0.3
  }, 250);
  assert.equal(home.cat.memory.nest.x, 0.22);
});

test("拒绝越权、不存在的伙伴、跨物种礼物和不合法的存档", () => {
  const home = setup();

  home.dog.interaction = false;
  const original = structuredClone(home);

  for (const event of [
    {
      type: "friend",
      friend: "dog"
    },
    {
      type: "friend",
      friend: "cat"
    },
    {
      type: "friend",
      friend: "toString"
    },
    {
      type: "game",
      game: "other"
    },
    {
      type: "nest",
      x: NaN,
      y: 0
    },
    {
      type: "nest",
      x: 1,
      y: 1.01
    },
    {
      type: "gift",
      gift: "twig"
    },
    {
      type: "feed"
    },
    null
  ]) {
    assert.throws(() => {
      return recordMemory(home, "cat", event, 200);
    });
  }

  assert.throws(() => {
    return recordMemory(home, "dog", {
      type: "visit"
    }, 200);
  });
  assert.deepEqual(home, original);
  assert.throws(() => {
    return parseHome({
      ...home,
      frequency: "other"
    }, 200);
  });

  for (const memory of [
    null,
    {
      games: {
        tug: -1
      }
    },
    {
      nest: {
        x: 1,
        y: 1,
        count: "2"
      }
    },
    {
      gifts: {
        unknown: 1
      }
    },
    {
      last: Infinity
    },
    {
      friends: {
        cat: 1
      }
    },
    {
      cursor: []
    }
  ]) {
    home.cat.memory = memory;
    assert.throws(() => {
      return parseHome(home, 200);
    });
  }
});

test("合并同版空档案时保留礼物和互动频率，新备份只取最大次数，重复导入不累加", () => {
  const local = setup();

  local.frequency = "quiet";
  local.cat.memory = {
    gifts: {
      yarn: 4,
      fish: 3
    },
    touches: 9,
    last: 250,
    nest: {
      x: 1,
      y: 1,
      count: 3
    }
  };
  assert.deepEqual(mergeHome(local, setup(), 250), local);
  const incoming = setup();

  incoming.frequency = "active";
  incoming.cat.memory = {
    gifts: {
      yarn: 2,
      fish: 7
    },
    touches: 11,
    last: 200,
    nest: {
      x: 0,
      y: 1,
      count: 2
    }
  };
  const merged = mergeHome(local, incoming, 250);

  assert.equal(merged.frequency, "active");
  assert.deepEqual(merged.cat.memory, {
    gifts: {
      yarn: 4,
      fish: 7
    },
    touches: 11,
    last: 250,
    nest: local.cat.memory.nest
  });
  assert.deepEqual(mergeHome(merged, incoming, 250), merged);
});
