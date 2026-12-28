/* eslint-disable no-await-in-loop -- 逐项读写工作簿，限制内存占用并按顺序验证存档。 */
/** 通过真实 XLSX 编解码验证迁移结构、无损往返和输入校验。 */
import {
  zipSync,
  strToU8
} from "fflate";

import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";
import checkArchive from "@/app/main/transfer/excel/checkArchive";
import verifySelection from "@/app/main/transfer/verifySelection";
import {
  parseHome
} from "@/modules/pets/domain";
import {
  defaultSettings
} from "@/settings/schema";

import editWorkbook from "./helpers/editWorkbook.mjs";

function snapshot() {
  return {
    settings: defaultSettings(true),
    calendar: [],
    tasks: [],
    notes: [],
    pets: null
  };
}

function task(id = "0001") {
  return {
    id,
    title: "待办",
    due: "",
    done: false
  };
}

const emptyFile = await encodeExcel(snapshot());

test("固定五个中文 Tab，冻结表头并为无数据类别保留表结构", async () => {
  await editWorkbook(emptyFile, book => {
    assert.deepEqual(book.worksheets.map(sheet => {
      return sheet.name;
    }), [
      "待办",
      "日程",
      "便签",
      "应用设置",
      "桌面宠物"
    ]);

    for (const sheet of book.worksheets) {
      assert.deepEqual(sheet.getRow(1).values.slice(1), [
        "DeskHub",
        "2",
        ({
          待办: "tasks",
          日程: "calendar",
          便签: "notes",
          应用设置: "settings",
          桌面宠物: "pets"
        })[sheet.name]
      ]);
      assert.equal(sheet.views[0].ySplit, 2);
    }

    assert.equal(book.getWorksheet("桌面宠物").rowCount, 2);
    assert.equal(book.getWorksheet("待办").getCell("C2").value, "编号");
  });
  assert.deepEqual(await decodeExcel(emptyFile), snapshot());
});

test("保留顺序、前导零、全天日程、空便签、Markdown 和嵌套宠物配置", async () => {
  const data = snapshot();

  data.tasks = [
    task(),
    {
      ...task("0002"),
      description: "\r\n# 正文\n![图](images/a.png)\r末尾\t ",
      due: "2026-12-31T23:59",
      done: true
    }
  ];
  data.calendar = [
    {
      id: "0001",
      title: " 会议,\"讨论\" ",
      subtitle: "",
      date: "2028-02-29",
      time: ""
    }
  ];
  data.notes = [
    {
      id: "id,\"2\"",
      text: "",
      tone: 0,
      pinned: false,
      modified: 0
    }
  ];
  data.pets = parseHome(null, 123_456);
  data.pets.cat.avatar = {
    active: "image",
    configs: {
      image: {
        version: 1,
        parameters: {
          slots: {},
          preset: "custom"
        }
      }
    }
  };
  data.pets.usage.days = [
    "2026-12-25",
    "2026-12-26"
  ];
  data.settings.favorites = [];

  assert.deepEqual(await decodeExcel(await encodeExcel(data)), data);
});

test("公式样文本、OOXML 字面转义、控制字符和各种换行逐字还原", async () => {
  const values = [
    "=1+1",
    "+2",
    "-3",
    "@SUM(A1)",
    "\t=1",
    "\n=2",
    "  @x",
    "'普通文字",
    "''",
    "＝1",
    "_x000D_",
    "_x005F_x000D_",
    "a\u{0}b\u{1}c\u{85}d\r\n尾\r"
  ];

  const data = snapshot();

  data.tasks = values.map(value => {
    return {
      ...task(value),
      title: value
    };
  });
  const encoded = await encodeExcel(data);

  await editWorkbook(encoded, book => {
    assert.equal(book.getWorksheet("待办").getCell("C3").type, 3);
    assert.equal(book.getWorksheet("待办").getCell("D3").value, "=1+1");
  });
  assert.deepEqual(await decodeExcel(encoded), data);
});

test("超过单元格上限的正文分段存储，代理对及转义边界无损", async () => {
  const data = snapshot();

  const long = `${"a".repeat(11_998)}😀\r_x000D_\n`.repeat(8);

  data.tasks = [
    {
      ...task(),
      description: long
    }
  ];
  data.notes = [
    {
      id: "n",
      text: long,
      tone: 1,
      pinned: true,
      modified: 123
    }
  ];
  data.calendar = [
    {
      id: "c",
      title: "日程",
      date: "2026-12-28",
      time: "09:00",
      subtitle: long
    }
  ];
  data.pets = parseHome(null, 0);
  const encoded = await encodeExcel(data);

  await editWorkbook(encoded, book => {
    assert.ok(book.getWorksheet("待办").rowCount > 3);

    for (const sheet of book.worksheets) {
      sheet.eachRow(row => {
        row.eachCell(cell => {
          if (typeof cell.value === "string") {
            assert.ok(cell.value.length <= 32_767);
          }
        });
      });
    }
  });
  assert.deepEqual(await decodeExcel(encoded), data);
});

test("缺失续段会拒绝导入，不把截断正文写回本机", async () => {
  const data = {
    ...snapshot(),
    tasks: [
      {
        ...task(),
        description: "长文".repeat(20_000)
      }
    ]
  };

  const changed = await editWorkbook(await encodeExcel(data), book => {
    const sheet = book.getWorksheet("待办");

    sheet.getRow(sheet.rowCount).values = [];
  });

  await assert.rejects(decodeExcel(changed), /待办第 3 行的文本分段不完整/);
});

test("宠物显式空根节点不能冒充新档案", async () => {
  const changed = await editWorkbook(emptyFile, book => {
    book.getWorksheet("桌面宠物").addRow([
      1,
      "1/1",
      "",
      "null",
      ""
    ]);
  });

  await assert.rejects(decodeExcel(changed), /桌面宠物.*必须是对象/);
});

