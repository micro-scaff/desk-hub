/** 验证年度公告和月度参考的校验、缓存及失败回退。 */
import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import HolidayStore from "@/modules/calendar/main/HolidayStore";
import loadHolidayMonth from "@/modules/calendar/main/loadHolidayMonth";
import parseHolidayPlan from "@/modules/calendar/main/parseHolidayPlan";
import parseHolidayReference from "@/modules/calendar/main/parseHolidayReference";
import resolveHoliday from "@/modules/calendar/data/resolveHoliday";
import countWorkdays from "@/modules/calendar/utils/countWorkdays";
import monthGrid from "@/modules/calendar/utils/monthGrid";

async function temp(t) {
  const root = await mkdtemp(join(tmpdir(), "deskhub-holiday-"));

  t.after(() => {
    return rm(root, {
      recursive: true,
      force: true
    });
  });

  return root;
}

// 模拟年度公告，仅用于测试，日期不属于已发布的 2028 年安排。
function plan() {
  const days = [];

  for (const [
    name,
    month,
    from,
    to
  ] of [
      [
        "元旦",
        1,
        1,
        3
      ],
      [
        "春节",
        1,
        25,
        31
      ],
      [
        "清明节",
        4,
        3,
        5
      ],
      [
        "劳动节",
        5,
        1,
        3
      ],
      [
        "端午节",
        5,
        28,
        30
      ],
      [
        "中秋节",
        10,
        3,
        3
      ],
      [
        "国庆节",
        10,
        1,
        2
      ]
    ]) {
    for (let day = from; day <= to; day++) {
      days.push({
        name,
        date: `2028-${ String(month).padStart(2, "0") }-${ String(day).padStart(2, "0")}`,
        isOffDay: true
      });
    }
  }

  return {
    year: 2028,
    papers: [
      "https://www.gov.cn/example-notice.htm"
    ],
    days
  };
}

function reference(marks = {}) {
  return Array.from({
    length: 31
  }, (_value, index) => {
    const key = `2028-01-${ String(index + 1).padStart(2, "0")}`;

    const className = marks[key] ?? "";

    return `<a class="${ className }" onclick="wnrl_riqi_qiehuan('0', '${ key }');return false;" id="wnrl_riqi_id_${ index }">日期</a>`;
  }).join("");
}

test("年度接口须有完整节日及政府公告，拒绝假日期、重复及未发布数据", () => {
  const data = plan();

  assert.ok(parseHolidayPlan(data, 2028));
  assert.equal(parseHolidayPlan({
    ...data,
    days: []
  }, 2028), null);
  assert.equal(parseHolidayPlan({
    ...data,
    papers: [
      "https://example.com"
    ]
  }, 2028), null);
  assert.equal(parseHolidayPlan({
    ...data,
    days: data.days.slice(0, 8)
  }, 2028), null);
  assert.equal(parseHolidayPlan({
    ...data,
    days: [
      ...data.days,
      data.days[0]
    ]
  }, 2028), null);
  assert.equal(parseHolidayPlan(data, 2029), null);
});

test("网页月度接口必须完整，不将普通周末误认为法定放假", () => {
  const html = reference({
    "2028-01-01": "wnrl_riqi_mo",
    "2028-01-03": "wnrl_riqi_xiu",
    "2028-01-08": "wnrl_riqi_ban"
  });

  assert.deepEqual(parseHolidayReference(html, 2028, 1), {
    "2028-01-03": "休",
    "2028-01-08": "班"
  });
  assert.equal(parseHolidayReference(html, 2028, 2), null);
  assert.equal(parseHolidayReference(html.slice(0, -100), 2028, 1), null);
  assert.deepEqual(parseHolidayReference(reference(), 2028, 1), {});
});

test("月度参考不得把同名自定义属性当成日期、标记或日期节点编号", () => {
  const html = reference();

  const decorated = html.replace("class=\"\"", "data-class=\"wnrl_riqi_xiu\" class=\"\"");

  assert.deepEqual(parseHolidayReference(decorated, 2028, 1), {});
  assert.equal(parseHolidayReference(html.replace("onclick=", "data-onclick="), 2028, 1), null);
  assert.equal(parseHolidayReference(html.replace(" id=", " data-id="), 2028, 1), null);
});

test("年度公告处理跨年且优先，网页参考仅作估算，本地已知年度保持确定", () => {
  const annual = parseHolidayPlan(plan(), 2028);

  const next = {
    year: 2029,
    papers: [],
    days: {
      "2028-12-31": "班"
    }
  };

  assert.equal(resolveHoliday("2028-01-03", {
    plans: [
      annual
    ]
  }).status, "休");
  assert.equal(resolveHoliday("2028-02-04", {
    plans: [
      annual
    ]
  }).status, "");
  assert.equal(resolveHoliday("2028-12-31", {
    plans: [
      annual,
      next
    ]
  }).status, "班");
  assert.equal(countWorkdays(monthGrid(2028, 1, {
    plans: [
      annual
    ]
  })).estimated, false);
  assert.equal(resolveHoliday("2026-10-10", {
    plans: [],
    reference: {
      "2026-10-10": "休"
    }
  }).status, "班");
  const provisional = {
    plans: [],
    reference: {
      "2028-01-03": "休"
    }
  };

  assert.equal(resolveHoliday("2028-01-03", provisional).holidayEstimated, true);
  assert.equal(countWorkdays(monthGrid(2028, 1, provisional)).estimated, true);
});

