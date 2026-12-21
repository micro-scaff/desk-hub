import type ICsvSnapshot from "../ICsvSnapshot";
import validateCsv from "./validateCsv";
import format from "./format";
import readRows from "./readRows";

function unescapeText(value: string): string {
  return value.startsWith("'") && format.escape.test(value.slice(1)) ? value.slice(1) : value;
}

function flag(value: string): boolean {
  if (value !== "是" && value !== "否") {
    throw new Error("CSV 的已完成和置顶字段必须填写“是”或“否”。");
  }

  return value === "是";
}

function numeric(value: string): number {
  const number = Number(value);

  if (!Number.isFinite(number) || String(number) !== value) {
    throw new Error("CSV 便签的颜色或修改时间格式有误。");
  }

  return number;
}

function payload(value: string): object {
  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("CSV 的其他数据列缺少有效的 JSON。");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("CSV 的其他数据列必须是 JSON 对象。");
  }

  return parsed;
}

/** 每种记录只允许对应的 Markdown 字段，不能改写日期、编号等既有字段。 */
function markdownField(data: string, key: "subtitle" | "description"): Record<string, string> {
  if (!data) {
    return {};
  }

  const extra = payload(data) as Record<string, unknown>;

  const value = extra[key];

  if (!Object.hasOwn(extra, key) || typeof value !== "string" || Object.keys(extra).length !== 1) {
    throw new Error(`CSV ${key === "subtitle" ? "日程" : "待办"}的其他数据只能包含字符串格式的 ${key} 字段。`);
  }

  return {
    [key]: value
  };
}

function requireEmpty(...values: string[]): void {
  if (values.some(Boolean)) {
    throw new Error("CSV 中存在与记录类型不符的字段，请检查列顺序。");
  }
}

export default function decodeCsv(text: string): ICsvSnapshot {
  const rows = readRows(text);

  const header = rows.next().value;

  if (!header || format.header.some((name, i) => {
    return name !== header[i];
  })) {
    throw new Error("CSV 表头有误，请使用 DeskHub 导出的文件。");
  }

  let settings: object | undefined;

  let pets: object | null = null;

  const calendar: ICsvSnapshot["calendar"] = [];

  const notes: ICsvSnapshot["notes"] = [];

  const tasks: ICsvSnapshot["tasks"] = [];

  function read(fields: string[]): void {
    const [
      version,
      type,
      key,
      textValue,
      date,
      time,
      due,
      done,
      tone,
      pinned,
      modified,
      data
    ] = fields;

    if (version !== format.version) {
      throw new Error("不支持此 CSV 版本，请使用当前版本的 DeskHub 导出的文件。");
    }

    const id = unescapeText(key);

    const content = unescapeText(textValue);

    switch (type) {
      case "设置":
      case "宠物": {
        requireEmpty(key, textValue, date, time, due, done, tone, pinned, modified);

        if (type === "设置") {
          if (settings) {
            throw new Error("CSV 包含重复的设置记录。");
          }

          settings = payload(data);
        } else {
          if (pets) {
            throw new Error("CSV 包含重复的宠物记录。");
          }

          pets = payload(data);
        }

        break;
      }
      case "日程": {
        requireEmpty(due, done, tone, pinned, modified);
        calendar.push({
          id,
          title: content,
          date: unescapeText(date),
          time: unescapeText(time),
          ...markdownField(data, "subtitle")
        });

        break;
      }
      case "便签": {
        requireEmpty(date, time, due, done, data);
        notes.push({
          id,
          text: content,
          tone: numeric(tone),
          pinned: flag(pinned),
          modified: numeric(modified)
        });

        break;
      }
      case "待办": {
        requireEmpty(date, time, tone, pinned, modified);
        tasks.push({
          id,
          title: content,
          due: unescapeText(due),
          done: flag(done),
          ...markdownField(data, "description")
        });

        break;
      }
      default: {
        throw new Error("不支持此 CSV 记录类型。");
      }
    }
  }

  for (const fields of rows) {
    read(fields);
  }

  if (!settings) {
    throw new Error("CSV 缺少设置记录。");
  }

  return validateCsv(settings, {
    calendar,
    notes,
    tasks,
    pets
  });
}