test("只含待办的文件标明缺少其余 Tab，不能选中缺失类别且保留本机数据", async () => {
  const incoming = {
    ...snapshot(),
    tasks: [
      task()
    ]
  };

  const partial = await editWorkbook(await encodeExcel(incoming), book => {
    for (const sheet of book.worksheets) {
      if (sheet.name !== "待办") {
        book.removeWorksheet(sheet.id);
      }
    }
  });

  const decoded = await decodeExcel(partial);

  const base = snapshot();

  base.settings.appearance.mode = "dark";
  base.pets = parseHome(null, 0);
  const plan = planImport(base, decoded, "部分.xlsx", true);

  assert.deepEqual(Object.keys(decoded), [
    "tasks"
  ]);
  assert.deepEqual(plan.next.settings, base.settings);
  assert.deepEqual(plan.next.pets, base.pets);
  assert.deepEqual(plan.next.tasks, incoming.tasks);
  assert.equal(plan.preview.items.filter(item => {
    return item.missing;
  }).length, 4);
  assert.equal(plan.preview.shortcutKept, false);
  assert.throws(() => {
    verifySelection(plan, [
      "settings"
    ], base, () => {
      return false;
    });
  }, /选项无效/);
});

test("空 Tab 不删除本机记录，重复导入不产生额外更新", async () => {
  const base = {
    ...snapshot(),
    tasks: [
      task()
    ]
  };

  const plan = planImport(base, await decodeExcel(emptyFile), "空.xlsx", true);

  assert.deepEqual(plan.next.tasks, base.tasks);
  const first = planImport(snapshot(), await decodeExcel(await encodeExcel(base)), "有数据.xlsx", true);

  const repeat = planImport(first.next, await decodeExcel(await encodeExcel(base)), "再次.xlsx", true);

  assert.ok(repeat.preview.items.every(item => {
    return item.added + item.updated === 0;
  }));
});

test("拒绝错误版本、表头、未知 Tab、合并单元格及额外列", async () => {
  for (const edit of [
    book => {
      book.getWorksheet("待办").getCell("B1").value = "99";
    },
    book => {
      book.getWorksheet("待办").getCell("C2").value = "新列";
    },
    book => {
      book.addWorksheet("未知");
    },
    book => {
      book.getWorksheet("待办").mergeCells("A3:B3");
    },
    book => {
      book.getWorksheet("待办").getCell("Z3").value = "额外";
    },
    book => {
      book.removeWorksheet(book.getWorksheet("应用设置").id); book.addWorksheet("应用设置");
    }
  ]) {
    await assert.rejects(decodeExcel(await editWorkbook(emptyFile, edit)));
  }
});

test("拒绝重复编号、错误布尔值、缺损数字、无效日期与不完整分段，错误定位到 Tab 和行", async () => {
  const base = {
    ...snapshot(),
    tasks: [
      task(),
      task("0002")
    ],
    notes: [
      {
        id: "n",
        text: "正文",
        tone: 1,
        pinned: false,
        modified: 123
      }
    ]
  };

  const encoded = await encodeExcel(base);

  for (const [
    name,
    address,
    value
  ] of [
      [
        "待办",
        "C4",
        "0001"
      ],
      [
        "待办",
        "G3",
        "false"
      ],
      [
        "待办",
        "D3",
        " "
      ],
      [
        "待办",
        "A3",
        0
      ],
      [
        "待办",
        "B3",
        2
      ],
      [
        "待办",
        "G3",
        {
          formula: "1+1"
        }
      ],
      [
        "便签",
        "E3",
        "1"
      ],
      [
        "便签",
        "F3",
        "true"
      ],
      [
        "便签",
        "G3",
        null
      ],
      [
        "便签",
        "E3",
        9999
      ]
    ]) {
    const changed = await editWorkbook(encoded, book => {
      book.getWorksheet(name).getCell(address).value = value;
    });

    await assert.rejects(decodeExcel(changed), new RegExp(`${name}第 [34] 行`));
  }
});

test("配置拒绝重复路径、缺少父节点、危险路径、错误类型及空设置", async () => {
  for (const edit of [
    sheet => {
      sheet.getCell("C4").value = "";
    },
    sheet => {
      sheet.getCell("C4").value = "/missing/child";
    },
    sheet => {
      sheet.getCell("C4").value = "/__proto__";
    },
    sheet => {
      sheet.getCell("D4").value = "unknown";
    },
    sheet => {
      sheet.getCell("E3").value = "{}";
    },
    sheet => {
      for (let row = 3; row <= sheet.rowCount; row++) {
        sheet.getRow(row).values = [];
      }
    }
  ]) {
    const changed = await editWorkbook(emptyFile, book => {
      edit(book.getWorksheet("应用设置"));
    });

    await assert.rejects(decodeExcel(changed), /应用设置/);
  }

  assert.equal({}.polluted, undefined);
});

test("拒绝 CSV 文本和损坏文件，ZIP 检查不设置解压大小上限", async () => {
  await assert.rejects(decodeExcel(strToU8("DeskHub版本,类型\r\n1,设置")));
  await assert.rejects(decodeExcel(new Uint8Array()));
  const zip = zipSync({
    "xl/large.xml": new Uint8Array(200_000)
  }, {
    level: 0
  });

  const modified = Buffer.from(zip);

  const directory = modified.indexOf(Buffer.from([
    0x50,
    0x4B,
    0x01,
    0x02
  ]));

  modified.writeUInt32LE(1024 * 1024 * 1024, directory + 24);
  assert.doesNotThrow(() => {
    checkArchive(modified);
  });
});
