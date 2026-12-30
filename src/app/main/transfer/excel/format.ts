/**
 * Excel 迁移文件的固定工作表、版本、字段。
 */
const format = {
  version: "2",
  chunkSize: 12_000,
  sheets: {
    tasks: {
      name: "待办",
      fields: [
        [
          "id",
          "编号",
          "text"
        ],
        [
          "title",
          "标题",
          "text"
        ],
        [
          "description",
          "描述",
          "optional"
        ],
        [
          "due",
          "截止时间",
          "text"
        ],
        [
          "done",
          "已完成",
          "boolean"
        ]
      ]
    },
    calendar: {
      name: "日程",
      fields: [
        [
          "id",
          "编号",
          "text"
        ],
        [
          "title",
          "标题",
          "text"
        ],
        [
          "subtitle",
          "副标题",
          "optional"
        ],
        [
          "date",
          "日期",
          "text"
        ],
        [
          "time",
          "时间",
          "text"
        ]
      ]
    },
    notes: {
      name: "便签",
      fields: [
        [
          "id",
          "编号",
          "text"
        ],
        [
          "text",
          "正文",
          "text"
        ],
        [
          "tone",
          "颜色",
          "number"
        ],
        [
          "pinned",
          "置顶",
          "boolean"
        ],
        [
          "modified",
          "修改时间",
          "number"
        ]
      ]
    },
    settings: {
      name: "应用设置",
      fields: [
        [
          "path",
          "配置路径",
          "text"
        ],
        [
          "type",
          "值类型",
          "text"
        ],
        [
          "value",
          "值",
          "text"
        ]
      ]
    },
    pets: {
      name: "桌面宠物",
      fields: [
        [
          "path",
          "配置路径",
          "text"
        ],
        [
          "type",
          "值类型",
          "text"
        ],
        [
          "value",
          "值",
          "text"
        ]
      ]
    }
  }
} as const;

export default format;