test("年度请求合并、缓存持久化，离线读取和网络异常均保留数据并写资源日志", async t => {
  const root = await temp(t);

  const directory = join(root, "resources", "calendar");

  const pending = join(directory, "2028.json.tmp");

  await mkdir(directory, {
    recursive: true
  });
  await writeFile(pending, "保留原缓存");

  let calls = 0;

  const store = HolidayStore(root, async () => {
    calls++;

    return JSON.stringify(plan());
  });

  const [
    first,
    second
  ] = await Promise.all([
    store.refresh(2028),
    store.refresh(2028)
  ]);

  assert.deepEqual(first, second);
  assert.equal(calls, 1);
  assert.equal(await readFile(pending, "utf8"), "保留原缓存");
  const stored = await store.read(2028);

  assert.equal(stored.days["2028-01-01"], "休");
  const offline = HolidayStore(root, async () => {
    throw new Error("offline");
  });

  assert.deepEqual(await offline.read(2028), first);
  assert.equal(await offline.refresh(2029), null);
  const log = await readFile(join(root, "resources", "logs", "calendar.log"), "utf8");

  assert.match(log, /2029.*offline/);
});

test("两个网络来源均异常时静默使用本地库，未发布年份保持估算", async t => {
  const root = await temp(t);

  const current = new Date().getFullYear() + 2;

  const calls = [];

  const load = loadHolidayMonth(root, async url => {
    calls.push(url);

    throw new Error("network unavailable");
  });

  assert.deepEqual(await load(current, 1, false), {
    plans: []
  });
  assert.equal(calls.length, 0);
  const result = await load(current, 1, true);

  assert.equal(resolveHoliday("2027-02-06", result).status, "休");
  assert.equal(countWorkdays(monthGrid(current, 1, result)).estimated, true);
  assert.match(await readFile(join(root, "resources", "logs", "calendar.log"), "utf8"), /万年历请求失败/);
});

test("主接口异常 JSON 使用镜像，短暂断网后五分钟可自动重试", async t => {
  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now: Date.parse("2026-12-22T01:00:00Z")
  });

  const root = await temp(t);

  const calls = [];

  let connected = false;

  const store = HolidayStore(root, async url => {
    calls.push(url);

    if (!connected) {
      throw new Error("offline");
    }

    return url.includes("raw.githubusercontent.com") ? "<html>错误页面</html>" : JSON.stringify(plan());
  });

  assert.equal(await store.refresh(2028), null);
  assert.equal(calls.length, 2);
  connected = true;
  assert.equal(await store.refresh(2028), null);
  assert.equal(calls.length, 2);
  t.mock.timers.tick(5 * 60 * 1000);
  const result = await store.refresh(2028);

  assert.equal(result.year, 2028);
  assert.equal(calls.length, 4);
  assert.match(calls[3], /cdn.jsdelivr.net/);
});

test("跨年停用应用后，本地缺失的历史年度及跨年公告仍联网补齐", async t => {
  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now: Date.parse("2030-03-01T01:00:00Z")
  });

  const root = await temp(t);

  const calls = [];

  const load = loadHolidayMonth(root, async url => {
    calls.push(url);

    return url.includes("2028.json") ? JSON.stringify(plan()) : null;
  });

  const december = await load(2027, 12, true);

  assert.equal(december.plans[0].year, 2028);
  const next = await load(2028, 1, true);

  assert.equal(next.plans[0].year, 2028);
  assert.equal(calls.filter(url => {
    return url.includes("2028.json");
  }).length, 1);
});

test("万年历同时标记放假和补班时拒绝该月参考数据", () => {
  const html = reference({
    "2028-01-01": "wnrl_riqi_ban wnrl_riqi_xiu"
  });

  assert.equal(parseHolidayReference(html, 2028, 1), null);
});

test("节日名称齐全但实际节日日期缺失时拒绝年度接口数据", () => {
  const data = plan();

  const days = data.days.map(item => {
    return item.date === "2028-01-01" ? {
      ...item,
      date: "2028-01-04"
    } : item;
  });

  assert.equal(parseHolidayPlan({
    ...data,
    days
  }, 2028), null);
});

test("参考接口从断网恢复后立即核验差异，正式数据继续优先", async t => {
  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now: Date.parse("2026-12-22T01:00:00Z")
  });
  const root = await temp(t);

  let connected = false;

  const load = loadHolidayMonth(root, async url => {
    if (url.includes("wannianrili")) {
      if (!connected) {
        throw new Error("offline");
      }

      return reference({
        "2028-01-01": "wnrl_riqi_ban"
      });
    }

    return url.includes("2028.json") ? JSON.stringify(plan()) : null;
  });

  const first = await load(2028, 1, true);

  assert.equal(resolveHoliday("2028-01-01", first).status, "休");
  connected = true;
  t.mock.timers.tick(5 * 60 * 1000);
  const restored = await load(2028, 1, true);

  assert.equal(resolveHoliday("2028-01-01", restored).status, "休");
  const log = await readFile(join(root, "resources", "logs", "calendar.log"), "utf8");

  assert.match(log, /2028-01-01 万年历参考与正式数据不同/);
});
