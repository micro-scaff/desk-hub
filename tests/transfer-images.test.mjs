/**
 * 通过真实 Excel 媒体和磁盘资源验证跨机图片恢复。
 */
import sharp from "sharp";
import {
  unzipSync,
  zipSync
} from "fflate";

import assert from "node:assert/strict";
import fs from "node:fs";
import {
  syncBuiltinESMExports
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import collectImages from "@/app/main/transfer/images/collectImages";
import imageReferences from "@/app/main/transfer/images/imageReferences";
import markdownPaths from "@/app/main/transfer/images/markdownPaths";
import prepareImport from "@/app/main/transfer/prepareImport";
import replaceFiles from "@/app/main/transfer/replaceFiles";
import verifyImages from "@/app/main/transfer/images/verifyImages";
import verifySelection from "@/app/main/transfer/verifySelection";
import {
  parseHome
} from "@/modules/pets/domain";
import {
  defaultSettings
} from "@/settings/schema";

import editWorkbook from "./helpers/editWorkbook.mjs";
import petAvatar from "./helpers/petAvatar.mjs";

const path = "images/20261228123456.png";

const secondPath = "images/20261228123457.png";

const red = new Uint8Array(await sharp({
  create: {
    width: 4,
    height: 2,
    channels: 4,
    background: "#ff0000"
  }
}).png().toBuffer());

const blue = new Uint8Array(await sharp({
  create: {
    width: 2,
    height: 4,
    channels: 4,
    background: "#0000ff"
  }
}).png().toBuffer());

function snapshot() {
  return {
    settings: defaultSettings(true),
    tasks: [],
    calendar: [],
    notes: [],
    pets: null
  };
}

function withImages() {
  return {
    ...snapshot(),
    tasks: [
      {
        id: "t",
        title: "待办",
        due: "",
        done: false,
        description: `![待办](${path})`
      }
    ],
    calendar: [
      {
        id: "c",
        title: "日程",
        date: "2026-12-28",
        time: "",
        subtitle: `![图][原图]\n\n[原图]: ${path}`
      }
    ],
    notes: [
      {
        id: "n",
        text: `![便签](${path})`,
        pinned: false,
        tone: 0,
        modified: 0
      }
    ]
  };
}

function setup(t) {
  const root = fs.mkdtempSync(join(tmpdir(), "desk-hub-markdown-transfer-"));

  t.after(() => {
    fs.rmSync(root, {
      recursive: true,
      force: true
    });
  });

  return root;
}

function write(root, relative, bytes) {
  const target = join(root, relative);

  fs.mkdirSync(join(target, ".."), {
    recursive: true
  });
  fs.writeFileSync(target, bytes);
}

test("只收集真实本地图片节点，支持引用式图片，排除代码、普通链接和远程资源", () => {
  assert.deepEqual(markdownPaths(`![a](${path})\n![b][ref]\n\n[ref]: ${secondPath}\n\n\`![code](images/20260101010101.png)\`\n[普通](images/20260102010101.png)\n![远程](https://example.com/a.png)`), [
    path,
    secondPath
  ]);
  assert.deepEqual(imageReferences(withImages()).get(path), [
    "tasks",
    "calendar",
    "notes"
  ]);
});

test("导出只携带正文实际引用的图片，共享图片只读取和打包一次", async t => {
  const root = setup(t);

  write(root, path, red);
  write(root, "images/20260101000000.png", blue);
  const images = await collectImages(withImages(), root);

  assert.equal(images.length, 1);
  assert.deepEqual(images[0].data, red);
  assert.deepEqual(images[0].keys, [
    "tasks",
    "calendar",
    "notes"
  ]);
  const encoded = await encodeExcel(withImages(), images);

  const zip = unzipSync(encoded);

  assert.equal(Object.keys(zip).filter(name => {
    return name.startsWith("xl/media/") && name.endsWith(".png");
  }).length, 1);
  const decoded = await decodeExcel(encoded);

  assert.deepEqual(decoded.images, images);
  delete decoded.images;
  assert.deepEqual(decoded, withImages());
  await editWorkbook(encoded, book => {
    assert.equal(book.worksheets.length, 5);
    assert.equal(book.getWorksheet("待办").getCell("H2").value, "图片资源");
    assert.equal(book.getWorksheet("待办").getCell("H3").value, path);
    assert.equal(book.getWorksheet("待办").getImages().length, 1);
  });
});

test("跨机导入为选中类别恢复原图，未选中类别的图片不写入", async t => {
  const root = setup(t);

  const other = "images/20261228123457.png";

  const data = withImages();

  data.notes[0].text = `![便签](${other})`;
  const images = [
    {
      path,
      data: red,
      keys: [
        "tasks",
        "calendar"
      ]
    },
    {
      path: other,
      data: blue,
      keys: [
        "notes"
      ]
    }
  ];

  const file = await decodeExcel(await encodeExcel(data, images));

  const plan = await prepareImport(snapshot(), file, "带图.xlsx", true, root);

  assert.equal(fs.existsSync(join(root, path)), false);
  verifySelection(plan, [
    "tasks"
  ], snapshot(), () => {
    return false;
  });
  await verifyImages(plan.images, [
    "tasks"
  ], root);
  const files = plan.images.filter(image => {
    return image.keys.includes("tasks") && image.previous === null;
  });

  replaceFiles(files.map(image => {
    return {
      path: join(root, image.path),
      content: image.data
    };
  }));
  assert.deepEqual(fs.readFileSync(join(root, path)), Buffer.from(red));
  assert.equal(fs.existsSync(join(root, other)), false);
  assert.equal(plan.next.tasks[0].description, data.tasks[0].description);
  const repeat = await prepareImport(plan.next, file, "带图.xlsx", true, root);

  assert.ok(repeat.preview.items.filter(item => {
    return item.key !== "notes";
  }).every(item => {
    return !item.images && item.added + item.updated === 0;
  }));
});

test("同名异图不覆盖本机图片，所有正文同步引用新路径，重复导入复用已恢复图片", async t => {
  const root = setup(t);

  write(root, path, blue);
  const file = await decodeExcel(await encodeExcel(withImages(), [
    {
      path,
      data: red,
      keys: [
        "tasks",
        "calendar",
        "notes"
      ]
    }
  ]));

  const plan = await prepareImport(snapshot(), file, "冲突.xlsx", true, root);

  const target = plan.images[0].path;

  assert.notEqual(target, path);
  assert.ok((/^images\/\d{14}\.png$/u).test(target));
  assert.deepEqual(fs.readFileSync(join(root, path)), Buffer.from(blue));
  assert.ok(plan.next.tasks[0].description.includes(target));
  assert.ok(plan.next.calendar[0].subtitle.includes(target));
  assert.ok(plan.next.notes[0].text.includes(target));
  replaceFiles([
    {
      path: join(root, target),
      content: red
    }
  ]);
  const repeat = await prepareImport(plan.next, file, "冲突.xlsx", true, root);

  assert.equal(repeat.images[0].path, target);
  assert.ok(repeat.preview.items.every(item => {
    return !item.images && item.added + item.updated === 0;
  }));
});

test("导入冲突重命名只改 Markdown 图片目标，保留同名正文、普通链接、远程图和代码", async t => {
  const root = setup(t);

  const data = withImages();

  const original = `${path} [链接](${path})\r\n![远程](https://example.org/${path})\r\n\`![代码](${path})\`\r\n`;

  const escaped = path.replace("/", "\\/").replace(".", "\\.");

  data.tasks[0].description = `![转义](${escaped}) [链接](${escaped})`;
  data.notes[0].text = `${original}![${path}](<${path}> "图片")`;
  data.calendar[0].subtitle = `![图][${path}]\n\n[${path}]: ${path}`;
  data.images = [
    {
      path,
      data: red,
      keys: [
        "tasks",
        "calendar",
        "notes"
      ]
    }
  ];
  write(root, path, blue);
  const plan = await prepareImport(snapshot(), data, "同名.xlsx", true, root);

  const next = plan.images[0].path;

  assert.notEqual(next, path);
  const renamed = next.replace("/", "\\/").replace(".", "\\.");

  assert.equal(plan.next.tasks[0].description, `![转义](${renamed}) [链接](${escaped})`);
  assert.equal(plan.next.notes[0].text, `${original}![${path}](<${next}> "图片")`);
  assert.equal(plan.next.calendar[0].subtitle, `![图][${path}]\n\n[${path}]: ${next}`);
});

test("正文相同但本机缺图时仍可勾选补图，涉及已打开的便签时阻止提交", async t => {
  const root = setup(t);

  const data = withImages();

  const file = await decodeExcel(await encodeExcel(data, [
    {
      path,
      data: red,
      keys: [
        "tasks",
        "calendar",
        "notes"
      ]
    }
  ]));

  const plan = await prepareImport(data, file, "补图.xlsx", true, root);

  for (const key of [
    "tasks",
    "calendar",
    "notes"
  ]) {
    const item = plan.preview.items.find(entry => {
      return entry.key === key;
    });

    assert.equal(item.added + item.updated, 0);
    assert.equal(item.images, 1);
    verifySelection(plan, [
      key
    ], data, () => {
      return false;
    });
  }

  assert.throws(() => {
    verifySelection(plan, [
      "notes"
    ], data, () => {
      return true;
    });
  }, /正在桌面打开/);
});

test("迁移拒绝旧图片目录，缺少当前目录的原图时仍保留正文引用", async t => {
  const root = setup(t);

  const data = withImages();

  data.calendar = [];
  data.notes = [];
  data.tasks[0].description = "![旧图](imges/20261228123456.png)";
  await assert.rejects(collectImages(data, root), /不支持的图片路径/u);
  data.tasks[0].description = `![丢失](${path})\n![普通外部路径](imges/banner.jpg)`;
  const images = await collectImages(data, root);

  assert.deepEqual(images, []);
  const workbook = await encodeExcel(data, images);

  const file = await decodeExcel(workbook);

  assert.equal(file.tasks[0].description, data.tasks[0].description);
  assert.equal(file.images, undefined);
  const invalid = await editWorkbook(workbook, book => {
    book.getWorksheet("待办").getCell("E3").value = "![旧图](imges/20261228123456.png)";
  });

  await assert.rejects(decodeExcel(invalid), /不支持的图片路径/u);
  assert.deepEqual(markdownPaths("`![代码](imges/20261228123456.png)`"), []);
});

test("提交时同名图片已出现则回滚存档并保留新出现的原图", t => {
  const root = setup(t);

  const record = join(root, "tasks.json");

  fs.writeFileSync(record, "原记录");
  write(root, path, blue);
  assert.throws(() => {
    replaceFiles([
      {
        path: record,
        content: "新记录"
      },
      {
        path: join(root, path),
        content: red,
        exclusive: true
      }
    ]);
  }, /原有数据已保留/);
  assert.equal(fs.readFileSync(record, "utf8"), "原记录");
  assert.deepEqual(fs.readFileSync(join(root, path)), Buffer.from(blue));
});

test("图片资源写入失败时撤销已恢复的新图及数据文件", async t => {
  const root = setup(t);

  const record = join(root, "tasks.json");

  const first = join(root, path);

  const second = join(root, "images/20261228123457.png");

  fs.writeFileSync(record, "原记录");
  const move = fs.renameSync;

  t.mock.method(fs, "renameSync", (source, target) => {
    if (target === second) {
      throw new Error("模拟图片写入失败");
    }

    move(source, target);
  });
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll(); syncBuiltinESMExports();
  });
  assert.throws(() => {
    replaceFiles([
      {
        path: record,
        content: "新记录"
      },
      {
        path: first,
        content: red
      },
      {
        path: second,
        content: blue
      }
    ]);
  }, /原有数据已保留/);
  assert.equal(fs.readFileSync(record, "utf8"), "原记录");
  assert.equal(fs.existsSync(first), false);
  assert.equal(fs.existsSync(second), false);
});

