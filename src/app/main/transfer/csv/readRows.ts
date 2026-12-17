import format from "./format";

/** 逐行读取，双引号内的换行属于正文。每行限制列数，避免畸形文件产生海量空列。 */
export default function *readRows(text: string): Generator<string[], void> {
  let cursor = text.startsWith(format.bom) ? 1 : 0;

  function field(): string {
    if (text[cursor] !== "\"") {
      const start = cursor;

      while (cursor < text.length && !",\r\n".includes(text[cursor])) {
        if (text[cursor] === "\"") {
          throw new Error("CSV 未加引号的字段中出现双引号。");
        }

        cursor++;
      }

      return text.slice(start, cursor);
    }

    cursor++;
    const start = cursor;

    while (cursor < text.length) {
      const end = text.indexOf("\"", cursor);

      if (end === -1) {
        break;
      }

      cursor = end + 1;

      if (text[cursor] !== "\"") {
        return text.slice(start, end).replaceAll("\"\"", "\"");
      }

      cursor++;
    }

    throw new Error("CSV 字段缺少结束双引号。");
  }

  while (cursor < text.length) {
    const fields = [
      field()
    ];

    while (text[cursor] === ",") {
      if (fields.length >= format.header.length) {
        throw new Error("CSV 列数过多，请检查文件格式。");
      }

      cursor++;
      fields.push(field());
    }

    if (fields.length !== format.header.length) {
      throw new Error("CSV 列数不足，请检查文件格式。");
    }

    if (cursor < text.length) {
      if (text[cursor] === "\r") {
        cursor++;
      }

      if (text[cursor] !== "\n") {
        throw new Error("CSV 字段后的分隔符或换行格式有误。");
      }

      cursor++;
    }

    yield fields;
  }
}
