import type ISnapshot from "../ISnapshot";
import format from "./format";

interface IFields {
  id?: string;
  content?: string;
  date?: string;
  time?: string;
  due?: string;
  done?: boolean;
  tone?: number;
  pinned?: boolean;
  modified?: number;
  data?: object;
}

/** 双引号处理 CSV 的分隔符和换行；单引号阻止表格程序执行公式。 */
function quote(value = ""): string {
  if (!value) {
    return "";
  }

  const prefix = format.escape.test(value) ? "'" : "";

  return `"${prefix}${value.replaceAll("\"", "\"\"")}"`;
}

function flag(value?: boolean): string {
  return value === undefined ? "" : (value ? "是" : "否");
}

function row(type: string, fields: IFields): string {
  return [
    format.version,
    type,
    quote(fields.id),
    quote(fields.content),
    quote(fields.date),
    quote(fields.time),
    quote(fields.due),
    flag(fields.done),
    fields.tone,
    flag(fields.pinned),
    fields.modified,
    fields.data && quote(JSON.stringify(fields.data))
  ].join(",");
}

/** 日程、便签与待办可逐行查看。设置与宠物仅各占一行，未养宠物时省略该行。 */
export default function encodeCsv(snapshot: ISnapshot): string {
  const lines = [
    format.header.join(","),
    row("设置", {
      data: snapshot.settings
    })
  ];

  for (const item of snapshot.calendar) {
    lines.push(row("日程", {
      id: item.id,
      content: item.title,
      date: item.date,
      time: item.time,
      data: item.subtitle === undefined ? undefined : {
        subtitle: item.subtitle
      }
    }));
  }

  for (const note of snapshot.notes) {
    lines.push(row("便签", {
      id: note.id,
      content: note.text,
      tone: note.tone,
      pinned: note.pinned,
      modified: note.modified
    }));
  }

  for (const task of snapshot.tasks) {
    lines.push(row("待办", {
      id: task.id,
      content: task.title,
      due: task.due,
      done: task.done,
      data: task.description === undefined ? undefined : {
        description: task.description
      }
    }));
  }

  if (snapshot.pets) {
    lines.push(row("宠物", {
      data: snapshot.pets
    }));
  }

  return `${format.bom}${lines.join("\r\n")}\r\n`;
}