test("预览后图片变化时拒绝写入，符号链接不能用于读取或导出", async t => {
  const root = setup(t);

  const plan = await prepareImport(snapshot(), {
    ...withImages(),
    images: [
      {
        path,
        data: red,
        keys: [
          "tasks"
        ]
      }
    ]
  }, "图.xlsx", true, root);

  write(root, path, blue);
  await assert.rejects(verifyImages(plan.images, [
    "tasks"
  ], root), /图片.*已变化/);
  fs.unlinkSync(join(root, path));
  fs.symlinkSync(join(root, "outside.png"), join(root, path));
  await assert.rejects(collectImages(withImages(), root), /无法读取迁移图片/);
});

test("拒绝未被正文引用的图片路径、缺失媒体或无效 PNG", async () => {
  const encoded = await encodeExcel(withImages(), [
    {
      path,
      data: red,
      keys: [
        "tasks"
      ]
    }
  ]);

  const invalid = await editWorkbook(encoded, book => {
    book.getWorksheet("待办").getCell("H3").value = "images/20260101000000.png";
  });

  await assert.rejects(decodeExcel(invalid), /图片路径无效/);
  const entries = unzipSync(encoded);

  delete entries[Object.keys(entries).find(name => {
    return name.startsWith("xl/media/") && name.endsWith(".png");
  })];
  await assert.rejects(decodeExcel(zipSync(entries)), /缺少嵌入/);
  const broken = unzipSync(encoded);

  broken[Object.keys(broken).find(name => {
    return name.startsWith("xl/media/") && name.endsWith(".png");
  })] = new Uint8Array([
    1,
    2,
    3
  ]);
  await assert.rejects(decodeExcel(zipSync(broken)));
});

test("设置及宠物只导出支持的字段，同时完整保留养成记录", async () => {
  const data = snapshot();

  data.settings.debug = "内部状态";
  data.settings.appearance.cache = "内部颜色缓存";
  data.settings.enabled.hiddenTool = true;
  data.pets = parseHome(null, 123);
  data.pets.cache = "不导出";
  data.pets.cat.internal = "不导出";
  data.pets.cat.xp = 42;
  data.pets.cat.fullness = 15;
  const avatar = petAvatar("cat", {
    seed: 12,
    pattern: "spots"
  });

  data.pets.cat.avatar = structuredClone(avatar);
  data.pets.cat.avatar.configs.procedural2d.cache = "不导出";
  data.pets.cat.avatar.configs.procedural2d.parameters.cache = "不导出";
  data.pets.cat.avatar.configs.legacy = {
    version: 99,
    parameters: {}
  };
  data.pets.dog.avatar = {
    active: "legacy",
    configs: {
      ...data.pets.cat.avatar.configs,
      legacy: data.pets.cat.avatar.configs.legacy
    }
  };
  data.pets.usage.days = [
    "2026-12-25"
  ];
  data.pets.usage.pending = {
    date: "2026-12-26",
    count: 1,
    internal: "不导出"
  };
  const encoded = await encodeExcel(data);

  // 直接检查工作表，避免导入时的字段校验掩盖导出的多余字段。
  await editWorkbook(encoded, book => {
    const rows = book.getWorksheet("桌面宠物").getSheetValues();

    assert.doesNotMatch(JSON.stringify(rows), /"legacy"|\/legacy"|\/dog\/avatar|不导出/u);
  });
  const file = await decodeExcel(encoded);

  assert.equal(file.settings.debug, undefined);
  assert.equal(file.settings.appearance.cache, undefined);
  assert.equal(file.settings.enabled.hiddenTool, undefined);
  assert.equal(file.pets.cache, undefined);
  assert.equal(file.pets.cat.internal, undefined);
  assert.equal(file.pets.cat.xp, 42);
  assert.equal(file.pets.cat.fullness, 15);
  assert.equal(file.pets.cat.createdAt, 123);
  assert.equal(file.pets.cat.updatedAt, 123);
  assert.deepEqual(file.pets.usage, {
    days: [
      "2026-12-25"
    ],
    pending: {
      date: "2026-12-26",
      count: 1
    }
  });
  assert.deepEqual(file.pets.cat.avatar, avatar);
  assert.equal(file.pets.dog.avatar, undefined);
  assert.equal(data.pets.cat.avatar.active, "procedural2d");
  assert.equal(data.pets.dog.avatar.active, "legacy");
  assert.equal(data.pets.dog.avatar.configs.procedural2d.parameters.seed, 12);
  assert.equal(data.pets.cat.avatar.configs.procedural2d.parameters.cache, "不导出");
  assert.equal(data.pets.cat.internal, "不导出");
  assert.equal(data.settings.appearance.cache, "内部颜色缓存");
});

test("超过旧 32 MB 文件限制的有效工作簿仍可导入", async () => {
  const entries = unzipSync(await encodeExcel(snapshot()));

  entries["large-padding.bin"] = new Uint8Array(33 * 1024 * 1024);
  const data = zipSync(entries, {
    level: 0
  });

  assert.ok(data.byteLength > 32 * 1024 * 1024);
  assert.deepEqual(await decodeExcel(data), snapshot());
});

test("Excel 中仍有原图但路径映射被清空时明确拒绝，不能静默丢失图片", async () => {
  const encoded = await encodeExcel(withImages(), [
    {
      path,
      data: red,
      keys: [
        "tasks"
      ]
    }
  ]);

  const changed = await editWorkbook(encoded, book => {
    book.getWorksheet("待办").getCell("H3").value = null;
  });

  await assert.rejects(decodeExcel(changed), /未关联路径的图片/);
});
